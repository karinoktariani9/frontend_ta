"use client";
import { Suspense } from "react";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import api from "@/lib/axios";

// ─── Util ────────────────────────────────────────────────────────────────────
const formatLokasi = (r) => {
  const parts = [];
  if (r.nama_nagari)    parts.push(r.nama_nagari);
  if (r.nama_kecamatan) parts.push(`Kec. ${r.nama_kecamatan}`);
  if (r.nama_kabkota)   parts.push(r.nama_kabkota);
  return parts.length ? parts.join(", ") : (r.alamat_lengkap || "-");
};

const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" }) : "-";

const statusLabel = (s) =>
  ({ diterima: "Diterima", ditolak: "Ditolak", belum_divalidasi: "Belum Divalidasi" }[s] ?? s ?? "-");

const approvalLabel = (s) =>
  s === "disetujui" ? "Disetujui" : s === "ditolak" ? "Ditolak" : "Menunggu";

const getType = (r) => {
  if (r.jenis_laporan === "potensi_konflik") return "PK";
  if (r.jenis_laporan === "situasi_daerah")  return "SD";
  return r.type === "PK" || r.type === "SD" ? r.type : "-";
};

// ─── Definisi kolom ───────────────────────────────────────────────────────────
const ALL_COLUMNS = [
  { key: "no",               label: "No",                    width: 28,  always: true, center: true },
  { key: "tanggal",          label: "Tanggal",               width: 70,  center: true },
  { key: "jenis",            label: "Jenis",                 width: 55,  center: true },
  { key: "objek_konflik",    label: "Objek Konflik / Judul", width: 90 },
  { key: "kronologis",       label: "Kronologis / Deskripsi",width: 130 },
  { key: "pihak_berkonflik", label: "Pihak yang Berkonflik", width: 90,  center: true, pkOnly: true },
  { key: "lokasi",           label: "Lokasi",                width: 110 },
  { key: "jenis_potensi",    label: "Jenis Potensi / Klasifikasi", width: 90,  center: true },
  { key: "upaya",            label: "Upaya Penyelesaian",    width: 100, pkOnly: true },
  { key: "rekomendasi",      label: "Rekomendasi Pelapor",   width: 130, sdOnly: true },
  { key: "pelapor",          label: "Nama Pelapor",          width: 85,  center: true },
  { key: "kerawanan",        label: "Kerawanan",             width: 60,  center: true },
  { key: "status_validasi",  label: "Status Validasi",       width: 70,  center: true },
  { key: "approval",         label: "Approval Kepala",       width: 70,  center: true, pkOnly: true },
];

// Default sesuai permintaan
const DEFAULT_SELECTED = new Set([
  "no", "tanggal", "objek_konflik", "kronologis",
  "pihak_berkonflik", "lokasi", "jenis_potensi", "upaya",
]);

const getCellValue = (key, r) => {
  const isPK = getType(r) === "PK";
  switch (key) {
    case "tanggal":          return fmtDate(r.tanggal);
    case "jenis":            return isPK ? "Potensi Konflik" : "Situasi Daerah";
    case "objek_konflik":    return r.judul_laporan || "-";
    case "kronologis":       { const txt = isPK ? (r.kronologis || "-") : (r.deskripsi_laporan || "-"); return txt.length > 150 ? txt.slice(0, 150) + "…" : txt; }
    case "pihak_berkonflik": return isPK ? (r.pihak_berkonflik || "-") : "-";
    case "lokasi":           return formatLokasi(r);
    case "jenis_potensi":    return isPK ? (r.jenis_potensi || "-") : (r.klasifikasi || "-");
    case "upaya":            return isPK ? (r.upaya_penyelesaian || "-") : "-";
    case "rekomendasi":      return isPK ? "-" : (r.catatan || "-");
    case "pelapor":          return r.nama_fkdm || r.nama_operator || "-";
    case "kerawanan":        return r.kerawanan ? r.kerawanan.charAt(0).toUpperCase() + r.kerawanan.slice(1) : "-";
    case "status_validasi":  return statusLabel(r.status_validasi);
    case "approval":         return isPK ? (approvalLabel(r.approval_status) + (r.nama_kepala ? " / " + r.nama_kepala : "")) : "-";
    default:                 return "-";
  }
};

// ─── Main ────────────────────────────────────────────────────────────────────
function AdminAllReportsPrintPageInner() {
  const searchParams  = useSearchParams();
  const [rows, setRows]         = useState([]);
  console.log('searchParams:', Object.fromEntries(searchParams?.entries?.() || []));
  const [error, setError]       = useState("");
  const [loading, setLoading]   = useState(true);
  const [selected, setSelected] = useState(new Set(DEFAULT_SELECTED));

  const filters = useMemo(() => {
    const ps = searchParams;
    const jenis = (ps?.get("jenis") || "").trim().toUpperCase();
    const kodeKab = ps?.get("kode_kab") || "";
    const statusValidasi = ps?.get("status_validasi") || "";
    return {
      mode:  ps?.get("mode")  || "all",
      title: ps?.get("title") || "",
      from:  ps?.get("from")  || "",
      to:    ps?.get("to")    || "",
      jenis,
      status_validasi: statusValidasi,
      kode_kab: kodeKab,
    };
  }, [searchParams]);

  useEffect(() => {
    let ignore = false;
    async function load() {
      setLoading(true); setError("");
      try {
        const params = { page: 1, limit: 1000 };
        if (filters.title) params.search    = filters.title;
        if (filters.from)  params.tanggal_dari    = filters.from;
        if (filters.to)    params.tanggal_sampai = filters.to;
        if (filters.mode === "unval") params.status_validasi = "belum_divalidasi";
        if (filters.status_validasi) params.status_validasi = filters.status_validasi;
        if (filters.jenis) params.jenis_laporan = filters.jenis === 'PK' ? 'potensi_konflik' : filters.jenis === 'SD' ? 'situasi_daerah' : '';
        if (params.jenis_laporan === '') delete params.jenis_laporan;
        if (filters.kode_kab) params.kode_kab = filters.kode_kab;
        if (filters.jenis) { const jl = filters.jenis === "PK" ? "potensi_konflik" : filters.jenis === "SD" ? "situasi_daerah" : ""; if (jl) params.jenis_laporan = jl; }
        console.log('PARAMS SENT:', JSON.stringify(params));
        console.log('filters:', filters, 'params:', params);
        const resp = await api.get("/api/admin/laporan", { params, validateStatus: () => true });
        if (!ignore) {
          console.log('RESP TOTAL:', resp.data?.pagination, 'DATA LEN:', resp.data?.data?.length);
          if (resp.status >= 200 && resp.status < 300) {
            let list = Array.isArray(resp.data?.data) ? resp.data.data : [];
            if (filters.jenis) {
              const jenisVal = filters.jenis === "PK" ? "potensi_konflik" : "situasi_daerah";
              list = list.filter(r => r.jenis_laporan === jenisVal);
            }
            setRows(list);
          } else {
            setRows([]); setError(resp.data?.message || `Gagal memuat data (${resp.status})`);
          }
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

  const tanggalCetak = useMemo(() => new Date().toLocaleDateString("id-ID", {
    day: "2-digit", month: "long", year: "numeric",
  }), []);

  const judulDokumen = useMemo(() => {
    if (filters.jenis === "PK") return "Daftar Laporan Potensi Konflik";
    if (filters.jenis === "SD") return "Daftar Laporan Situasi Daerah";
    if (filters.mode === "unval") return "Daftar Laporan Belum Divalidasi";
    return "Daftar Laporan Potensi Konflik dan Situasi Daerah";
  }, [filters]);

  const toggleCol  = (key) => setSelected(prev => { const n = new Set(prev); n.has(key) ? n.delete(key) : n.add(key); return n; });
  const selectAll  = () => setSelected(new Set(ALL_COLUMNS.map(c => c.key)));
  const resetCols  = () => setSelected(new Set(DEFAULT_SELECTED));
  const doPrint    = () => window.print();

  const activeCols = ALL_COLUMNS.filter(c => c.always || selected.has(c.key));

  return (
    <>
      <style>{`
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        html, body {
          font-family: 'Times New Roman', Times, serif;
          font-size: 12pt; color: #000; background: #e5e7eb;
          -webkit-print-color-adjust: exact; print-color-adjust: exact;
        }

        /* ── Selector bar ── */
        .cs-bar {
          position: fixed; top: 0; left: 0; right: 0; z-index: 9999;
          background: #1e3a8a; padding: 10px 20px;
          display: flex; align-items: center; gap: 12px; flex-wrap: wrap;
          box-shadow: 0 2px 16px rgba(0,0,0,.3);
          font-family: Arial, sans-serif;
        }
        .cs-bar__label { font-size: 12px; font-weight: 700; color: #fff; white-space: nowrap; }
        .cs-bar__cols  { display: flex; flex-wrap: wrap; gap: 6px; flex: 1; }
        .cs-chip {
          display: inline-flex; align-items: center; gap: 4px;
          padding: 4px 10px; border-radius: 5px; font-size: 11px; cursor: pointer;
          user-select: none; transition: all .12s;
          border: 1.5px solid rgba(255,255,255,.3); color: rgba(255,255,255,.7);
          background: rgba(255,255,255,.08);
        }
        .cs-chip:hover   { background: rgba(255,255,255,.18); color: #fff; }
        .cs-chip.on      { background: #fff; color: #1e3a8a; font-weight: 700; border-color: #fff; }
        .cs-chip.always  { opacity: .45; cursor: default; background: rgba(255,255,255,.08); color: rgba(255,255,255,.5); }
        .cs-bar__btns { display: flex; gap: 8px; flex-shrink: 0; }
        .cs-btn {
          padding: 6px 14px; border-radius: 6px; font-size: 12px; font-weight: 700;
          cursor: pointer; border: none; font-family: Arial, sans-serif;
        }
        .cs-btn-print { background: #22c55e; color: #fff; }
        .cs-btn-print:hover { background: #16a34a; }
        .cs-btn-all   { background: rgba(255,255,255,.15); color: #fff; border: 1.5px solid rgba(255,255,255,.3); }
        .cs-btn-all:hover { background: rgba(255,255,255,.25); }
        .cs-btn-reset { background: rgba(255,255,255,.15); color: #fff; border: 1.5px solid rgba(255,255,255,.3); }
        .cs-btn-reset:hover { background: rgba(255,255,255,.25); }

        /* ── Page ── */
        .page {
          width: 297mm; min-height: 210mm;
          margin: 80px auto 40px;
          padding: 15mm 20mm 15mm 25mm;
          background: #fff;
          box-shadow: 0 4px 32px rgba(0,0,0,.15);
        }

        /* ── KOP ── */
        .kop { display: flex; align-items: center; gap: 14px; margin-bottom: 8px; }
        .kop__logo { width: 68px; height: 68px; flex-shrink: 0; }
        .kop__logo img { width: 100%; height: 100%; object-fit: contain; }
        .kop__text { flex: 1; text-align: center; }
        .kop__line-1 { font-size: 12pt; font-weight: bold; text-transform: uppercase; }
        .kop__line-2 { font-size: 14pt; font-weight: bold; text-transform: uppercase; letter-spacing: .03em; }
        .kop__line-3 { font-size: 11.5pt; font-weight: bold; text-transform: uppercase; }
        .kop__alamat { font-size: 9pt; margin-top: 2px; }
        .kop__spacer { width: 68px; flex-shrink: 0; }
        .kop-line-thick { border: none; border-top: 4px solid #000; margin: 0; }
        .kop-line-thin  { border: none; border-top: 1.5px solid #000; margin: 2px 0 0; }

        /* ── Judul ── */
        .doc-title { text-align: center; margin: 14px 0 10px; }
        .doc-title__main { font-size: 13pt; font-weight: bold; text-transform: uppercase; text-decoration: underline; }
        .doc-title__sub  { font-size: 11pt; text-transform: uppercase; }

        /* ── Info ── */
        .info-block { margin: 8px 0 10px; font-size: 10.5pt; }
        .info-block table { border: none; border-collapse: collapse; }
        .info-block td { padding: 1px 0; vertical-align: top; }
        .info-block .lbl { width: 130px; }
        .info-block .sep { width: 20px; text-align: center; }

        /* ── Data table ── */
        .data-table { width: 100%; border-collapse: collapse; font-size: 8pt; margin-top: 4px; table-layout: fixed; }
        .data-table th,
        .data-table td { border: 1px solid #000; padding: 5px 6px; vertical-align: middle; word-break: break-word; overflow-wrap: break-word; text-align: center; }
        .data-table thead tr { background: #c8c8c8; }
        .data-table thead th { text-align: center; font-weight: bold; font-size: 9pt; text-transform: uppercase; }
        .data-table tbody td.c { text-align: center; vertical-align: middle; word-break: break-word; hyphens: auto; }
        .data-table tbody tr:nth-child(even) { background: #f0f0f0; }

        /* ── Footer ── */
        .footer { margin-top: 20px; display: flex; justify-content: space-between; align-items: flex-start; font-size: 10.5pt; }
        .footer__note { font-size: 9pt; color: #333; line-height: 1.7; max-width: 280px; font-style: italic; }
        .footer__sign { text-align: center; }
        .footer__sign-place { margin-bottom: 52px; line-height: 1.6; }
        .footer__sign-name  { font-weight: bold; text-decoration: underline; }
        .footer__sign-nip   { font-size: 10pt; }

        /* ── Print ── */
        @media print {
          @page { size: A4 landscape; margin: 12mm 18mm 12mm 22mm; }
          html, body { background: #fff; }
          .cs-bar { display: none !important; }
          .page { margin: 0; padding: 0; box-shadow: none; width: 100%; }
          .data-table thead { display: table-header-group; }
          .data-table tbody tr { page-break-inside: avoid; }
        }

        .loading-wrap { text-align: center; padding: 60px; font-family: Arial, sans-serif; color: #555; font-size: 13pt; }
      `}</style>

      {/* ── Selector Bar ── */}
      <div className="cs-bar">
        <div className="cs-bar__label">📋 Kolom:</div>
        <div className="cs-bar__cols">
          {ALL_COLUMNS.map(col => (
            <div
              key={col.key}
              className={`cs-chip ${col.always ? "always" : selected.has(col.key) ? "on" : ""}`}
              onClick={() => !col.always && toggleCol(col.key)}
            >
              {!col.always && <span>{selected.has(col.key) ? "✓" : "+"}</span>}
              {col.label}
              {col.pkOnly && <span style={{ fontSize: 9, opacity: .7, marginLeft: 2 }}>PK</span>}
              {col.sdOnly && <span style={{ fontSize: 9, opacity: .7, marginLeft: 2 }}>SD</span>}
            </div>
          ))}
        </div>
        <div className="cs-bar__btns">
          <button className="cs-btn cs-btn-all"   onClick={selectAll}>Semua</button>
          <button className="cs-btn cs-btn-reset" onClick={resetCols}>Reset</button>
          <button className="cs-btn cs-btn-print" onClick={doPrint}>🖨 Cetak</button>
        </div>
      </div>

      {/* ── Dokumen ── */}
      <div className="page">
        {loading ? (
          <div className="loading-wrap">Memuat data laporan…</div>
        ) : error ? (
          <div className="loading-wrap" style={{ color: "red" }}>⚠ {error}</div>
        ) : (
          <>
            {/* KOP */}
            <div className="kop">
              <div className="kop__logo"><img src="/logo-sumbar.png" alt="Logo" /></div>
              <div className="kop__text">
                <div className="kop__line-1">Pemerintah Provinsi Sumatera Barat</div>
                <div className="kop__line-2">Badan Kesatuan Bangsa dan Politik</div>
                <div className="kop__line-3">Provinsi Sumatera Barat</div>
                <div className="kop__alamat">Jl. Jenderal Sudirman No. 51, Kota Padang, Sumatera Barat 25128 &nbsp;·&nbsp; Telp. (0751) 123456</div>
              </div>
              <div className="kop__spacer" />
            </div>
            <hr className="kop-line-thick" /><hr className="kop-line-thin" />

            {/* Judul */}
            <div className="doc-title">
              <div className="doc-title__main">{judulDokumen}</div>
              <div className="doc-title__sub">Sistem Pelaporan Situasi Daerah dan Monitoring Potensi Konflik — Sistem Informasi Terpadu Monitoring Situasi Daerah</div>
            </div>

            {/* Info */}
            <div className="info-block">
              <table><tbody>
                <tr><td className="lbl">Periode</td><td className="sep">:</td><td>{filters.from || filters.to ? `${filters.from || "-"} s/d ${filters.to || "-"}` : "Seluruh Periode"}</td></tr>
                {filters.jenis && <tr><td className="lbl">Jenis Laporan</td><td className="sep">:</td><td>{filters.jenis === "PK" ? "Potensi Konflik" : "Situasi Daerah"}</td></tr>}
                {filters.mode === "unval" && <tr><td className="lbl">Status</td><td className="sep">:</td><td>Belum Divalidasi</td></tr>}
                {filters.title && <tr><td className="lbl">Kata Kunci</td><td className="sep">:</td><td>{filters.title}</td></tr>}
                <tr><td className="lbl">Jumlah Data</td><td className="sep">:</td><td><strong>{rows.length} laporan</strong></td></tr>
                <tr><td className="lbl">Tanggal Cetak</td><td className="sep">:</td><td>{tanggalCetak}</td></tr>
              </tbody></table>
            </div>

            {/* Tabel */}
            <table className="data-table">
              <colgroup>
                {activeCols.map(col => (
                  <col key={col.key} style={col.width ? { width: col.width + 'px' } : { width: 'auto' }} />
                ))}
              </colgroup>
              <thead>
                <tr>
                  {activeCols.map(col => (
                    <th key={col.key}>{col.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 ? (
                  <tr><td colSpan={activeCols.length} style={{ textAlign: "center", fontStyle: "italic", padding: 16 }}>Tidak ada data laporan.</td></tr>
                ) : rows.map((r, idx) => (
                  <tr key={r.laporan_id || idx}>
                    {activeCols.map(col => (
                      <td key={col.key} className={col.center ? "c" : ""}>
                        {col.key === "no" ? idx + 1 : getCellValue(col.key, r)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Footer */}
            <div className="footer">
              <div className="footer__note">
                * Dokumen ini dicetak secara otomatis melalui Sistem Pelaporan Situasi Daerah dan Monitoring Potensi Konflik dan tidak memerlukan cap basah.<br />
                * Data yang tersaji merupakan data per tanggal cetak. Mohon verifikasi apabila digunakan untuk keperluan resmi.
              </div>
              <div className="footer__sign">
                <div className="footer__sign-place">Padang, {tanggalCetak}<br />Kepala Badan Kesbangpol<br />Provinsi Sumatera Barat,</div>
                <div className="footer__sign-name">( __________________________ )</div>
                <div className="footer__sign-nip">NIP. ____________________</div>
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}

export default function Page(props) { return <Suspense fallback={null}><AdminAllReportsPrintPageInner {...props} /></Suspense>; }
