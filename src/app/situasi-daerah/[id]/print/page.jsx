"use client";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import api from "@/lib/axios";

const formatLokasi = (r) => {
  const parts = [];
  if (r.nama_nagari)    parts.push(r.nama_nagari);
  if (r.nama_kecamatan) parts.push(`Kec. ${r.nama_kecamatan}`);
  if (r.nama_kabkota)   parts.push(r.nama_kabkota);
  return parts.join(", ") || "-";
};

function PrintSDListPageInner() {
  const searchParams = useSearchParams();
  const [rows, setRows]               = useState([]);
  const [error, setError]             = useState("");
  const [loading, setLoading]         = useState(true);
  const [tanggalCetak, setTanggalCetak]   = useState("");
  const [namaKabupaten, setNamaKabupaten] = useState("");

  const filters = useMemo(() => ({
    search: searchParams?.get("search")          || "",
    status: searchParams?.get("status_validasi") || "",
    from:   searchParams?.get("from")            || "",
    to:     searchParams?.get("to")              || "",
  }), [searchParams]);

  useEffect(() => {
    setTanggalCetak(
      new Date().toLocaleDateString("id-ID", {
        day: "2-digit", month: "long", year: "numeric",
      })
    );
  }, []);

  useEffect(() => {
    let ignore = false;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const params = { page: 1, limit: 9999 };
        if (filters.search) params.search          = filters.search;
        if (filters.status) params.status_validasi = filters.status;
        if (filters.from)   params.from            = filters.from;
        if (filters.to)     params.to              = filters.to;

        const [resp, me] = await Promise.all([
          api.get("/api/laporan-sd", { params, validateStatus: () => true }),
          api.get("/api/auth/me",    { validateStatus: () => true }),
        ]);

        if (!ignore) {
          if (resp.status >= 200 && resp.status < 300) {
            setRows(Array.isArray(resp.data?.data) ? resp.data.data : []);
          } else {
            setRows([]);
            setError(resp.data?.message || `Gagal memuat data (${resp.status})`);
          }
        }
        if (!ignore && me.status === 200) {
          const u = me.data?.data;
          setNamaKabupaten(u?.kabupaten?.nama_kabkota || u?.region || "");
        }
      } catch (e) {
        if (!ignore) setError(e?.message || "Terjadi kesalahan");
      } finally {
        if (!ignore) setLoading(false);
      }
    }
    load();
    return () => { ignore = true; };
  }, [filters]);

  useEffect(() => {
    if (!loading && !error) {
      const t = setTimeout(() => { try { window.print(); } catch {} }, 500);
      return () => clearTimeout(t);
    }
  }, [loading, error]);

  return (
    <>
      <style>{`
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        html, body {
          font-family: 'Times New Roman', Times, serif;
          font-size: 12pt;
          color: #000;
          background: #fff;
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
        }
        .page {
          width: 297mm;
          margin: 0 auto;
          padding: 15mm 20mm 15mm 25mm;
          background: #fff;
        }
        .kop { display: flex; align-items: center; gap: 14px; margin-bottom: 8px; }
        .kop__text { flex: 1; text-align: center; }
        .kop__line-1 { font-size: 12pt; font-weight: bold; text-transform: uppercase; }
        .kop__line-2 { font-size: 14pt; font-weight: bold; text-transform: uppercase; letter-spacing: 0.03em; }
        .kop__line-3 { font-size: 11.5pt; font-weight: bold; text-transform: uppercase; }
        .kop__alamat { font-size: 9pt; margin-top: 2px; }
        .kop__spacer { width: 68px; flex-shrink: 0; }
        .kop-line-thick { border: none; border-top: 4px solid #000; margin: 0; }
        .kop-line-thin  { border: none; border-top: 1.5px solid #000; margin: 2px 0 0; }
        .doc-title { text-align: center; margin: 14px 0 10px; }
        .doc-title__main { font-size: 13pt; font-weight: bold; text-transform: uppercase; text-decoration: underline; }
        .doc-title__sub  { font-size: 11pt; text-transform: uppercase; }
        .info-block { margin: 8px 0 10px; font-size: 10.5pt; }
        .info-block table { border: none; border-collapse: collapse; }
        .info-block td { padding: 1px 0; vertical-align: top; }
        .info-block .lbl { width: 130px; }
        .info-block .sep { width: 20px; text-align: center; }
        .data-table { width: 100%; border-collapse: collapse; font-size: 9.5pt; margin-top: 4px; }
        .data-table th, .data-table td { border: 1px solid #000; padding: 5px 6px; vertical-align: top; }
        .data-table thead tr { background: #c8c8c8; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        .data-table thead th { text-align: center; font-weight: bold; font-size: 9pt; text-transform: uppercase; vertical-align: middle; }
        .data-table tbody td.center { text-align: center; vertical-align: middle; }
        .data-table tbody tr { page-break-inside: avoid; }
        .data-table tbody tr:nth-child(even) { background: #f0f0f0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        .ttd { margin-top: 20px; text-align: right; page-break-inside: avoid; break-inside: avoid; }
        .ttd-place { margin-bottom: 36px; line-height: 1.6; }
        .loading-wrap { text-align: center; padding: 40px; font-family: Arial, sans-serif; color: #555; font-size: 12pt; }
        @media print {
          @page { size: A4 landscape; margin: 12mm; }
          html, body { background: #fff; }
          .page { padding: 0; width: 100%; }
        }
      `}</style>

      <div className="page">
        {loading ? (
          <div className="loading-wrap">Memuat data laporan…</div>
        ) : error ? (
          <div className="loading-wrap" style={{ color: "red" }}>⚠ {error}</div>
        ) : (
          <>
            <div className="kop">
              <img
                src="/logo-sumbar.png"
                alt="Logo"
                style={{ width: "68px", height: "68px", objectFit: "contain", flexShrink: 0 }}
              />
              <div className="kop__text">
                <div className="kop__line-1">Pemerintah Provinsi Sumatera Barat</div>
                <div className="kop__line-2">Badan Kesatuan Bangsa dan Politik</div>
                <div className="kop__line-3">Provinsi Sumatera Barat</div>
                <div className="kop__alamat">
                  Jl. Jenderal Sudirman No. 51, Kota Padang, Sumatera Barat 25128 &nbsp;·&nbsp; Telp. (0751) 123456
                </div>
              </div>
              <div className="kop__spacer" />
            </div>

            <hr className="kop-line-thick" />
            <hr className="kop-line-thin" />

            <div className="doc-title">
              <div className="doc-title__main">Rekapitulasi Laporan Situasi Daerah</div>
              <div className="doc-title__sub">
                Sistem Informasi Terpadu Monitoring Situasi Daerah (SITIMDU)
              </div>
            </div>

            <div className="info-block">
              <table>
                <tbody>
                  <tr>
                    <td className="lbl">Kabupaten/Kota</td>
                    <td className="sep">:</td>
                    <td>{namaKabupaten || "Seluruh Wilayah"}</td>
                  </tr>
                  <tr>
                    <td className="lbl">Periode</td>
                    <td className="sep">:</td>
                    <td>
                      {filters.from || filters.to
                        ? `${filters.from || "-"} s/d ${filters.to || "-"}`
                        : "Seluruh Periode"}
                    </td>
                  </tr>
                  <tr>
                    <td className="lbl">Jumlah Data</td>
                    <td className="sep">:</td>
                    <td><strong>{rows.length} laporan</strong></td>
                  </tr>
                  <tr>
                    <td className="lbl">Tanggal Cetak</td>
                    <td className="sep">:</td>
                    <td>{tanggalCetak}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {rows.length === 0 ? (
              <div className="loading-wrap">Tidak ada data laporan.</div>
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th style={{ width: "4%" }}>No.</th>
                    <th style={{ width: "14%" }}>Judul / Objek Situasi</th>
                    <th style={{ width: "27%" }}>Uraian Situasi Daerah</th>
                    <th style={{ width: "12%" }}>Klasifikasi</th>
                    <th style={{ width: "13%" }}>Lokasi</th>
                    <th style={{ width: "10%" }}>Tanggal Laporan</th>
                    <th style={{ width: "10%" }}>Status Validasi</th>
                    <th style={{ width: "10%" }}>Pelapor (FKDM)</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr key={r.laporan_id ?? i}>
                      <td className="center">{i + 1}</td>
                      <td>{r.judul_laporan || "-"}</td>
                      <td>{r.uraian_situasi || r.kronologis || "-"}</td>
                      <td>{r.nama_klasifikasi || r.klasifikasi || "-"}</td>
                      <td>{formatLokasi(r)}</td>
                      <td className="center">
                        {r.tanggal_laporan
                          ? new Date(r.tanggal_laporan).toLocaleDateString("id-ID", {
                              day: "2-digit", month: "short", year: "numeric",
                            })
                          : "-"}
                      </td>
                      <td className="center">
                        {r.status_validasi === "disetujui" ? "Disetujui"
                          : r.status_validasi === "ditolak" ? "Ditolak"
                          : r.status_validasi === "menunggu" ? "Menunggu"
                          : r.status_validasi || "-"}
                      </td>
                      <td>{r.nama_pelapor || r.nama || "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            <div className="ttd">
              <div className="ttd-place">
                {tanggalCetak}<br />
                Kepala Badan Kesbangpol<br />
                {namaKabupaten || "Kabupaten/Kota"},
              </div>
              <div>(__________________________________)</div>
            </div>
          </>
        )}
      </div>
    </>
  );
}

export default function PrintSDListPage() {
  return (
    <Suspense fallback={<div style={{ padding: 40, textAlign: "center" }}>Memuat…</div>}>
      <PrintSDListPageInner />
    </Suspense>
  );
}