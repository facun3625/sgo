import prisma from "@/lib/prisma";

export async function getConfigValue(clave: string): Promise<string | null> {
    const record = await prisma.config.findUnique({ where: { clave } });
    return record?.valor ?? null;
}

export async function getJus(): Promise<number> {
    const val = await getConfigValue("jus");
    return val ? parseFloat(val) : 0;
}

// Año del ciclo de matrícula anual que se está cobrando actualmente. Lo define
// el superadmin en Admin → Configuración → Matrícula (independiente de la
// fecha del sistema, para poder abrir el cobro del año siguiente con antelación).
export async function getCicloPagoAnual(): Promise<number> {
    const val = await getConfigValue("pagoAnualCiclo");
    return val ? parseInt(val) : new Date().getFullYear();
}

// Descuento "Joven Matriculado" (< 5 años de matrícula). A diferencia de
// Trayectoria/Emérito, viene activado desde siempre — por eso el default es
// true cuando no hay config cargada, para no cambiar el comportamiento actual.
export async function getBeneficioJoven(): Promise<boolean> {
    const val = await getConfigValue("beneficioJoven");
    return val !== "0";
}
