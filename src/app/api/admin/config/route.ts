export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import prisma from "@/lib/prisma";

function isAdmin(lvl: string) {
    return lvl === "superadmin" || lvl === "admin";
}

export async function GET() {
    const session = await getSession();
    if (!session || !isAdmin(session.accessLevel))
        return NextResponse.json({ error: "No autorizado" }, { status: 401 });

    const configs = await prisma.config.findMany();
    const map = Object.fromEntries(configs.map((c) => [c.clave, c.valor]));

    return NextResponse.json({
        montoMensual: map.montoMensual ?? "4500",
        montoAnual: map.montoAnual ?? "48000",
        pagoAnualDesde: map.pagoAnualDesde ?? "",
        pagoAnualHasta: map.pagoAnualHasta ?? "",
        pagoAnualCiclo: map.pagoAnualCiclo ?? String(new Date().getFullYear()),
        jus: map.jus ?? "",
        beneficioJoven: map.beneficioJoven !== "0",
        beneficioVeterano: map.beneficioVeterano === "1",
        beneficioExento: map.beneficioExento === "1",
        mpTokenConfigurado: !!map.mpAccessToken,
        mpPublicKeyConfigurado: !!map.mpPublicKey,
        boletaDescargaMensual: map.boletaDescargaMensual !== "0",
        boletaDescargaAnual:   map.boletaDescargaAnual   !== "0",
        boletaDescargaDeuda:   map.boletaDescargaDeuda   !== "0",
        calculadoraActiva:            map.calculadoraActiva            !== "0",
        calculadoraFechasActiva:      map.calculadoraFechasActiva      !== "0",
        calculadoraIncapacidadActiva: map.calculadoraIncapacidadActiva !== "0",
        calculadoraPenasActiva:       map.calculadoraPenasActiva       !== "0",
        calculadoraHonorariosActiva:  map.calculadoraHonorariosActiva  !== "0",
        valorJus:                     map.valorJus ?? "",
        valorJusActualizadoEn:        map.valorJusActualizadoEn ?? "",
        rehab_paso5_habilitado:       map.rehab_paso5_habilitado !== "0",
    });
}

export async function POST(req: NextRequest) {
    const session = await getSession();
    if (!session || !isAdmin(session.accessLevel))
        return NextResponse.json({ error: "No autorizado" }, { status: 401 });

    const body = await req.json();
    const { clave, valor } = body;

    if (!clave || valor === undefined || valor === null) {
        return NextResponse.json({ error: "clave y valor son requeridos" }, { status: 400 });
    }

    const config = await prisma.config.upsert({
        where: { clave },
        update: { valor: String(valor) },
        create: { clave, valor: String(valor) },
    });

    return NextResponse.json(config);
}
