import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { getMpClients, encodeRef, TipoPago } from "@/lib/mercadopago";
import { esMatriculadoJoven, montoConDescuento } from "@/lib/matricula";
import { calcularMontoComprobantes, obtenerTodosLosIdsDeuda, parseIdsDeuda } from "@/lib/pagoDeuda";
import { getBeneficioJoven, getCicloPagoAnual } from "@/lib/config";

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:3000";

export async function POST(req: NextRequest) {
    const session = await getSession();
    if (!session?.expediente) {
        return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const { tipo, ref: refBody, extra: extraBody }: { tipo: TipoPago; ref: string; extra?: string } = await req.json();
    const expediente = session.expediente;

    let title = "";
    let unitPrice = 0;
    let quantity = 1;
    let extra = extraBody;
    let ref = refBody;

    try {
        // ── Validar y obtener precio según tipo ──────────────────────────────
        if (tipo === "matricula_mensual") {
            const cuota = await prisma.cuotaMensual.findUnique({ where: { id: parseInt(ref) } });
            if (!cuota || cuota.expediente !== expediente) {
                return NextResponse.json({ error: "Cuota no encontrada" }, { status: 404 });
            }
            if (cuota.estado === "pagado") {
                return NextResponse.json({ error: "Esta cuota ya fue abonada" }, { status: 400 });
            }
            title = `Cuota mensual ${cuota.periodo}`;
            unitPrice = cuota.monto;

        } else if (tipo === "matricula_anual") {
            const anio = await getCicloPagoAnual();
            const [config, existente, dato, idsDeuda] = await Promise.all([
                prisma.config.findUnique({ where: { clave: "montoAnual" } }),
                prisma.pagoAnual.findFirst({ where: { expediente, anio } }),
                prisma.dato.findFirst({ where: { expediente }, select: { fechaMatriculacion: true } }),
                obtenerTodosLosIdsDeuda(expediente),
            ]);
            if (existente) {
                return NextResponse.json({ error: "Ya tenés el pago anual registrado" }, { status: 400 });
            }
            if (idsDeuda.length > 0) {
                return NextResponse.json({ error: "Tenés deuda vencida — usá la opción \"Matrícula anual + deuda\" para pagar todo junto." }, { status: 400 });
            }
            const montoBase = config ? parseFloat(config.valor) : 48000;
            const beneficioJoven = await getBeneficioJoven();
            title = "Matrícula anual";
            unitPrice = montoConDescuento(montoBase, beneficioJoven && esMatriculadoJoven(dato?.fechaMatriculacion));
            extra = String(anio);

        } else if (tipo === "matricula_anual_con_deuda") {
            const anio = await getCicloPagoAnual();
            const [config, existente, dato, idsDeuda] = await Promise.all([
                prisma.config.findUnique({ where: { clave: "montoAnual" } }),
                prisma.pagoAnual.findFirst({ where: { expediente, anio } }),
                prisma.dato.findFirst({ where: { expediente }, select: { fechaMatriculacion: true } }),
                obtenerTodosLosIdsDeuda(expediente),
            ]);
            if (existente) {
                return NextResponse.json({ error: "Ya tenés el pago anual registrado" }, { status: 400 });
            }
            if (idsDeuda.length === 0) {
                return NextResponse.json({ error: "No tenés deuda pendiente — usá el pago anual normal" }, { status: 400 });
            }
            const { monto: montoDeuda } = await calcularMontoComprobantes(expediente, idsDeuda);
            const montoBase = config ? parseFloat(config.valor) : 48000;
            const beneficioJoven = await getBeneficioJoven();
            const montoAnualFinal = montoConDescuento(montoBase, beneficioJoven && esMatriculadoJoven(dato?.fechaMatriculacion));
            title = "Matrícula anual + deuda vencida";
            unitPrice = montoAnualFinal + montoDeuda;
            extra = String(anio);
            ref = idsDeuda.join(",");

        } else if (tipo === "curso") {
            const inscripcion = await prisma.inscripcionCurso.findUnique({
                where: { id: parseInt(ref) },
                include: { curso: true, opcion: true },
            });
            if (!inscripcion || inscripcion.expediente !== expediente) {
                return NextResponse.json({ error: "Inscripción no encontrada" }, { status: 404 });
            }
            if (inscripcion.estado === "confirmada") {
                return NextResponse.json({ error: "Esta inscripción ya está pagada" }, { status: 400 });
            }
            title = `Curso: ${inscripcion.curso.titulo}`;
            if (inscripcion.opcion) title += ` — ${inscripcion.opcion.nombre}`;
            unitPrice = inscripcion.opcion?.precio ?? 0;
            if (unitPrice === 0) {
                return NextResponse.json({ error: "Este curso no tiene costo asociado" }, { status: 400 });
            }

        } else if (tipo === "producto") {
            const producto = await prisma.producto.findUnique({ where: { id: parseInt(ref) } });
            if (!producto || !producto.habilitado) {
                return NextResponse.json({ error: "Producto no disponible" }, { status: 404 });
            }
            quantity = parseInt(extra ?? "1");
            if (producto.stock < quantity) {
                return NextResponse.json({ error: "Stock insuficiente" }, { status: 400 });
            }
            title = producto.nombre;
            unitPrice = producto.precio;

        } else if (tipo === "deuda") {
            const ids = parseIdsDeuda(ref);
            if (ids.length === 0) return NextResponse.json({ error: "Sin comprobantes especificados" }, { status: 400 });
            const { comprobantes, monto } = await calcularMontoComprobantes(expediente, ids);
            if (comprobantes.length === 0) return NextResponse.json({ error: "Comprobantes no encontrados" }, { status: 404 });
            title = `Deuda pendiente — ${comprobantes.length} comprobante${comprobantes.length > 1 ? "s" : ""}`;
            unitPrice = monto;

        } else if (tipo === "rehab_costo") {
            const solicitud = await prisma.solicitudRehabilitacion.findUnique({ where: { id: parseInt(ref) } });
            if (!solicitud || solicitud.expediente !== expediente)
                return NextResponse.json({ error: "Solicitud no encontrada" }, { status: 404 });
            if (!solicitud.p5Pesos || solicitud.p5Pesos === 0)
                return NextResponse.json({ error: "Sin costo definido" }, { status: 400 });
            title = `Costo de rehabilitación de matrícula (${solicitud.p5JusAmount} JUS)`;
            unitPrice = solicitud.p5Pesos;

        } else {
            return NextResponse.json({ error: "Tipo de pago inválido" }, { status: 400 });
        }

        // ── Crear preferencia en MP ──────────────────────────────────────────
        const externalReference = encodeRef({ tipo, expediente, ref: ref ?? expediente, extra });

        let mpClients;
        try {
            mpClients = await getMpClients();
        } catch {
            return NextResponse.json({ error: "Pagos no configurados. Contactá al administrador." }, { status: 503 });
        }

        const isPublicUrl = BASE_URL.startsWith("https://");

        const preference = await mpClients.preference.create({
            body: {
                items: [{ id: externalReference, title, unit_price: unitPrice, quantity, currency_id: "ARS" }],
                external_reference: externalReference,
                payment_methods: {
                    excluded_payment_types: [{ id: "ticket" }],
                },
                ...(isPublicUrl && {
                    back_urls: {
                        success: `${BASE_URL}/dashboard/pagos?mp=success`,
                        failure: `${BASE_URL}/dashboard/pagos?mp=failure`,
                        pending: `${BASE_URL}/dashboard/pagos?mp=pending`,
                    },
                    auto_return: "approved",
                    notification_url: `${BASE_URL}/api/payments/webhook`,
                }),
            },
        });

        // En sandbox usar sandbox_init_point, en producción usar init_point
        const token = (await prisma.config.findUnique({ where: { clave: "mpAccessToken" } }))?.valor ?? process.env.MP_ACCESS_TOKEN ?? "";
        const isSandbox = token.startsWith("TEST-");
        const url = isSandbox ? preference.sandbox_init_point : preference.init_point;

        return NextResponse.json({ init_point: url });

    } catch (err: unknown) {
        const mpErr = err as { cause?: unknown; message?: string };
        console.error("[MP create-preference]", JSON.stringify(mpErr?.cause ?? err, null, 2));
        const detail = mpErr?.cause ? JSON.stringify(mpErr.cause) : mpErr?.message ?? "desconocido";
        return NextResponse.json({ error: `Error al generar el pago: ${detail}` }, { status: 500 });
    }
}
