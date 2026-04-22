"use client";
import { Suspense } from "react";

import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import api from "@/lib/axios";
import PrintDocumentLayout from "@/components/print/PrintDocumentLayout";
import PrintSectionTable from "@/components/print/PrintSectionTable";

function AdminLaporanDetailPrintPageInner() {
  const params = useParams();
  const searchParams = useSearchParams();
  const id = params?.id;
  const initialType = (searchParams?.get("type") || "").toUpperCase();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) { setError("ID laporan tidak valid"); setLoading(false); return; }

    const tryFetch = (type, targetId) => {
      const url = type === "PK" ? `/api/laporan-pk/${targetId}` : `/api/laporan-sd/${targetId}`;
      return api.get(url, { validateStatus: () => true });
    };

    const load = async () => {
      try {
        let firstType = initialType === "PK" || initialType === "SD" ? initialType : "PK";
        let resp = await tryFetch(firstType, id);
        if (resp.status >= 200 && resp.status < 300) {
          const d = resp.data?.data || resp.data; setData({ ...d, type: firstType });
        } else {
          const altType = firstType === "PK" ? "SD" : "PK";
          const alt = await tryFetch(altType, id);
          if (alt.status >= 200 && alt.status < 300) {
            setData({ ...(alt.data?.data || alt.data), type: altType });
          } else {
            setError(resp.data?.message || "Gagal memuat detail laporan");
          }
        }
      } catch (e) {
        setError(e.message || "Terjadi kesalahan saat memuat");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [id, initialType]);

  useEffect(() => {
    if (!loading && data) {
      const t = setTimeout(() => window.print(), 600);
      return () => clearTimeout(t);
    }
  }, [loading, data]);

  if (loading) return <div style={{ padding: 40, textAlign: "center", color: "#666" }}>Memuat data laporan...</div>;
  if (error)   return <div style={{ padding: 40, textAlign: "center", color: "#c00" }}>{error}</div>;
  if (!data)   return <div style={{ padding: 40, textAlign: "center", color: "#666" }}>Data tidak tersedia</div>;

  const isPK = data.type === "PK";

  // ── Helper formatters ──────────────────────────────────────
  const fmt = (v) => v || "-";
  const fmtDate = (v) => v ? new Date(v).toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" }) : "-";
  const fmtDateTime = (v) => v ? new Date(v).toLocaleString("id-ID", { day: "2-digit", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "-";

  const lokasiStr = [data.nama_nagari, data.nama_kecamatan, data.nama_kabkota]
    .filter(Boolean).join(", ") || data.alamat_lengkap || "-";

  const statusValidasiLabel = {
    belum_divalidasi: "Belum Divalidasi",
    diterima: "Diterima",
    ditolak: "Ditolak",
  }[data.status_validasi] || fmt(data.status_validasi);

  const kerawananLabel = (v) => {
    const map = { rendah: "Rendah", sedang: "Sedang", tinggi: "Tinggi" };
    return map[String(v || "").toLowerCase()] || fmt(v);
  };

  // ── PK Sections ────────────────────────────────────────────
  const sectionAPK = [
    ["Jenis Laporan",      "Potensi Konflik"],
    ["Judul",              fmt(data.judul_laporan)],
    ["Tanggal Kejadian",   fmtDate(data.tanggal)],
    ["Kerawanan",          kerawananLabel(data.kerawanan)],
    ["Status Validasi",    statusValidasiLabel],
    ...(data.feedback_admin ? [["Feedback Admin", fmt(data.feedback_admin)]] : []),
    ...(data.selesai_at ? [["Selesai Pada", fmtDateTime(data.selesai_at)]] : []),
  ];

  const sectionBPK = [
    ["Nagari",             fmt(data.nama_nagari)],
    ["Kecamatan",          fmt(data.nama_kecamatan)],
    ["Kabupaten/Kota",     fmt(data.nama_kabkota)],
    ["Alamat Lengkap",     fmt(data.alamat_lengkap)],
    ...(data.latitude && data.longitude ? [["Koordinat", `${data.latitude}, ${data.longitude}`]] : []),
    ["Lokasi Ringkas",     lokasiStr],
  ];

  const sectionCPK = [
    ["Jenis Potensi",      fmt(data.nama_potensi || data.jenis_potensi)],
    ["Nama Operator",      fmt(data.pelapor)],
    ["Nama Kepala",        fmt(data.nama_kepala)],
  ];

  const approvalLabel = {
    disetujui: "Disetujui",
    ditolak:   "Ditolak",
  }[data.approval_status] || (data.approval_status == null ? "Menunggu" : fmt(data.approval_status));

  const sectionDPK = [
    ["Status Approval",    approvalLabel],
    ...(data.approved_at ? [["Disetujui Pada", fmtDateTime(data.approved_at)]] : []),
    ...(data.approved_by ? [["Disetujui Oleh", fmt(data.approved_by?.nama || data.approved_by?.name || data.approved_by?.nik)]] : []),
  ];

  // ── SD Sections ────────────────────────────────────────────
  const sectionASD = [
    ["Jenis Laporan",      "Situasi Daerah"],
    ["Judul",              fmt(data.judul_laporan)],
    ["Tanggal Laporan",    fmtDate(data.tanggal)],
    ["Klasifikasi",        fmt(data.klasifikasi || data.nama_klasifikasi)],
    ["Kerawanan",          kerawananLabel(data.kerawanan)],
    ["Status Validasi",    statusValidasiLabel],
    ...(data.feedback_admin ? [["Feedback Admin", fmt(data.feedback_admin)]] : []),
  ];

  const sectionBSD = [
    ["Nagari",             fmt(data.nama_nagari)],
    ["Kecamatan",          fmt(data.nama_kecamatan)],
    ["Kabupaten/Kota",     fmt(data.nama_kabkota)],
    ["Alamat Lengkap",     fmt(data.alamat_lengkap)],
    ...(data.latitude && data.longitude ? [["Koordinat", `${data.latitude}, ${data.longitude}`]] : []),
  ];

  const sectionCSD = [
    ["Deskripsi Laporan",  fmt(data.deskripsi_laporan)],
    ...(data.catatan ? [["Catatan", fmt(data.catatan)]] : []),
    ["Nama Pelapor",       fmt(data.nama_pembuat)],
  ];

  // ── Tindak Lanjut (PK only) ───────────────────────────────
  const instruksiList = Array.isArray(data.instruksi_tindaklanjut) ? data.instruksi_tindaklanjut : [];

  // ── File Pendukung (SD) ────────────────────────────────────
  const filePendukung = Array.isArray(data.file_pendukung) ? data.file_pendukung : [];

  // ── Pelapor / Pengguna ─────────────────────────────────────
  const createdBy = data.created_by;
  const sectionPelapor = createdBy ? [
    ["Nama",        fmt(createdBy.nama || createdBy.name)],
    ["NIK",         fmt(createdBy.nik)],
    ["Jabatan",     fmt(createdBy.jabatan)],
    ["Wilayah",     fmt(createdBy.nama_kabkota || createdBy.instansi_nama)],
  ] : null;

  const docTitle = isPK
    ? `Laporan Potensi Konflik – ${data.nama_potensi || "PK"}`
    : `Laporan Situasi Daerah – ${data.klasifikasi || data.nama_klasifikasi || "SD"}`;

  return (
    <PrintDocumentLayout
      title={docTitle}
      subtitle="Badan Kesbangpol Provinsi Sumatera Barat"
      printedAt={new Date().toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" })}
    >
      {isPK ? (
        <>
          {/* A. Informasi Laporan */}
          <PrintSectionTable
            title="A. Informasi Laporan"
            rows={sectionAPK}
          />

          {/* B. Lokasi */}
          <PrintSectionTable
            title="B. Lokasi Kejadian"
            rows={sectionBPK}
          />

          {/* C. Detail PK */}
          <PrintSectionTable
            title="C. Detail Potensi Konflik"
            rows={sectionCPK}
          />

          {/* D. Approval */}
          <PrintSectionTable
            title="D. Status Persetujuan Kepala Kesbangpol"
            rows={sectionDPK}
          />

          {/* E. Tindak Lanjut */}
          <section style={{ marginBottom: 20, pageBreakBefore: "always" }}>
            <div style={{ fontWeight: 700, fontSize: 13, borderBottom: "2px solid #233897", paddingBottom: 4, marginBottom: 10, color: "#233897", fontFamily: "inherit" }}>
              E. Tindak Lanjut
            </div>
            {instruksiList.length === 0 ? (
              <p style={{ fontSize: 12, color: "#666" }}>Belum ada tindak lanjut.</p>
            ) : (
              instruksiList.map((tl, idx) => {
                const files = Array.isArray(tl?.files) ? tl.files : [];
                return (
                  <div key={tl.instruksi_id || idx} style={{ marginBottom: 16, paddingLeft: 12, borderLeft: "3px solid #233897" }}>
                    <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 6, fontFamily: "inherit" }}>
                      {idx + 1}. Tindak Lanjut
                    </div>
                    <table style={{ width: "100%", fontSize: 13, borderCollapse: "collapse", fontFamily: "inherit" }}>
                      <tbody>
                        {[
                          ["Penindaklanjut", fmt(tl.tindak_lanjut_custom || tl.tindak_lanjut)],
                          ["Deskripsi",      fmt(tl.deskripsi_tindakan)],
                          ["Tanggal",        fmtDateTime(tl.created_at)],
                          ["Oleh",           fmt(tl.nama_admin)],
                        ].map(([label, value]) => (
                          <tr key={label}>
                            <td style={{ width: "35%", padding: "2px 8px 2px 0", color: "#555", verticalAlign: "top" }}>{label}</td>
                            <td style={{ padding: "2px 0", verticalAlign: "top" }}>{value}</td>
                          </tr>
                        ))}
                        {files.length > 0 && (
                          <tr>
                            <td style={{ padding: "2px 8px 2px 0", color: "#555", verticalAlign: "top" }}>File</td>
                            <td style={{ padding: "2px 0" }}>
                              {files.map((f, fi) => (
                                <span key={fi} style={{ display: "block" }}>{f.nama_file || `File ${fi + 1}`}</span>
                              ))}
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                );
              })
            )}
          </section>

          {/* F. Pengirim */}
          {sectionPelapor && (
            <PrintSectionTable
              title="F. Informasi Pengirim"
              rows={sectionPelapor}
            />
          )}

        </>
      ) : (
        <>
          {/* A. Informasi Laporan SD */}
          <PrintSectionTable
            title="A. Informasi Laporan"
            rows={sectionASD}
          />

          {/* B. Lokasi */}
          <PrintSectionTable
            title="B. Lokasi"
            rows={sectionBSD}
          />

          {/* C. Isi Laporan */}
          <PrintSectionTable
            title="C. Isi Laporan"
            rows={sectionCSD}
          />

          {/* D. File Pendukung */}
          {filePendukung.length > 0 && (
            <section style={{ marginBottom: 20 }}>
              <div style={{ fontWeight: 700, fontSize: 13, borderBottom: "2px solid #233897", paddingBottom: 4, marginBottom: 10, color: "#233897" }}>
                D. File Pendukung
              </div>
              <table style={{ width: "100%", fontSize: 12, borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ background: "#f3f4f6" }}>
                    <th style={{ padding: "4px 8px", textAlign: "left", fontWeight: 600 }}>No</th>
                    <th style={{ padding: "4px 8px", textAlign: "left", fontWeight: 600 }}>Nama File</th>
                    <th style={{ padding: "4px 8px", textAlign: "left", fontWeight: 600 }}>Diunggah Oleh</th>
                  </tr>
                </thead>
                <tbody>
                  {filePendukung.map((f, fi) => (
                    <tr key={f.file_id || fi} style={{ borderBottom: "1px solid #e5e7eb" }}>
                      <td style={{ padding: "4px 8px" }}>{fi + 1}</td>
                      <td style={{ padding: "4px 8px" }}>{f.nama_file || "-"}</td>
                      <td style={{ padding: "4px 8px" }}>{f.nama_uploader || "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}

          {/* E. Pengirim */}
          {sectionPelapor && (
            <PrintSectionTable
              title={filePendukung.length > 0 ? "E. Informasi Pelapor" : "D. Informasi Pelapor"}
              rows={sectionPelapor}
            />
          )}

          {/* Riwayat */}
          <PrintSectionTable
            title={filePendukung.length > 0 ? "F. Riwayat" : "E. Riwayat"}
            rows={[
              ["Dibuat",      fmtDateTime(data.created_at)],
              ["Diperbarui",  fmtDateTime(data.updated_at)],
            ]}
          />
        </>
      )}
    </PrintDocumentLayout>
  );
}

export default function Page(props) { return <Suspense fallback={null}><AdminLaporanDetailPrintPageInner {...props} /></Suspense>; }
