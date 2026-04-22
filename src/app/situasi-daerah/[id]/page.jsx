"use client";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState, useMemo } from "react";
import { useAutoRefresh } from "@/lib/useSocket";
import DashboardLayout from "@/app/(dashboard)/components/DashboardLayout";
import {
  Home, FileText, UserRound, KeyRound, LogOut, ArrowLeft,
  MapPin, Calendar, ChevronDown, ChevronUp, Paperclip, Upload,
} from "lucide-react";
import api from "@/lib/axios";

const InfoRow = ({ label, children }) => (
  <div style={{ display: "flex", gap: 12, padding: "10px 0", borderBottom: "1px solid #f3f4f6", alignItems: "flex-start" }}>
    <div style={{ flex: "0 0 160px", fontSize: 12, fontWeight: 600, color: "#6b7280", paddingTop: 2 }}>{label}</div>
    <div style={{ flex: 1, fontSize: 13, color: "#111827", lineHeight: 1.6 }}>{children ?? "-"}</div>
  </div>
);

const Section = ({ title, icon: Icon, children, defaultOpen = true }) => {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: 12, overflow: "hidden", marginBottom: 16 }}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        style={{
          width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between",
          padding: "14px 20px", background: "none", border: "none", cursor: "pointer",
          borderBottom: open ? "1px solid #e5e7eb" : "none",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {Icon && (
            <div style={{ width: 32, height: 32, borderRadius: 8, background: "#eef2ff", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Icon size={16} color="#233897" />
            </div>
          )}
          <span style={{ fontSize: 13, fontWeight: 700, color: "#111827", textTransform: "uppercase", letterSpacing: ".06em" }}>{title}</span>
        </div>
        {open ? <ChevronUp size={16} color="#9ca3af" /> : <ChevronDown size={16} color="#9ca3af" />}
      </button>
      {open && <div style={{ padding: "4px 20px 16px" }}>{children}</div>}
    </div>
  );
};

export default function DetailSituasiDaerahPage() {
  const { id }  = useParams();
  const router  = useRouter();

  const [user, setUser]           = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError]         = useState("");
  const [data, setData]           = useState(null);

  const [newFiles, setNewFiles]       = useState([]);
  const [uploading, setUploading]     = useState(false);
  const [uploadError, setUploadError] = useState("");

  const navItems = useMemo(() => ([
    { label: "Dashboard",      icon: Home,      href: "/dashboard" },
    { label: "Situasi Daerah", icon: FileText,  active: true, href: "/situasi-daerah" },
    { label: "Akun",           icon: UserRound, href: "/akun" },
    { label: "Ganti Password", icon: KeyRound,  href: "/ganti-password" },
    { label: "Keluar",         icon: LogOut,    onClick: () => { document.dispatchEvent(new CustomEvent("sitimdu:logout")); } },
  ]), []);

  useEffect(() => {
    api.get("/api/auth/me", { validateStatus: () => true }).then((res) => {
      if (res.status === 200) setUser(res.data?.data || null);
    });
  }, []);

  const files = useMemo(() => Array.isArray(data?.file_pendukung) ? data.file_pendukung : [], [data]);

  const loadDetail = async () => {
    if (!id) return;
    setIsLoading(true);
    setError("");
    try {
      const resp = await api.get(`/api/laporan-sd/${id}`, { validateStatus: () => true });
      if (resp.status >= 200 && resp.status < 300) {
        setData(resp.data?.data || null);
      } else {
        setError(resp.data?.message || "Gagal memuat detail");
      }
    } catch (e) { setError(e.message || "Terjadi kesalahan"); }
    finally { setIsLoading(false); }
  };

  useEffect(() => { loadDetail(); }, [id]); // eslint-disable-line
  useAutoRefresh(loadDetail, ['laporan_updated', 'laporan_deleted']);

  const handleUploadFiles = async () => {
    if (!newFiles.length || uploading) return;
    setUploading(true); setUploadError("");
    try {
      const fd = new FormData();
      newFiles.forEach((f) => fd.append("files", f));
      const resp = await api.post(`/api/laporan-sd/${id}/files`, fd, {
        headers: { "Content-Type": "multipart/form-data" }, validateStatus: () => true,
      });
      if (resp.status >= 200 && resp.status < 300) { await loadDetail(); setNewFiles([]); }
      else setUploadError(resp.data?.message || "Gagal upload");
    } catch (e) { setUploadError(e.message); }
    finally { setUploading(false); }
  };

  const formatDate = (v) => v ? new Date(v).toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" }) : "-";

  const lokasiLabel = (() => {
    const parts = [];
    if (data?.nama_nagari)    parts.push(data.nama_nagari);
    if (data?.nama_kecamatan) parts.push(`Kec. ${data.nama_kecamatan}`);
    if (data?.nama_kabkota)   parts.push(data.nama_kabkota);
    return parts.length ? parts.join(", ") : (data?.alamat_lengkap || "-");
  })();

  return (
    <DashboardLayout
      logoSrc="/logo-sumbar.png"
      logoAlt="Logo Sumatera Barat"
      organization="Badan Kesbangpol"
      subOrganization="Provinsi Sumatera Barat"
      navItems={navItems}
      userName={user?.nama || user?.name || "Pengguna"}
      userRegion={user?.kabupaten?.nama_kabkota || user?.nama_kabkota || ""}
      headerTitle="Detail Laporan"
    >
      <style jsx global>{`
        .detail-btn { display: inline-flex; align-items: center; gap: 6px; padding: 8px 16px; border-radius: 9px; font-size: 13px; font-weight: 600; cursor: pointer; border: none; transition: all .15s; }
        .detail-btn-outline { background: #fff; color: #374151; border: 1.5px solid #e5e7eb; }
        .detail-btn-outline:hover { border-color: #233897; color: #233897; background: #eef2ff; }
        .detail-btn-primary { background: #233897; color: #fff; }
        .detail-btn-primary:hover { background: #1a2b73; }
        .detail-input { font-size: 13px; border-radius: 8px; border: 1.5px solid #e5e7eb; padding: 8px 12px; width: 100%; }
        .file-chip { display: inline-flex; align-items: center; gap: 6px; padding: 5px 12px; background: #f8fafc; border: 1px solid #e5e7eb; border-radius: 8px; font-size: 12px; color: #374151; text-decoration: none; transition: all .15s; }
        .file-chip:hover { border-color: #233897; color: #233897; background: #eef2ff; }
        input[type="file"] { color: #111827; }
        input[type="file"]::file-selector-button { color: #374151; }
      `}</style>

      <div style={{ maxWidth: 900, margin: "0 auto" }}>
        {isLoading ? (
          <div style={{ background: "#fff", borderRadius: 12, padding: 40, textAlign: "center" }}>
            <div className="spinner-border text-primary" style={{ width: 32, height: 32 }} />
            <div style={{ marginTop: 12, fontSize: 13, color: "#6b7280" }}>Memuat data...</div>
          </div>
        ) : error ? (
          <div style={{ background: "#fee2e2", border: "1px solid #fca5a5", borderRadius: 12, padding: 20, fontSize: 13, color: "#b91c1c" }}>{error}</div>
        ) : !data ? (
          <div style={{ background: "#fef3c7", border: "1px solid #fcd34d", borderRadius: 12, padding: 20, fontSize: 13, color: "#92400e" }}>Data tidak ditemukan.</div>
        ) : (
          <>
            {/* Top action bar */}
            <div style={{ marginBottom: 20 }}>
              <button type="button" className="detail-btn detail-btn-outline" onClick={() => router.push("/situasi-daerah")}>
                <ArrowLeft size={14} /> Kembali
              </button>
            </div>

            {/* Hero card */}
            <div style={{
              background: "linear-gradient(135deg, #233897 0%, #1a2b73 100%)",
              borderRadius: 14, padding: "18px 22px", marginBottom: 14, color: "#fff",
              boxShadow: "0 6px 24px rgba(35,56,151,.22)",
            }}>
              <h1 style={{ fontSize: 20, fontWeight: 700, margin: "0 0 10px", lineHeight: 1.3 }}>{data.judul_laporan || "-"}</h1>
              <div style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap", opacity: .85, fontSize: 13 }}>
                <span style={{ display: "flex", alignItems: "center", gap: 5 }}>
                  <Calendar size={13} /> {formatDate(data.tanggal)}
                </span>
                <span style={{ display: "flex", alignItems: "center", gap: 5 }}>
                  <MapPin size={13} /> {lokasiLabel}
                </span>

              </div>
            </div>

            {/* Detail Laporan */}
            <Section title="Detail Laporan" icon={FileText}>
              <InfoRow label="Kerawanan">
                {data.kerawanan ? (
                  <span style={{
                    display: "inline-flex", alignItems: "center", padding: "3px 10px", borderRadius: 99, fontSize: 12, fontWeight: 600, border: "1px solid",
                    ...(data.kerawanan === "tinggi"  ? { background: "#fee2e2", color: "#b91c1c", borderColor: "#fca5a5" } :
                        data.kerawanan === "sedang"  ? { background: "#fef3c7", color: "#92400e", borderColor: "#fcd34d" } :
                                                       { background: "#dcfce7", color: "#166534", borderColor: "#86efac" }),
                  }}>
                    {data.kerawanan.charAt(0).toUpperCase() + data.kerawanan.slice(1)}
                  </span>
                ) : "-"}
              </InfoRow>
              <InfoRow label="Klasifikasi">
                <span style={{ display: "inline-flex", alignItems: "center", padding: "3px 10px", borderRadius: 99, background: "#eff6ff", color: "#1d4ed8", border: "1px solid #bfdbfe", fontSize: 12, fontWeight: 600 }}>
                  {data.nama_klasifikasi || "-"}
                </span>
              </InfoRow>
              <InfoRow label="Deskripsi Laporan">
                <span style={{ whiteSpace: "pre-wrap" }}>{data.deskripsi_laporan || "-"}</span>
              </InfoRow>
              <InfoRow label="Catatan Tambahan">
                <span style={{ whiteSpace: "pre-wrap" }}>{data.catatan || "-"}</span>
              </InfoRow>
              <InfoRow label="Pengirim">{data.nama_pembuat || data.created_by_nik || "-"}</InfoRow>
            </Section>

            {/* Lokasi */}
            <Section title="Lokasi Kejadian" icon={MapPin}>
              <InfoRow label="Kabupaten/Kota">{data.nama_kabkota || "-"}</InfoRow>
              <InfoRow label="Kecamatan">{data.nama_kecamatan || "-"}</InfoRow>
              <InfoRow label="Nagari/Desa">{data.nama_nagari || "-"}</InfoRow>
              {data.alamat_lengkap && <InfoRow label="Alamat Lengkap">{data.alamat_lengkap}</InfoRow>}
              {data.latitude && data.longitude && (
                <InfoRow label="Koordinat">
                  <a href={`https://maps.google.com/?q=${data.latitude},${data.longitude}`} target="_blank" rel="noreferrer" style={{ fontSize: 12, color: "#233897" }}>
                    {data.latitude}, {data.longitude} ↗
                  </a>
                </InfoRow>
              )}
            </Section>

            {/* Lampiran */}
            <Section title={`Lampiran (${files.length})`} icon={Paperclip} defaultOpen={files.length > 0}>
              {files.length === 0 ? (
                <div style={{ padding: "16px 0", fontSize: 13, color: "#6b7280" }}>Tidak ada lampiran.</div>
              ) : (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8, paddingTop: 8 }}>
                  {files.map((f) => (
                    <a key={f.file_id} href={`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001"}/${f.path_file}`} target="_blank" rel="noreferrer" className="file-chip">
                      <Paperclip size={12} /> {f.nama_file || "Dokumen"}
                    </a>
                  ))}
                </div>
              )}
              <div style={{ marginTop: 16, paddingTop: 16, borderTop: "1px solid #f3f4f6" }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: "#6b7280", marginBottom: 8 }}>TAMBAH LAMPIRAN</div>
                <div style={{ display: "flex", gap: 8, alignItems: "flex-start", flexWrap: "wrap" }}>
                  <input type="file" multiple accept=".jpg,.jpeg,.png,.pdf" className="detail-input" style={{ maxWidth: 320, flex: 1 }}
                    onChange={(e) => { setNewFiles(Array.from(e.target.files || [])); setUploadError(""); }} />
                  <button type="button" className="detail-btn detail-btn-primary" onClick={handleUploadFiles} disabled={uploading || !newFiles.length}>
                    <Upload size={13} /> {uploading ? "Mengunggah..." : "Upload"}
                  </button>
                </div>
                {uploadError && <div style={{ fontSize: 12, color: "#b91c1c", marginTop: 6 }}>{uploadError}</div>}
              </div>
            </Section>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}