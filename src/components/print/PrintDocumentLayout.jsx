"use client";

import Image from "next/image";

export default function PrintDocumentLayout({
  title,
  subtitle,
  printedAt,
  docId,
  children,
}) {
  return (
    <div className="print-doc">
      <header className="print-doc__kop">
        <Image src="/logo-sumbar.png" alt="Logo Sumbar" className="print-doc__logo" width={64} height={64} priority />
        <div className="print-doc__kop-right">
          <div className="print-doc__org">PEMERINTAH PROVINSI SUMATERA BARAT</div>
          <div className="print-doc__org-sub">BADAN KESATUAN BANGSA DAN POLITIK</div>
          <div className="print-doc__addr">Jl. Jenderal Sudirman No. 51, Padang</div>
        </div>
      </header>

      <hr className="print-doc__sep" />

      <div className="print-doc__title">{title}</div>
      <div className="print-doc__subtitle">{subtitle}</div>

      <div className="print-doc__meta">
        <div>Tanggal cetak: {printedAt}</div>
      </div>

      {children}
    </div>
  );
}
