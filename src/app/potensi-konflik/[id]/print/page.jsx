"use client";
import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import api from "@/lib/axios";
import PrintDocumentLayout from "@/components/print/PrintDocumentLayout";
import PrintSectionTable from "@/components/print/PrintSectionTable";

export default function PrintPKPage() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    let ignore = false;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const resp = await api.get(`/api/laporan-pk/${id}`, { validateStatus: () => true });
        if (!ignore) {
          if (resp.status >= 200 && resp.status < 300) {
            setData(resp.data?.data || null);
          } else {
            setError(resp.data?.message || `Gagal memuat data (status ${resp.status})`);
          }
        }
      } catch (e) {
        if (!ignore) setError(e.message || "Terjadi kesalahan memuat data");
      } finally {
        if (!ignore) setLoading(false);
      }
    }
    load();
    return () => { ignore = true; };
  }, [id]);

  useEffect(() => {
    if (!loading && !error && data) {
      const t = setTimeout(() => {
        try { window.print(); } catch {}
      }, 400);
      return () => clearTimeout(t);
    }
  }, [loading, error, data]);

  const tanggalCetak = useMemo(() => new Date().toLocaleString("id-ID"), []);

  const tanggalLaporan  = data?.tanggal       ? new Date(data.tanggal).toLocaleDateString("id-ID") : "-";
  const judul           = data?.judul_laporan  || data?.judul || "-";
  const pelapor         = data?.pelapor        || "-";
  const namaKepala      = data?.nama_kepala    || "-";
  const kabupaten       = data?.nama_kabkota   || "-";
  const kecamatan       = data?.nama_kecamatan || "-";
  const nagari          = data?.nama_nagari    || "-";
  const alamat          = data?.alamat_lengkap || "-";
  const kerawanan       = data?.kerawanan      || "-";
  const kerawananLabel  = kerawanan === "tinggi" ? "Tinggi"
    : kerawanan === "sedang" ? "Sedang"
    : kerawanan === "rendah" ? "Rendah"
    : kerawanan || "-";
  const statusValidasiRaw = data?.status_validasi || "";
  const statusValidasi = statusValidasiRaw === "belum_divalidasi" ? "Belum Divalidasi"
    : statusValidasiRaw === "valid" ? "Valid"
    : statusValidasiRaw === "tidak_valid" ? "Tidak Valid"
    : statusValidasiRaw || "-";
  const approvalStatus  = data?.approval_status || "-";
  const jenisPotensi    = data?.nama_potensi   || "-";
  const kronologis      = data?.kronologis     || "-";
  const pihakBerkonflik = data?.pihak_berkonflik    || "-";
  const upaya           = data?.upaya_penyelesaian  || "-";
  const rekomendasi     = data?.rekomendasi_pelapor || "-";
  const feedbackAdmin   = data?.feedback_admin || "-";
  const lat             = data?.latitude;
  const lng             = data?.longitude;
  const koorStr         = (lat != null && lng != null) ? `Lat: ${lat}, Lng: ${lng}` : "-";

  const files = useMemo(
    () => Array.isArray(data?.file_pendukung) ? data.file_pendukung : [],
    [data]
  );

  const instruksiList = useMemo(
    () => Array.isArray(data?.instruksi_tindaklanjut) ? data.instruksi_tindaklanjut : [],
    [data]
  );

  const kodeId = useMemo(() => {
    const raw = (data?.laporan_id || id || "").toString();
    return `PK-${raw.slice(0, 8).toUpperCase()}`;
  }, [data, id]);

  return (
    <PrintDocumentLayout
      title="LAPORAN POTENSI KONFLIK"
      subtitle="Sistem Pelaporan Situasi Daerah dan Monitoring Potensi Konflik"
      printedAt={tanggalCetak}
    >
      {loading ? (
        <div style={{ marginTop: 12 }}>Memuat...</div>
      ) : error ? (
        <div style={{ marginTop: 12, color: "red" }}>{error}</div>
      ) : (
        <>
          <PrintSectionTable
            title="Section A — Identitas Laporan"
            rows={[
              { label: "Judul Laporan",          value: judul },
              { label: "Tanggal Laporan",         value: tanggalLaporan },
              { label: "Jenis Potensi / Konflik", value: jenisPotensi },
              { label: "Tingkat Kerawanan",       value: kerawananLabel },
              { label: "Pelapor",                 value: pelapor },
              { label: "Disetujui Kepala",        value: namaKepala || (approvalStatus === "disetujui" ? "Ya" : approvalStatus === "ditolak" ? "Ditolak" : "Belum") },
            ]}
          />

          <PrintSectionTable
            title="Section B — Lokasi"
            rows={[
              { label: "Kabupaten/Kota", value: kabupaten },
              { label: "Kecamatan",      value: kecamatan },
              { label: "Nagari",         value: nagari },
              { label: "Alamat Lengkap", value: alamat },
            ]}
          />

          <PrintSectionTable
            title="Section C — Uraian Laporan"
            rows={[
              { label: "Kronologis/Deskripsi",  value: <pre className="print-doc__pre">{kronologis}</pre> },
              { label: "Pihak yang Berkonflik", value: pihakBerkonflik },
              { label: "Upaya Penyelesaian",    value: <pre className="print-doc__pre">{upaya}</pre> },
              { label: "Rekomendasi Pelapor",   value: <pre className="print-doc__pre">{rekomendasi}</pre> },
            ]}
          />

          {instruksiList.length > 0 && (
            <PrintSectionTable
              title="Section E — Tindak Lanjut"
              rows={instruksiList.map((it, i) => ({
                label: `Instruksi ${i + 1}`,
                value: (
                  <div>
                    <div><strong>Tindakan:</strong> {it.tindak_lanjut_custom || it.tindak_lanjut || "-"}</div>
                    {it.deskripsi_tindakan && (
                      <div><strong>Deskripsi:</strong> {it.deskripsi_tindakan}</div>
                    )}
                    <div><strong>Admin:</strong> {it.nama_admin || "-"}</div>
                    <div><strong>Tanggal:</strong> {it.created_at ? new Date(it.created_at).toLocaleDateString("id-ID") : "-"}</div>
                    {Array.isArray(it.files) && it.files.filter(f => f.level_sesudah).length > 0 && (
                      <div style={{marginTop:4}}><strong>Hasil:</strong> Kerawanan {it.files.find(f=>f.level_sesudah)?.level_sebelum || "-"} → {it.files.find(f=>f.level_sesudah)?.level_sesudah || "-"} [{it.files.find(f=>f.status_tindak)?.status_tindak || "-"}]</div>
                    )}
                  </div>
                ),
              }))}
            />
          )}

          <div className="print-doc__footer" style={{ justifyContent: "flex-end" }}>
            <div className="print-doc__ttd-col" style={{ textAlign: "right" }}>
              <div>Padang, {tanggalLaporan}</div>
              <div>Kepala Kesbangpol</div>
              <div>{kabupaten}</div>
              <div className="print-doc__ttd-space" />
              <div>(........................................)</div>
            </div>
          </div>
          <div className="print-doc__note">Dokumen ini dicetak melalui Sistem Pelaporan Situasi Daerah dan Monitoring Potensi Konflik.</div>
        </>
      )}
    </PrintDocumentLayout>
  );
}