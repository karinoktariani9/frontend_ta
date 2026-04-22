"use client";
import ConfirmModal from '../../(dashboard)/components/ConfirmModal';
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState, useMemo } from "react";
import { useAutoRefresh } from "@/lib/useSocket";
import DashboardLayout from "@/app/(dashboard)/components/DashboardLayout";
import {
  Home, FileText, UserRound, KeyRound, LogOut, ArrowLeft, Printer,
  Pencil, Trash2, CheckCircle, XCircle, Clock, MapPin, Calendar,
  User, AlertTriangle, ChevronDown, ChevronUp, Paperclip, Upload,
  ShieldCheck, ShieldX, Info, FileCheck2,
} from "lucide-react";
import api from "@/lib/axios";

const KERAWANAN_CFG = {
  tinggi: { bg: "#fee2e2", color: "#b91c1c", border: "#fca5a5" },
  sedang: { bg: "#fef3c7", color: "#92400e", border: "#fcd34d" },
  rendah: { bg: "#dcfce7", color: "#166534", border: "#86efac" },
};

const STATUS_CFG = {
  diterima:         { bg: "#dcfce7", color: "#166534", border: "#86efac", label: "Diterima", Icon: CheckCircle },
  ditolak:          { bg: "#fee2e2", color: "#b91c1c", border: "#fca5a5", label: "Ditolak",  Icon: XCircle },
  belum_divalidasi: { bg: "#fef3c7", color: "#92400e", border: "#fcd34d", label: "Belum Divalidasi", Icon: Clock },
};

const APV_CFG = {
  disetujui: { bg: "#dbeafe", color: "#1e40af", border: "#93c5fd", label: "Disetujui Kepala", Icon: ShieldCheck },
  ditolak:   { bg: "#fee2e2", color: "#b91c1c", border: "#fca5a5", label: "Ditolak Kepala",   Icon: ShieldX },
  menunggu:  { bg: "#f3f4f6", color: "#6b7280", border: "#d1d5db", label: "Menunggu Kepala",  Icon: Clock },
};

const Badge = ({ cfg, children }) => (
  <span style={{
    display: "inline-flex", alignItems: "center", gap: 5,
    padding: "4px 11px", borderRadius: 99, fontSize: 12, fontWeight: 600,
    background: cfg.bg, color: cfg.color, border: `1px solid ${cfg.border}`,
    whiteSpace: "nowrap",
  }}>
    {children}
  </span>
);

const InfoRow = ({ label, value, children }) => (
  <div style={{ display: "flex", gap: 12, padding: "10px 0", borderBottom: "1px solid #f3f4f6", alignItems: "flex-start" }}>
    <div style={{ flex: "0 0 160px", fontSize: 12, fontWeight: 600, color: "#6b7280", paddingTop: 2 }}>{label}</div>
    <div style={{ flex: 1, fontSize: 13, color: "#111827", lineHeight: 1.6 }}>{children ?? value ?? "-"}</div>
  </div>
);

const Section = ({ title, icon: Icon, children, defaultOpen = true }) => {
  const [confirmModal, setConfirmModal] = useState({ open: false, title: "", message: "", onConfirm: null, confirmText: "Ya, Lanjutkan", confirmColor: "#dc2626" });
  const [open, setOpen] = useState(defaultOpen);

  const showConfirm = ({ title, message, onConfirm, confirmText = "Ya, Lanjutkan", confirmColor = "#dc2626" }) => {
    setConfirmModal({ open: true, title, message, onConfirm: () => { setConfirmModal(m => ({...m, open: false})); onConfirm(); }, confirmColor, confirmText });
  };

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

export default function DetailPotensiKonflikPage() {
  const { id }  = useParams();
  const router  = useRouter();
  const [user, setUser]           = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError]         = useState("");
  const [data, setData]           = useState(null);
  const [mode, setMode]           = useState("view");
  const [form, setForm]           = useState(null);
      const [isDeleting, setIsDeleting] = useState(false);
      const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [approvalModal, setApprovalModal] = useState({ open: false, catatan: "" });
  const [approving, setApproving]   = useState(false);

  // -- Lokasi edit state --
  const [kecamatanList, setKecamatanList] = useState([]);
  const [nagariList, setNagariList]       = useState([]);
  const [jenisPotensiList, setJenisPotensiList] = useState([]);
  const [lockedKabupaten, setLockedKabupaten] = useState({ id: "", name: "" });

  // Upload file pendukung
  const [newFilesPk, setNewFilesPk]       = useState([]);
  const [uploadingPk, setUploadingPk]     = useState(false);
  const [uploadErrorPk, setUploadErrorPk] = useState("");

  // Upload file tindak lanjut
  const [uploadTLFiles, setUploadTLFiles]           = useState([]);
  const [uploadJenisDokumen, setUploadJenisDokumen] = useState("hasil_tindaklanjut");
  const [uploadLevelSesudah, setUploadLevelSesudah] = useState("");
  const [uploadingTL, setUploadingTL]               = useState(false);
  const [uploadError, setUploadError]               = useState("");

  const isKepala = user?.jabatan === "kepala";

  const navItems = useMemo(() => ([
    { label: "Dashboard",       icon: Home,      href: "/dashboard" },
    { label: "Potensi Konflik", icon: FileText,  active: true, href: "/potensi-konflik" },
    { label: "Akun",            icon: UserRound, href: "/akun" },
    { label: "Ganti Password",  icon: KeyRound,  href: "/ganti-password" },
    { label: "Keluar",          icon: LogOut,    onClick: () => { document.dispatchEvent(new CustomEvent("sitimdu:logout")); } },
  ]), []);

  useEffect(() => {
    api.get("/api/auth/me", { validateStatus: () => true }).then((res) => {
      if (res.status === 200) {
        const u = res.data?.data || null;
        setUser(u);
        setLockedKabupaten({
          id:   u?.kabupaten?.kode_kab     || u?.kode_kab     || "",
          name: u?.kabupaten?.nama_kabkota || u?.nama_kabkota || u?.region || "",
        });
      }
    });
  }, []);

  // Fetch kecamatan saat kabupaten tersedia
  useEffect(() => {
    if (!lockedKabupaten.id) return;
    api.get(`/api/wilayah/kecamatan?kode_kab=${lockedKabupaten.id}`, { validateStatus: () => true })
      .then(res => {
        if (res.status === 200) setKecamatanList(Array.isArray(res.data?.data) ? res.data.data : []);
      });
  }, [lockedKabupaten.id]);

  // Fetch nagari saat kecamatan berubah di form edit
  useEffect(() => {
    const kodeKec = form?.kode_kec;
    if (!kodeKec) { setNagariList([]); return; }
    api.get(`/api/wilayah/nagari?kode_kec=${kodeKec}`, { validateStatus: () => true })
      .then(res => {
        if (res.status === 200) setNagariList(Array.isArray(res.data?.data) ? res.data.data : []);
      });
  }, [form?.kode_kec]);

  const [editInstruksi, setEditInstruksi] = useState(null); // { instruksi_id, tindak_lanjut, deskripsi_tindakan }
  const instruksiList = useMemo(() => Array.isArray(data?.instruksi_tindaklanjut) ? data.instruksi_tindaklanjut : [], [data]);
  const handleUpdateInstruksi = async () => {
    if (!editInstruksi) return;
    try {
      const resp = await api.put(`/api/laporan-pk/${id}/instruksi/${editInstruksi.instruksi_id}`, { tindak_lanjut: editInstruksi.tindak_lanjut, deskripsi_tindakan: editInstruksi.deskripsi_tindakan }, { validateStatus: () => true });
      if (resp.status >= 200 && resp.status < 300) { setEditInstruksi(null); await loadDetail(); }
      else setError(resp.data?.message || 'Gagal update instruksi');
    } catch { setError('Gagal update instruksi'); }
  };


  const instruksiTerbaru = useMemo(() => {
    if (!instruksiList.length) return null;
    return [...instruksiList].sort((a, b) => new Date(b.created_at) - new Date(a.created_at))[0];
  }, [instruksiList]);

  const files = useMemo(() => Array.isArray(data?.files) ? data.files : [], [data]);

      const canEdit = (data?.status_validasi === "belum_divalidasi") && !isKepala && (data?.detail?.approval_status !== "disetujui") && (data?.detail?.approval_status !== "ditolak");
      const isClosed = !!(data?.detail?.selesai_at);
  const showApprovalButtons = isKepala && (!data?.detail?.approval_status || data?.detail?.approval_status === "menunggu");

  const loadDetail = async () => {
    if (!id) return;
    setIsLoading(true);
    setError("");
    try {
      const resp = await api.get(`/api/laporan-pk/${id}`, { validateStatus: () => true });
      if (resp.status >= 200 && resp.status < 300) {
        const row = resp.data?.data || null;
        setData(row);
        if (row) setForm({
          judul_laporan:       row.judul_laporan       || "",
          tanggal:             row.tanggal ? row.tanggal.slice(0, 10) : "",
          kerawanan:           row.kerawanan            || "",
              // DEBUG · hapus setelah fix
              // console.log('jenis_potensi_id dari API:', row.detail?.jenis_potensi_id)
              // console.log('jenisPotensiList:', jenisPotensiList)
              jenis_potensi_id:     row.detail?.jenis_potensi_id ? String(row.detail.jenis_potensi_id).trim() : "",
          kronologis:          row.detail?.kronologis           || "",
          pihak_berkonflik:    row.detail?.pihak_berkonflik     || "",
          upaya_penyelesaian:  row.detail?.upaya_penyelesaian   || "",
          pelapor:             row.detail?.pelapor              || "",
          rekomendasi_pelapor: row.detail?.rekomendasi_pelapor  || "",
          // ? Tambah field lokasi
          kode_kec:            row.kode_kec  ? String(row.kode_kec).trim()  : "",
          kode_nag:            row.kode_nag  ? String(row.kode_nag).trim()  : "",
          alamat_lengkap:      row.alamat_lengkap || "",
          latitude:            row.latitude  != null ? String(row.latitude)  : "",
          longitude:           row.longitude != null ? String(row.longitude) : "",
        });
          // Fetch jenis potensi list untuk dropdown edit
          api.get('/api/categories?jenis=potensi_konflik', { validateStatus: () => true }).then(r => {
            if (r.status === 200) setJenisPotensiList(Array.isArray(r.data?.data) ? r.data.data : []);
          });
      } else {
        setError(resp.data?.message || "Gagal memuat detail");
      }
    } catch (e) { setError(e.message || "Terjadi kesalahan"); }
    finally { setIsLoading(false); }
  };

  useEffect(() => { loadDetail(); }, [id]); // eslint-disable-line
  // -- REALTIME --
      useAutoRefresh(loadDetail, ['laporan_updated', 'laporan_deleted', 'instruksi_baru']);
  
      const handleDelete = () => setShowDeleteModal(true);
      const doDelete = async () => {
        setShowDeleteModal(false); setIsDeleting(true);
        try {
          const resp = await api.delete(`/api/laporan-pk/${id}`, { validateStatus: () => true });
          if (resp.status >= 200 && resp.status < 300) router.push("/potensi-konflik");
          else setError(resp.data?.message || "Gagal menghapus");
        } catch (e) { setError(e.message); }
        finally { setIsDeleting(false); }
      };







  const handleSave = async () => {
    if (!canEdit) return;
        // Validasi field wajib
        if (!form.judul_laporan?.trim())    { alert('Judul laporan wajib diisi'); return; }
        if (!form.tanggal)                  { alert('Tanggal kejadian wajib diisi'); return; }
        if (!form.kronologis?.trim())       { alert('Kronologis wajib diisi'); return; }
        if (!form.pihak_berkonflik?.trim()) { alert('Pihak berkonflik wajib diisi'); return; }
        if (!form.kerawanan)                    { alert('Kerawanan wajib dipilih'); return; }
    setIsLoading(true);
    try {
      // ? Sertakan field lokasi saat save
      const payload = {
        ...form,
        kode_nag:   form.kode_nag   || undefined,
        kode_kec:   form.kode_kec   || undefined,
        kode_kab:   lockedKabupaten.id || undefined,
        latitude:   form.latitude  !== "" ? Number(form.latitude)  : undefined,
        longitude:  form.longitude !== "" ? Number(form.longitude) : undefined,
        alamat_lengkap: form.alamat_lengkap || undefined,
            ...(form.jenis_potensi_id ? { jenis_potensi_id: form.jenis_potensi_id } : {}),
      };
      const resp = await api.put(`/api/laporan-pk/${id}`, payload, { validateStatus: () => true });
      if (resp.status >= 200 && resp.status < 300) { await loadDetail(); setMode("view"); }
      else setError(resp.data?.message || "Gagal menyimpan");
    } catch (e) { setError(e.message); }
    finally { setIsLoading(false); }
  };

  // ? Handle perubahan kecamatan · reset nagari
  const handleKecamatanChange = (e) => {
    const kodeKec = e.target.value;
    setForm(p => ({ ...p, kode_kec: kodeKec, kode_nag: "", latitude: "", longitude: "" }));
    setNagariList([]);
  };

  // ? Handle perubahan nagari · auto-fill koordinat
  const handleNagariChange = (e) => {
    const kodeNag = e.target.value;
    setForm(p => ({ ...p, kode_nag: kodeNag }));
    if (kodeNag) {
      const selected = nagariList.find(n => String(n.kode_nag).trim() === kodeNag);
      if (selected?.latitude != null && selected?.longitude != null) {
        setForm(p => ({ ...p, kode_nag: kodeNag, latitude: String(selected.latitude), longitude: String(selected.longitude) }));
      }
    }
  };

  const handleApproval = (status) => {
    if (status === "ditolak") {
      setApprovalModal({ open: true, catatan: "" });
    } else {
      doApproval("disetujui", "");
    }
  };

  const doApproval = async (status, catatan) => {
    if (status === "ditolak" && !catatan.trim()) {
      alert("Alasan penolakan wajib diisi");
      return;
    }
    setApproving(true);
    setError("");
    try {
      const resp = await api.patch(
        `/api/laporan-pk/${id}/approval-head`,
        { approval_status: status, catatan: catatan || "" },
        { validateStatus: () => true }
      );
      if (resp.status >= 200 && resp.status < 300) { setApprovalModal({ open: false, catatan: "" }); await loadDetail(); }
      else setError(resp.data?.message || "Gagal approval");
    } catch (e) { setError(e.message); }
    finally { setApproving(false); }
  };

  const handleUploadFilesPk = async () => {
    if (!newFilesPk.length || uploadingPk) return;
    setUploadingPk(true); setUploadErrorPk("");
    try {
      const fd = new FormData();
      newFilesPk.forEach((f) => fd.append("files", f));
      const resp = await api.post(`/api/laporan-pk/${id}/files`, fd, {
        headers: { "Content-Type": "multipart/form-data" }, validateStatus: () => true,
      });
      if (resp.status >= 200 && resp.status < 300) { await loadDetail(); setNewFilesPk([]); }
      else setUploadErrorPk(resp.data?.message || "Gagal upload");
    } catch (e) { setUploadErrorPk(e.message); }
    finally { setUploadingPk(false); }
  };

  const handleUploadTindakLanjut = async () => {
    if (!instruksiTerbaru || uploadingTL) return;
    if (!uploadTLFiles.length) { setUploadError("Pilih minimal satu dokumen."); return; }
    if (!uploadLevelSesudah) { setUploadError("Kerawanan sesudah wajib dipilih."); return; }
    if (!uploadJenisDokumen) { setUploadError("Jenis dokumen wajib dipilih."); return; }
    const fd = new FormData();
    fd.append("jenis_dokumen", uploadJenisDokumen);
    if (uploadLevelSesudah) fd.append("level_sesudah", uploadLevelSesudah);
    if (data?.kerawanan) fd.append("level_sebelum", data.kerawanan);
    uploadTLFiles.forEach(f => fd.append("files", f));
    setUploadingTL(true); setUploadError("");
    try {
      const resp = await api.post(
        `/api/laporan-pk/${id}/instruksi/${instruksiTerbaru.instruksi_id}/files`,
        fd,
        { headers: { "Content-Type": "multipart/form-data" }, validateStatus: () => true }
      );
      if (resp.status >= 200 && resp.status < 300) {
        await loadDetail();
        setUploadTLFiles([]);
        setUploadLevelSesudah("");
        setUploadJenisDokumen("hasil_tindaklanjut");
      } else {
        setUploadError(resp.data?.message || "Gagal upload");
      }
    } catch (err) { setUploadError(err.message); }
    finally { setUploadingTL(false); }
  };

  const formatDate     = (v) => v ? new Date(v).toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" }) : "-";
  const formatDateTime = (v) => v ? new Date(v).toLocaleString("id-ID", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "-";

  const ker    = (data?.kerawanan || "").toLowerCase();
  const kerCfg = KERAWANAN_CFG[ker] || { bg: "#f3f4f6", color: "#6b7280", border: "#d1d5db" };
  const sv     = data?.status_validasi || "belum_divalidasi";
  const svCfg  = STATUS_CFG[sv] || STATUS_CFG.belum_divalidasi;
  const apv    = data?.detail?.approval_status;
  const apvCfg = apv ? (APV_CFG[apv] || APV_CFG.menunggu) : null;

  const lokasiLabel = (() => {
    const parts = [];
    if (data?.nama_nagari)    parts.push(data.nama_nagari);
    if (data?.nama_kecamatan) parts.push(`Kec. ${data.nama_kecamatan}`);
    if (data?.nama_kabkota)   parts.push(data.nama_kabkota);
    return parts.length ? parts.join(", ") : (data?.alamat_lengkap || "-");
  })();

  const selStyle = {
    width: "100%", padding: "8px 12px", fontSize: 13,
    border: "1.5px solid #e5e7eb", borderRadius: 8, outline: "none",
    color: "#1e293b", background: "#fff", appearance: "auto",
  };
  const inpStyle = {
    width: "100%", padding: "8px 12px", fontSize: 13,
    border: "1.5px solid #e5e7eb", borderRadius: 8, outline: "none",
    color: "#1e293b", background: "#fff",
  };
  const inpROStyle = { ...inpStyle, background: "#f8fafc", color: "#64748b", cursor: "not-allowed" };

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
        .detail-input { font-size: 13px; border-radius: 8px; border: 1.5px solid #e5e7eb; padding: 8px 12px; width: 100%; transition: border .15s; }
        .detail-input:focus { outline: none; border-color: #233897; box-shadow: 0 0 0 3px rgba(35,56,151,.1); }
        textarea.detail-input { min-height: 90px; resize: vertical; }
        .detail-btn { display: inline-flex; align-items: center; gap: 6px; padding: 8px 16px; border-radius: 9px; font-size: 13px; font-weight: 600; cursor: pointer; border: none; transition: all .15s; }
        .detail-btn-primary { background: #233897; color: #fff; }
        .detail-btn-primary:hover { background: #1a2b73; }
        .detail-btn-outline { background: #fff; color: #374151; border: 1.5px solid #e5e7eb; }
        .detail-btn-outline:hover { border-color: #233897; color: #233897; background: #eef2ff; }
        .detail-btn-danger { background: #fff; color: #b91c1c; border: 1.5px solid #fca5a5; }
        .detail-btn-danger:hover { background: #fee2e2; }
        .detail-btn-success { background: #166534; color: #fff; }
        .detail-btn-success:hover { background: #14532d; }
        .detail-btn-reject { background: #fff; color: #b91c1c; border: 1.5px solid #fca5a5; }
        .detail-btn-reject:hover { background: #fee2e2; }
        .file-chip { display: inline-flex; align-items: center; gap: 6px; padding: 5px 12px; background: #f8fafc; border: 1px solid #e5e7eb; border-radius: 8px; font-size: 12px; color: #374151; text-decoration: none; transition: all .15s; }
        .file-chip:hover { border-color: #233897; color: #233897; background: #eef2ff; }
        .instruksi-card { background: #f8fafc; border: 1px solid #e5e7eb; border-radius: 10px; padding: 16px; margin-bottom: 12px; }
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
            {/* -- Top action bar -- */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10, marginBottom: 20 }}>
              <button type="button" className="detail-btn detail-btn-outline" onClick={() => router.push("/potensi-konflik")}>
                <ArrowLeft size={14} /> Kembali
              </button>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {mode === "view" && canEdit && (
                  <button type="button" className="detail-btn detail-btn-outline" onClick={() => setMode("edit")}>
                    <Pencil size={14} /> Edit
                  </button>
                )}
                {mode === "edit" && (<>
                  <button type="button" className="detail-btn detail-btn-primary" onClick={handleSave}>
                    <FileCheck2 size={14} /> Simpan
                  </button>
                  <button type="button" className="detail-btn detail-btn-outline" onClick={() => setMode("view")}>Batal</button>
                </>)}
                <button type="button" className="detail-btn detail-btn-outline" onClick={() => router.push(`/potensi-konflik/${id}/print`)}>
                  <Printer size={14} /> Cetak
                </button>
                    {(canEdit || data?.status_validasi === "ditolak" || data?.detail?.approval_status === "ditolak") && mode === "view" && !isKepala && (
                  <button type="button" className="detail-btn detail-btn-danger" onClick={handleDelete} disabled={isDeleting}>
                    <Trash2 size={14} /> {isDeleting ? "Menghapus..." : "Hapus"}
                  </button>
                )}
              </div>
            </div>

            {/* -- Hero card -- */}
            <div style={{
              background: "linear-gradient(135deg, #233897 0%, #1a2b73 100%)",
              borderRadius: 14, padding: "18px 22px", marginBottom: 14, color: "#fff",
              boxShadow: "0 6px 24px rgba(35,56,151,.22)",
            }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16, flexWrap: "wrap" }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  {mode === "edit" ? (
                    <input className="detail-input" value={form?.judul_laporan || ""}
                      onChange={(e) => setForm((p) => ({ ...p, judul_laporan: e.target.value }))}
                      style={{ fontSize: 18, fontWeight: 700, background: "rgba(255,255,255,.15)", color: "#fff", border: "1.5px solid rgba(255,255,255,.3)" }}
                      placeholder="Judul laporan" />
                  ) : (
                    <h1 style={{ fontSize: 20, fontWeight: 700, margin: "0 0 6px", lineHeight: 1.3 }}>{data.judul_laporan || "-"}</h1>
                  )}
                  <div style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap", marginTop: 10, opacity: .85, fontSize: 13 }}>
                    <span style={{ display: "flex", alignItems: "center", gap: 5 }}>
                      <Calendar size={13} />
                      {mode === "edit" ? (
                        <input type="date" className="detail-input" value={form?.tanggal || ""}
                          onChange={(e) => setForm((p) => ({ ...p, tanggal: e.target.value }))}
                          style={{ width: 160, background: "rgba(255,255,255,.15)", color: "#fff", border: "1.5px solid rgba(255,255,255,.3)", padding: "4px 8px" }} />
                      ) : formatDate(data.tanggal)}
                    </span>
                    <span style={{ display: "flex", alignItems: "center", gap: 5 }}><MapPin size={13} />{lokasiLabel}</span>
                    {data.nama_operator && (
                      <span style={{ display: "flex", alignItems: "center", gap: 5 }}><User size={13} />{data.nama_operator}</span>
                    )}
                  </div>
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "flex-start", justifyContent: "flex-end" }}>
                  <Badge cfg={kerCfg}><AlertTriangle size={11} /> {data.kerawanan || "-"}</Badge>
                  <Badge cfg={svCfg}><svCfg.Icon size={11} /> {svCfg.label}</Badge>
                  {apvCfg && <Badge cfg={apvCfg}><apvCfg.Icon size={11} /> {apvCfg.label}</Badge>}
                  {!apv && <Badge cfg={APV_CFG.menunggu}><Clock size={11} /> Menunggu Kepala</Badge>}
                </div>
              </div>

              {showApprovalButtons && (
                <div style={{ marginTop: 16, paddingTop: 16, borderTop: "1px solid rgba(255,255,255,.2)", display: "flex", gap: 10 }}>
                  <button type="button" className="detail-btn detail-btn-success" disabled={approving} onClick={() => handleApproval("disetujui")}>
                    <ShieldCheck size={14} /> {approving ? "Memproses..." : "Setujui Laporan"}
                  </button>
                  <button type="button" className="detail-btn detail-btn-reject" disabled={approving} onClick={() => handleApproval("ditolak")}>
                    <ShieldX size={14} /> Tolak
                  </button>
                </div>
              )}

              {data.feedback_admin && (
                <div style={{ marginTop: 14, padding: "10px 14px", background: "rgba(255,255,255,.12)", borderRadius: 8, fontSize: 13 }}>
                  <div style={{ fontWeight: 600, marginBottom: 4, opacity: .75, fontSize: 11, textTransform: "uppercase", letterSpacing: ".06em" }}>Catatan Admin</div>
                  {data.feedback_admin}
                </div>
              )}
            </div>

            {/* -- Detail Laporan -- */}
                {isClosed && (
                  <div style={{ background: "#fef2f2", border: "1px solid #fca5a5", borderRadius: 10, padding: "12px 16px", marginBottom: 16, display: "flex", alignItems: "center", gap: 10 }}>
                    <XCircle size={16} color="#dc2626" />
                    <div><div style={{ fontWeight: 700, color: "#b91c1c", fontSize: 13 }}>Laporan Telah Ditutup</div><div style={{ fontSize: 12, color: "#6b7280" }}>Laporan ini telah diselesaikan oleh Admin Provinsi dan tidak dapat diubah lagi.</div></div>
                  </div>
                )}
            <Section title="Detail Laporan" icon={FileText}>
                  <InfoRow label="Jenis Potensi">
                    {mode === "edit" ? (
                      <select className="detail-input" style={{ maxWidth: 260 }} value={form?.jenis_potensi_id || ""} onChange={(e) => setForm((p) => ({ ...p, jenis_potensi_id: e.target.value }))}>
                        <option value="">Pilih jenis potensi</option>
                            {jenisPotensiList.map(j => <option key={j.category_id} value={j.category_id}>{j.nama_kategori}</option>)}
                      </select>
                    ) : (
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "3px 10px", borderRadius: 99, background: "#eff6ff", color: "#1d4ed8", border: "1px solid #bfdbfe", fontSize: 12, fontWeight: 600 }}>
                        {data.detail?.nama_potensi || "-"}
                      </span>
                    )}
              </InfoRow>
              <InfoRow label="Kerawanan">
                {mode === "edit" ? (
                  <select className="detail-input" style={{ maxWidth: 200 }} value={form?.kerawanan || ""} onChange={(e) => setForm((p) => ({ ...p, kerawanan: e.target.value }))}>
                    <option value="">Pilih kerawanan</option>
                    <option value="rendah">Rendah</option>
                    <option value="sedang">Sedang</option>
                    <option value="tinggi">Tinggi</option>
                  </select>
                ) : <Badge cfg={kerCfg}>{data.kerawanan || "-"}</Badge>}
              </InfoRow>
              <InfoRow label="Pihak Berkonflik">
                {mode === "edit" ? (
                  <input className="detail-input" value={form?.pihak_berkonflik || ""} onChange={(e) => setForm((p) => ({ ...p, pihak_berkonflik: e.target.value }))} />
                ) : (data.detail?.pihak_berkonflik || "-")}
              </InfoRow>
              <InfoRow label="Kronologis">
                {mode === "edit" ? (
                  <textarea className="detail-input" value={form?.kronologis || ""} onChange={(e) => setForm((p) => ({ ...p, kronologis: e.target.value }))} />
                ) : <span style={{ whiteSpace: "pre-wrap" }}>{data.detail?.kronologis || "-"}</span>}
              </InfoRow>
              <InfoRow label="Upaya Penyelesaian">
                {mode === "edit" ? (
                  <textarea className="detail-input" value={form?.upaya_penyelesaian || ""} onChange={(e) => setForm((p) => ({ ...p, upaya_penyelesaian: e.target.value }))} />
                ) : <span style={{ whiteSpace: "pre-wrap" }}>{data.detail?.upaya_penyelesaian || "-"}</span>}
              </InfoRow>
              <InfoRow label="Rekomendasi Pelapor">
                {mode === "edit" ? (
                  <textarea className="detail-input" value={form?.rekomendasi_pelapor || ""} onChange={(e) => setForm((p) => ({ ...p, rekomendasi_pelapor: e.target.value }))} />
                ) : <span style={{ whiteSpace: "pre-wrap" }}>{data.detail?.rekomendasi_pelapor || "-"}</span>}
              </InfoRow>
              <InfoRow label="Pengirim">{data.detail?.pelapor || data.created_by_nik || "-"}</InfoRow>
            </Section>

            {/* -- Lokasi -- */}
            <Section title="Lokasi Kejadian" icon={MapPin}>
              {mode === "edit" ? (
                // ? Form edit lokasi
                <div style={{ display: "flex", flexDirection: "column", gap: 12, paddingTop: 8 }}>
                  <div>
                    <label style={{ fontSize: 11.5, fontWeight: 600, color: "#6b7280", display: "block", marginBottom: 5 }}>Kabupaten/Kota</label>
                    <input style={inpROStyle} value={lockedKabupaten.name || data?.nama_kabkota || "·"} readOnly disabled />
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                    <div>
                      <label style={{ fontSize: 11.5, fontWeight: 600, color: "#6b7280", display: "block", marginBottom: 5 }}>Kecamatan</label>
                      <select style={selStyle} value={form?.kode_kec || ""} onChange={handleKecamatanChange}>
                        <option value="">Pilih Kecamatan</option>
                        {kecamatanList.map(k => (
                          <option key={k.kode_kec} value={k.kode_kec}>{k.nama_kecamatan}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label style={{ fontSize: 11.5, fontWeight: 600, color: "#6b7280", display: "block", marginBottom: 5 }}>Nagari/Desa <span style={{ color: "#ef4444" }}>*</span></label>
                      <select style={selStyle} value={form?.kode_nag || ""} onChange={handleNagariChange}>
                        <option value="">Pilih Nagari</option>
                        {nagariList.map(n => (
                          <option key={n.kode_nag} value={n.kode_nag}>{n.nama_nagari}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label style={{ fontSize: 11.5, fontWeight: 600, color: "#6b7280", display: "block", marginBottom: 5 }}>Alamat Lengkap <span style={{ fontSize: 11, fontWeight: 400 }}>(opsional)</span></label>
                    <input style={inpStyle} value={form?.alamat_lengkap || ""} onChange={e => setForm(p => ({ ...p, alamat_lengkap: e.target.value }))} placeholder="Detail alamat kejadian" />
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                    <div>
                      <label style={{ fontSize: 11.5, fontWeight: 600, color: "#6b7280", display: "block", marginBottom: 5 }}>Latitude</label>
                      <input type="number" step="0.000001" style={inpStyle} value={form?.latitude || ""} onChange={e => setForm(p => ({ ...p, latitude: e.target.value }))} placeholder="Auto dari nagari" />
                    </div>
                    <div>
                      <label style={{ fontSize: 11.5, fontWeight: 600, color: "#6b7280", display: "block", marginBottom: 5 }}>Longitude</label>
                      <input type="number" step="0.000001" style={inpStyle} value={form?.longitude || ""} onChange={e => setForm(p => ({ ...p, longitude: e.target.value }))} placeholder="Auto dari nagari" />
                    </div>
                  </div>
                  {form?.kode_nag && form?.latitude && (
                    <div style={{ fontSize: 11.5, color: "#15803d", background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: 7, padding: "6px 10px" }}>
                      ? Koordinat terisi otomatis dari data nagari
                    </div>
                  )}
                </div>
              ) : (
                // View mode · read-only seperti semula
                <>
                  <InfoRow label="Kabupaten/Kota">{data.nama_kabkota || "-"}</InfoRow>
                  <InfoRow label="Kecamatan">{data.nama_kecamatan || "-"}</InfoRow>
                  <InfoRow label="Nagari/Desa">{data.nama_nagari || "-"}</InfoRow>
                  {data.alamat_lengkap && <InfoRow label="Alamat Lengkap">{data.alamat_lengkap}</InfoRow>}
                  {data.latitude && data.longitude && (
                    <InfoRow label="Koordinat">
                      <a href={`https://maps.google.com/?q=${data.latitude},${data.longitude}`} target="_blank" rel="noreferrer" style={{ fontSize: 12, color: "#233897" }}>
                        {data.latitude}, {data.longitude} ?
                      </a>
                    </InfoRow>
                  )}
                </>
              )}
            </Section>

            {/* -- Lampiran -- */}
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
                  {false && (
                <div style={{ marginTop: 16, paddingTop: 16, borderTop: "1px solid #f3f4f6" }}>
                  <div style={{ fontSize: 12, fontWeight: 600, color: "#6b7280", marginBottom: 8 }}>TAMBAH LAMPIRAN</div>
                  <div style={{ display: "flex", gap: 8, alignItems: "flex-start", flexWrap: "wrap" }}>
                    <input type="file" multiple accept=".jpg,.jpeg,.png,.pdf" className="detail-input" style={{ maxWidth: 320, flex: 1 }}
                      onChange={(e) => { setNewFilesPk(Array.from(e.target.files || [])); setUploadErrorPk(""); }} />
                    <button type="button" className="detail-btn detail-btn-primary" onClick={handleUploadFilesPk} disabled={uploadingPk || !newFilesPk.length || isClosed}>
                      <Upload size={13} /> {uploadingPk ? "Mengunggah..." : "Upload"}
                    </button>
                  </div>
                  {uploadErrorPk && <div style={{ fontSize: 12, color: "#b91c1c", marginTop: 6 }}>{uploadErrorPk}</div>}
                </div>
              )}
            </Section>

            {/* -- Tindak Lanjut -- */}
            <Section title={`Tindak Lanjut (${instruksiList.length})`} icon={FileCheck2} defaultOpen={instruksiList.length > 0}>
              {instruksiList.length === 0 ? (
                <div style={{ padding: "16px 0", display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{ width: 36, height: 36, borderRadius: 8, background: "#f3f4f6", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <Info size={16} color="#9ca3af" />
                  </div>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: "#374151" }}>Belum ada instruksi tindak lanjut</div>
                    <div style={{ fontSize: 12, color: "#6b7280" }}>Admin provinsi belum memberikan instruksi untuk laporan ini.</div>
                  </div>
                </div>
              ) : (
                instruksiList.map((instruksi) => (
                  <div key={instruksi.instruksi_id} className="instruksi-card">
                    <div style={{ marginBottom: 10 }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: "#111827" }}>{instruksi.tindak_lanjut_custom || instruksi.tindak_lanjut || "-"}</div>
                      <div style={{ fontSize: 12, color: "#6b7280", marginTop: 2 }}>oleh {instruksi.nama_admin || "Admin"} · {formatDateTime(instruksi.created_at)}</div>
                          {(user?.role === "admin" || user?.role_type === "admin") && (<button onClick={() => setEditInstruksi({ instruksi_id: instruksi.instruksi_id, tindak_lanjut: instruksi.tindak_lanjut, deskripsi_tindakan: instruksi.deskripsi_tindakan })} style={{ fontSize: 11, padding: '3px 10px', borderRadius: 6, border: '1px solid #d1d5db', background: '#f9fafb', cursor: 'pointer', marginTop: 6 }}>Edit</button>)}
                    </div>
                    {instruksi.deskripsi_tindakan && (
                      <div style={{ fontSize: 13, color: "#374151", marginBottom: 12, lineHeight: 1.6 }}>{instruksi.deskripsi_tindakan}</div>
                    )}
                    {Array.isArray(instruksi.files) && instruksi.files.length > 0 && (
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                        {instruksi.files.map((f) => (
                          <a key={f.file_id} href={`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001"}/${f.path_file}`} target="_blank" rel="noreferrer" className="file-chip">
                            <Paperclip size={11} /> {f.nama_file || "Dokumen"}
                                {f.jenis_dokumen && <span style={{ opacity: .6 }}>· {f.jenis_dokumen === "hasil_tindaklanjut" ? "Hasil Tindak Lanjut" : f.jenis_dokumen === "surat_damai" ? "Surat Damai" : f.jenis_dokumen}</span>}
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              )}
              {instruksiTerbaru && !isClosed && !isKepala && (
                <div style={{ marginTop: 12, paddingTop: 16, borderTop: "1px solid #e5e7eb" }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: "#6b7280", marginBottom: 12, textTransform: "uppercase", letterSpacing: ".06em" }}>
                    Upload Dokumen Tindak Lanjut
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
                    <div>
                      <label style={{ fontSize: 12, fontWeight: 600, color: "#6b7280", display: "block", marginBottom: 5 }}>Jenis Dokumen <span style={{ color: "#ef4444" }}>*</span></label>
                      <select className="detail-input" value={uploadJenisDokumen} onChange={(e) => setUploadJenisDokumen(e.target.value)}>
                        <option value="hasil_tindaklanjut">Hasil Tindak Lanjut</option>
                        <option value="surat_damai">Surat Damai / Berita Acara</option>
                      </select>
                    </div>
                    <div>
                      <label style={{ fontSize: 12, fontWeight: 600, color: "#6b7280", display: "block", marginBottom: 5 }}>Kerawanan Sesudah <span style={{ color: "#ef4444" }}>*</span></label>
                      <select className="detail-input" value={uploadLevelSesudah} onChange={(e) => setUploadLevelSesudah(e.target.value)}>
                        <option value="">Pilih level</option>
                        <option value="rendah">Rendah</option>
                        <option value="sedang">Sedang</option>
                        <option value="tinggi">Tinggi</option>
                      </select>
                    </div>
                  </div>
                  <div style={{ marginBottom: 12 }}>
                    <label style={{ fontSize: 12, fontWeight: 600, color: "#6b7280", display: "block", marginBottom: 5 }}>Pilih Dokumen <span style={{ color: "#ef4444" }}>*</span></label>
                    <input
                      type="file" multiple accept="image/jpeg,image/png,application/pdf"
                      className="detail-input" style={{ padding: "6px 10px", fontSize: 12, cursor: "pointer" }}
                      onChange={(e) => { setUploadTLFiles(Array.from(e.target.files || [])); setUploadError(""); }}
                    />
                    {uploadTLFiles.length > 0 && (
                      <div style={{ fontSize: 11.5, color: "#64748b", marginTop: 4 }}>{uploadTLFiles.length} file dipilih</div>
                    )}
                  </div>
                  {uploadError && <div style={{ fontSize: 12, color: "#b91c1c", marginBottom: 8 }}>{uploadError}</div>}
                  <div style={{ display: "flex", justifyContent: "flex-end" }}>
                    <button type="button" className="detail-btn detail-btn-primary" disabled={uploadingTL || !uploadTLFiles.length || !uploadLevelSesudah} onClick={handleUploadTindakLanjut}>
                      <Upload size={13} /> {uploadingTL ? "Mengunggah..." : "Upload Dokumen"}
                    </button>
                  </div>
                </div>
              )}
            </Section>
          </>
        )}
      </div>
      {editInstruksi && (
        <div style={{ position:'fixed',inset:0,background:'rgba(0,0,0,.4)',zIndex:1000,display:'flex',alignItems:'center',justifyContent:'center' }}>
          <div style={{ background:'#fff',borderRadius:12,padding:24,width:400,maxWidth:'90vw' }}>
            <div style={{ fontWeight:700,fontSize:15,marginBottom:16 }}>Edit Instruksi</div>
            <textarea rows={4} className='detail-input' style={{ width:'100%',marginBottom:12 }} value={editInstruksi.deskripsi_tindakan || ''} onChange={e => setEditInstruksi(p => ({...p, deskripsi_tindakan: e.target.value}))} placeholder='Deskripsi tindakan...' />
            <div style={{ display:'flex',gap:8,justifyContent:'flex-end' }}>
              <button onClick={() => setEditInstruksi(null)} style={{ padding:'7px 16px',borderRadius:8,border:'1px solid #d1d5db',background:'#f9fafb',cursor:'pointer' }}>Batal</button>
              <button onClick={handleUpdateInstruksi} style={{ padding:'7px 16px',borderRadius:8,border:'none',background:'#1d4ed8',color:'#fff',cursor:'pointer' }}>Simpan</button>
            </div>
          </div>
        </div>
      )}

      {editInstruksi && (
        <div style={{ position:'fixed',inset:0,background:'rgba(0,0,0,.4)',zIndex:1000,display:'flex',alignItems:'center',justifyContent:'center' }}>
          <div style={{ background:'#fff',borderRadius:12,padding:24,width:400,maxWidth:'90vw' }}>
            <div style={{ fontWeight:700,fontSize:15,marginBottom:16 }}>Edit Instruksi</div>
            <textarea rows={4} className='detail-input' style={{ width:'100%',marginBottom:12 }} value={editInstruksi.deskripsi_tindakan || ''} onChange={e => setEditInstruksi(p => ({...p, deskripsi_tindakan: e.target.value}))} placeholder='Deskripsi tindakan...' />
            <div style={{ display:'flex',gap:8,justifyContent:'flex-end' }}>
              <button onClick={() => setEditInstruksi(null)} style={{ padding:'7px 16px',borderRadius:8,border:'1px solid #d1d5db',background:'#f9fafb',cursor:'pointer' }}>Batal</button>
              <button onClick={handleUpdateInstruksi} style={{ padding:'7px 16px',borderRadius:8,border:'none',background:'#1d4ed8',color:'#fff',cursor:'pointer' }}>Simpan</button>
            </div>
          </div>
        </div>
      )}

    {approvalModal.open && (
        <div style={{ position:"fixed",inset:0,zIndex:1000,background:"rgba(0,0,0,.45)",display:"flex",alignItems:"center",justifyContent:"center" }}>
          <div style={{ background:"#fff",borderRadius:14,padding:"28px 28px 24px",width:"100%",maxWidth:440,boxShadow:"0 8px 32px rgba(0,0,0,.18)" }}>
            <div style={{ fontSize:16,fontWeight:700,color:"#111827",marginBottom:6 }}>Tolak Laporan</div>
            <div style={{ fontSize:13,color:"#6b7280",marginBottom:16 }}>Masukkan alasan penolakan. Alasan ini akan dikirim ke operator.</div>
            <textarea
              rows={4}
              style={{ width:"100%",border:"1.5px solid #e5e7eb",borderRadius:8,padding:"10px 12px",fontSize:13,fontFamily:"inherit",resize:"vertical",outline:"none",boxSizing:"border-box" }}
              placeholder="Tulis alasan penolakan di sini... (wajib diisi)"
              value={approvalModal.catatan}
              onChange={e => setApprovalModal(p => ({ ...p, catatan: e.target.value }))}
            />
            <div style={{ display:"flex",gap:10,marginTop:16,justifyContent:"flex-end" }}>
              <button
                onClick={() => setApprovalModal({ open: false, catatan: "" })}
                style={{ padding:"9px 20px",borderRadius:8,border:"1.5px solid #e5e7eb",background:"#fff",fontSize:13,fontWeight:600,cursor:"pointer",color:"#374151" }}
              >Batal</button>
              <button
                onClick={() => doApproval("ditolak", approvalModal.catatan)}
                disabled={approving}
                style={{ padding:"9px 20px",borderRadius:8,border:"none",background:"#dc2626",color:"#fff",fontSize:13,fontWeight:600,cursor:"pointer" }}
              >{approving ? "Memproses..." : "Tolak Laporan"}</button>
            </div>
          </div>
        </div>
      )}
      <ConfirmModal open={showDeleteModal} title="Hapus Laporan" message="Yakin ingin menghapus laporan ini? Tindakan tidak dapat dibatalkan." confirmText="Ya, Hapus" onConfirm={doDelete} onCancel={() => setShowDeleteModal(false)} />
</DashboardLayout>
  );
}
