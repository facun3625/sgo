"use client";

import { forwardRef } from "react";

interface Props {
    titulo: string;
    subtitulo?: string;
    children: React.ReactNode;
}

// Documento oculto (fuera de pantalla) que se captura con html2canvas para
// armar el PDF de resultado de cada calculadora. Reutiliza el mismo header
// institucional del certificado de matrícula real
// (src/app/dashboard/solicitudes/certificado/page.tsx) — logo, datos del
// Colegio, Times New Roman, #063f68 — pero sin firma de autoridad ni QR, y
// con una aclaración de que no es una certificación oficial.
//
// Estilos siempre inline (nunca clases Tailwind): html2canvas no sabe
// interpretar los colores oklch() que genera Tailwind 4, así que cualquier
// clase de color acá rompería la captura.
const CertificadoResultadoPdf = forwardRef<HTMLDivElement, Props>(function CertificadoResultadoPdf(
    { titulo, subtitulo, children },
    ref
) {
    const fecha = new Date().toLocaleDateString("es-AR", { day: "2-digit", month: "long", year: "numeric" });

    return (
        <div style={{ position: "absolute", left: "-9999px", top: 0, zIndex: -1 }}>
            <div
                ref={ref}
                style={{
                    width: "794px",
                    minHeight: "1123px",
                    background: "white",
                    padding: "60px 70px",
                    fontFamily: "Times New Roman, serif",
                    fontSize: "14px",
                    color: "#000",
                    boxSizing: "border-box",
                }}
            >
                {/* Header */}
                <div style={{ display: "flex", alignItems: "flex-start", gap: "24px", marginBottom: "20px" }}>
                    <img src="/sgo_nuevo.png" alt="Logo" style={{ width: "90px", height: "90px", objectFit: "contain", flexShrink: 0 }} />
                    <div style={{ textAlign: "center", flex: 1 }}>
                        <p style={{ fontWeight: "bold", textDecoration: "underline", fontSize: "15px", margin: 0, lineHeight: "1.5" }}>
                            Colegio de Profesionales de la Abogacía de la Primera
                        </p>
                        <p style={{ fontWeight: "bold", textDecoration: "underline", fontSize: "15px", margin: 0, lineHeight: "1.5" }}>
                            Circunscripción Judicial de la Provincia de Santa Fe
                        </p>
                        <p style={{ fontSize: "13px", margin: "6px 0 2px" }}>3 de Febrero 2761 P. 2 · Santa Fe – 3000</p>
                        <p style={{ fontSize: "13px", margin: "2px 0", color: "#063f68" }}>mesaentradas@casf.org.ar</p>
                        <p style={{ fontSize: "13px", margin: "2px 0" }}>Tel. 0342-4592700 – Móvil 3424385634</p>
                    </div>
                </div>

                <div style={{ borderTop: "1.5px solid #000", marginBottom: "28px" }} />

                {/* Título */}
                <div style={{ textAlign: "center", marginBottom: "28px" }}>
                    <p style={{ fontWeight: "bold", textDecoration: "underline", fontSize: "17px", margin: 0, textTransform: "uppercase", letterSpacing: "0.5px" }}>
                        {titulo}
                    </p>
                    {subtitulo && <p style={{ fontSize: "13px", margin: "6px 0 0", color: "#334155" }}>{subtitulo}</p>}
                    <p style={{ fontSize: "12px", margin: "10px 0 0", color: "#475569" }}>Calculado el {fecha}</p>
                </div>

                {/* Contenido específico de cada calculadora */}
                {children}

                {/* Footer */}
                <div style={{ marginTop: "40px", borderTop: "1px solid #cbd5e1", paddingTop: "12px", textAlign: "center" }}>
                    <p style={{ fontSize: "11px", color: "#64748b", margin: 0, lineHeight: "1.6" }}>
                        Documento informativo generado por el SGO · Colegio de la Abogacía de Santa Fe.
                        <br />
                        Es un cálculo orientativo, no una certificación oficial.
                    </p>
                </div>
            </div>
        </div>
    );
});

export default CertificadoResultadoPdf;
