"use client";

import html2canvas from "html2canvas";
import jsPDF from "jspdf";

// Captura `elemento` (un nodo oculto fuera de pantalla, ver
// CertificadoResultadoPdf) como imagen y la vuelca en un PDF A4 vertical.
// Si el contenido es más alto que una hoja (tablas largas de honorarios,
// incapacidad, etc.) se reparte en tantas páginas como haga falta, pegando
// la misma imagen corrida hacia arriba en cada una — mismo truco estándar
// de html2canvas+jsPDF para contenido "infinito".
export async function exportarResultadoPdf(elemento: HTMLElement, nombreArchivo: string) {
    const canvas = await html2canvas(elemento, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: "#ffffff",
    });

    const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const imgWidth = pageWidth;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;
    const imgData = canvas.toDataURL("image/png");

    // Margen de tolerancia: el contenedor capturado mide 794x1123px (A4 a
    // ~96dpi redondeado), que no empalma pixel a pixel con 210x297mm reales.
    // Sin esto, ese redondeo sobra ~0.2mm y dispara una página extra en blanco
    // incluso cuando el contenido entra perfecto en una sola hoja.
    const TOLERANCIA_MM = 3;

    let heightLeft = imgHeight;
    let position = 0;

    pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
    heightLeft -= pageHeight;

    while (heightLeft > TOLERANCIA_MM) {
        position -= pageHeight;
        pdf.addPage();
        pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
    }

    pdf.save(nombreArchivo);
}
