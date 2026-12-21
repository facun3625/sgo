"use client";

import { useState, RefObject } from "react";
import { FileDown, Loader2 } from "lucide-react";
import { exportarResultadoPdf } from "@/lib/exportarResultadoPdf";

interface Props {
    targetRef: RefObject<HTMLDivElement | null>;
    nombreArchivo: string;
}

export default function BotonExportarPdf({ targetRef, nombreArchivo }: Props) {
    const [exportando, setExportando] = useState(false);

    async function handleClick() {
        if (!targetRef.current || exportando) return;
        setExportando(true);
        try {
            await exportarResultadoPdf(targetRef.current, nombreArchivo);
        } catch (err) {
            console.error("Error exportando PDF:", err);
        } finally {
            setExportando(false);
        }
    }

    return (
        <button
            onClick={handleClick}
            disabled={exportando}
            className="flex-shrink-0 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#063f68]/5 dark:bg-blue-900/20 text-[#063f68] dark:text-blue-400 text-[12px] font-bold border border-[#063f68]/15 hover:bg-[#063f68]/10 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
        >
            {exportando ? <Loader2 size={12} className="animate-spin" /> : <FileDown size={12} />}
            {exportando ? "Generando..." : "Exportar a PDF"}
        </button>
    );
}
