"use client";
import ConfirmModal from '../../(dashboard)/components/ConfirmModal';
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import api from "@/lib/axios";
import DashboardLayout from "@/app/(dashboard)/components/DashboardLayout";
import {
  Home, MapPin, FileText, Users2, UserRound, KeyRound, LogOut,
  Plus, ChevronRight, ChevronDown, Pencil, Search, X, Settings,
  Globe, Building2, Layers, Leaf, ArrowLeft, Trash2, Navigation,
} from "lucide-react";

const GLOBAL_CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800;900&display=swap');
  .wil-root * { box-sizing: border-box; font-family: 'Plus Jakarta Sans', sans-serif; }
  .wil-prov-card { background:#fff; border:1.5px solid #eaecf4; border-radius:16px; transition:all .2s ease; overflow:hidden; }
  .wil-prov-card:hover { border-color:#6b7ff0; box-shadow:0 8px 32px rgba(67,97,238,.13); transform:translateY(-2px); }
  .wil-kab-card { background:#fff; border:1.5px solid #eaecf4; border-radius:18px; overflow:hidden; transition:border-color .2s; }
  .wil-kab-card:hover { border-color:#b8c0f5; }
  .kec-item { border-radius:12px; border:1px solid #eaecf4; background:#fff; overflow:hidden; transition:border-color .15s; }
  .kec-item:hover { border-color:#c4b5fd; }
  .nag-row { display:flex; align-items:center; justify-content:space-between; padding:9px 16px; border-top:1px solid #f1f3fa; transition:background .12s; }
  .nag-row:hover { background:#f8f9ff; }
  .icon-btn { display:inline-flex; align-items:center; justify-content:center; width:32px; height:32px; border-radius:8px; border:1.5px solid #eaecf4; background:#f6f7fb; cursor:pointer; color:#8892b0; transition:all .15s; }
  .icon-btn:hover { background:#eef0ff; border-color:#6b7ff0; color:#4361ee; }
  .icon-btn.danger:hover { background:#fff1f1; border-color:#f87171; color:#ef4444; }
  .chip-btn { display:inline-flex; align-items:center; gap:5px; font-size:12px; font-weight:700; padding:6px 14px; border-radius:100px; border:1.5px solid #eaecf4; background:#f6f7fb; color:#64748b; cursor:pointer; transition:all .15s; white-space:nowrap; }
  .chip-btn:hover, .chip-btn.active { border-color:#6b7ff0; background:#eef0ff; color:#4361ee; }
  .primary-btn { display:inline-flex; align-items:center; gap:7px; font-size:13px; font-weight:800; padding:9px 20px; border-radius:12px; border:none; background:linear-gradient(135deg,#1a2e7a 0%,#4361ee 100%); color:#fff; cursor:pointer; transition:all .2s; box-shadow:0 4px 14px rgba(67,97,238,.35); white-space:nowrap; }
  .primary-btn:hover { box-shadow:0 6px 20px rgba(67,97,238,.5); transform:translateY(-1px); }
  .primary-btn:disabled { background:#c7d2fe; box-shadow:none; transform:none; cursor:not-allowed; }
  .primary-btn.sm { font-size:12px; padding:7px 14px; border-radius:9px; }
  .secondary-btn { display:inline-flex; align-items:center; gap:6px; font-size:13px; font-weight:700; padding:8px 16px; border-radius:10px; border:1.5px solid #e2e5f0; background:#fff; color:#4a5568; cursor:pointer; transition:all .15s; }
  .secondary-btn:hover { border-color:#6b7ff0; color:#4361ee; background:#f4f5ff; }
  .search-input { width:240px; height:38px; padding:0 12px 0 36px; border-radius:12px; border:1.5px solid #e2e5f0; font-size:13px; font-weight:500; color:#1e293b; background:#fff; outline:none; transition:border-color .15s,box-shadow .15s; }
  .search-input:focus { border-color:#6b7ff0; box-shadow:0 0 0 3px rgba(107,127,240,.12); }
  .modal-overlay { position:fixed; inset:0; z-index:1060; background:rgba(10,16,40,.6); backdrop-filter:blur(6px); display:flex; align-items:center; justify-content:center; animation:fadeIn .18s ease; }
  .modal-box { width:520px; max-width:95vw; background:#fff; border-radius:24px; box-shadow:0 32px 80px rgba(10,16,40,.3); animation:slideUp .22s cubic-bezier(.34,1.46,.64,1); display:flex; flex-direction:column; max-height:92vh; }
  .modal-body { overflow-y:auto; flex:1; }
  .modal-input { width:100%; padding:11px 14px; border-radius:12px; border:1.5px solid #e2e5f0; font-size:14px; font-weight:500; color:#1e293b; background:#f8f9fc; outline:none; transition:border-color .15s,box-shadow .15s; }
  .modal-input:focus { border-color:#6b7ff0; box-shadow:0 0 0 3px rgba(107,127,240,.12); background:#fff; }
  .modal-input.mono { font-family:'Courier New',monospace; }
  .latlng-row { display:grid; grid-template-columns:1fr 1fr; gap:12px; }
  .badge-prov { background:#eef0ff; color:#4361ee; }
  .badge-kab  { background:#e0f2fe; color:#0284c7; }
  .badge-kec  { background:#ede9fe; color:#7c3aed; }
  .badge-nag  { background:#d1fae5; color:#059669; }
  .dot-nag { width:7px; height:7px; border-radius:50%; background:#059669; flex-shrink:0; margin-top:1px; }
  .spinner { width:22px; height:22px; border-radius:50%; border:2.5px solid #e0e7ff; border-top-color:#4361ee; animation:spin .65s linear infinite; margin:0 auto; }
  .code-pill { font-size:11px; font-family:'Courier New',monospace; font-weight:700; background:#f1f3fb; border:1px solid #e2e5f0; border-radius:6px; padding:2px 8px; color:#64748b; letter-spacing:.02em; }
  .section-label { font-size:10px; font-weight:800; letter-spacing:.08em; text-transform:uppercase; }
  .form-label { display:block; font-size:11px; font-weight:800; color:#94a3b8; text-transform:uppercase; letter-spacing:.08em; margin-bottom:7px; }
  .kode-hint { font-size:11px; color:#64748b; margin-top:6px; line-height:1.6; background:#f8faff; border:1px solid #e2e9ff; border-radius:8px; padding:8px 11px; }
  @keyframes spin { to { transform:rotate(360deg); } }
  @keyframes fadeIn { from { opacity:0 } to { opacity:1 } }
  @keyframes slideUp { from { opacity:0; transform:translateY(28px) scale(.96) } to { opacity:1; transform:translateY(0) scale(1) } }
`;

const LVL = {
  provinsi:  { label:"Provinsi",    cls:"badge-prov", Icon:Globe,     col:"#4361ee" },
  kabkota:   { label:"Kab/Kota",    cls:"badge-kab",  Icon:Building2, col:"#0284c7" },
  kecamatan: { label:"Kecamatan",   cls:"badge-kec",  Icon:Layers,    col:"#7c3aed" },
  nagari:    { label:"Nagari/Desa", cls:"badge-nag",  Icon:Leaf,      col:"#059669" },
};
const BG = { "badge-prov":"#eef0ff","badge-kab":"#e0f2fe","badge-kec":"#ede9fe","badge-nag":"#d1fae5" };

const KODE_INFO = {
  provinsi:  { ph:"cth: 13",          hint:"2 digit angka. Contoh: 13 = Sumatera Barat." },
  kabupaten: { ph:"cth: 1301",        hint:"4 digit angka. 2 digit pertama = kode provinsi. Contoh: 1301." },
  kecamatan: { ph:"cth: 130101",      hint:"6 digit angka. 4 digit pertama = kode kabupaten. Contoh: 130101." },
  nagari:    { ph:"cth: 1301010001",  hint:"10 digit angka. 6 digit pertama = kode kecamatan. Contoh: 1301010001." },
};

function Badge({ level }) {
  const l = LVL[level] || LVL.provinsi;
  return <span className={`section-label ${l.cls}`} style={{ borderRadius:7, padding:"3px 9px", display:"inline-flex", alignItems:"center", gap:4 }}><l.Icon size={10}/> {l.label}</span>;
}
function IconCircle({ level, size=46 }) {
  const l = LVL[level] || LVL.provinsi;
  return <div style={{ width:size, height:size, borderRadius:size*.38, background:BG[l.cls]||"#eef0ff", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}><l.Icon size={size*.42} color={l.col}/></div>;
}

function Modal({ type, context, form, saving, onChange, onSave, onClose,
  onDeleteProvinsi, onDeleteKabupaten, onDeleteKecamatan, onDeleteNagari }) {
  if (!type) return null;
  const isEdit = (
    (type === "provinsi"  && !!context?.prov) ||
    (type === "kabupaten" && !!context?.kab)  ||
    (type === "kecamatan" && !!context?.kec)  ||
    (type === "nagari"    && !!context?.nag)
  );
  const lk = type === "kabupaten" ? "kabkota" : type;
  const l = LVL[lk] || LVL.provinsi;
  const kodeInfo = KODE_INFO[type] || KODE_INFO.provinsi;
  const namePH = { provinsi:"Nama Provinsi", kabupaten:"Nama Kabupaten/Kota", kecamatan:"Nama Kecamatan", nagari:"Nama Nagari/Desa" }[type];
  const set = (k, v) => onChange({ ...form, [k]: v });
  const handleDelete = async () => {
    if (type === "provinsi")       await onDeleteProvinsi(context.prov);
    else if (type === "kabupaten") await onDeleteKabupaten(context.kab);
    else if (type === "kecamatan") await onDeleteKecamatan(context.kab, context.kec);
    else if (type === "nagari")    await onDeleteNagari(context.kec, context.nag);
    onClose();
  };

  const showConfirm = ({ title, message, onConfirm, confirmText = "Ya, Lanjutkan", confirmColor = "#dc2626" }) => {
    setConfirmModal({ open: true, title, message, onConfirm: () => { setConfirmModal(m => ({...m, open: false})); onConfirm(); }, confirmColor, confirmText });
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" onClick={e => e.stopPropagation()}>
        <div style={{ background:`linear-gradient(135deg,${l.col}cc,${l.col})`, padding:"22px 28px", borderRadius:"24px 24px 0 0", flexShrink:0 }}>
          <div style={{ display:"flex", alignItems:"center", gap:14 }}>
            <div style={{ width:48, height:48, borderRadius:14, background:"rgba(255,255,255,.2)", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}><l.Icon size={22} color="#fff"/></div>
            <div style={{ flex:1 }}>
              <div style={{ color:"rgba(255,255,255,.65)", fontSize:10, fontWeight:800, letterSpacing:".1em", textTransform:"uppercase" }}>{isEdit ? "Ubah Data" : "Tambah Baru"}</div>
              <div style={{ color:"#fff", fontSize:19, fontWeight:900, marginTop:1 }}>{isEdit ? `Edit ${l.label}` : `Tambah ${l.label}`}</div>
            </div>
            <button onClick={onClose} style={{ width:36, height:36, borderRadius:10, border:"none", background:"rgba(255,255,255,.2)", cursor:"pointer", color:"#fff", display:"flex", alignItems:"center", justifyContent:"center" }}><X size={16}/></button>
          </div>
          {type !== "provinsi" && context && (
            <div style={{ display:"flex", alignItems:"center", gap:6, marginTop:14, flexWrap:"wrap" }}>
              {context.prov && <span style={{ fontSize:12, color:"rgba(255,255,255,.8)", fontWeight:600 }}>📍 {context.prov.nama_provinsi}</span>}
              {context.kab && <><span style={{ color:"rgba(255,255,255,.35)" }}>/</span><span style={{ fontSize:12, color:"rgba(255,255,255,.8)", fontWeight:600 }}>{context.kab.nama_kabkota || context.kab.nama_kabupaten}</span></>}
              {context.kec && <><span style={{ color:"rgba(255,255,255,.35)" }}>/</span><span style={{ fontSize:12, color:"rgba(255,255,255,.8)", fontWeight:600 }}>{context.kec.nama_kecamatan}</span></>}
            </div>
          )}
        </div>
        <div className="modal-body" style={{ padding:"24px 28px 28px" }}>

          {/* ── Kode Wilayah ── */}
          <div style={{ marginBottom:16 }}>
            <label className="form-label">Kode Wilayah</label>
            <input
              className="modal-input mono"
              value={form.kode}
              onChange={e => set("kode", e.target.value)}
              placeholder={kodeInfo.ph}
              disabled={isEdit}
              style={isEdit ? { opacity:.6, cursor:"not-allowed" } : {}}
            />
            {isEdit
              ? <p style={{ fontSize:11, color:"#94a3b8", marginTop:4 }}>Kode wilayah tidak dapat diubah.</p>
              : <div className="kode-hint">
                  📋 <strong>Format BPS:</strong> {kodeInfo.hint}{" "}
                  Cek di{" "}
                  <a href="https://kodewilayah.id" target="_blank" rel="noreferrer" style={{ color:"#4361ee" }}>kodewilayah.id</a>
                  {" "}atau{" "}
                  <a href="https://sig.bps.go.id" target="_blank" rel="noreferrer" style={{ color:"#4361ee" }}>sig.bps.go.id</a>
                </div>
            }
          </div>

          {/* ── Nama ── */}
          <div style={{ marginBottom:16 }}>
            <label className="form-label">Nama</label>
            <input className="modal-input" value={form.nama} onChange={e => set("nama", e.target.value)} placeholder={namePH}/>
          </div>

          {/* ── Koordinat ── */}
          <div>
            <label className="form-label" style={{ display:"flex", alignItems:"center", gap:5, marginBottom:8 }}>
              <Navigation size={11}/> Koordinat <span style={{ fontWeight:500, textTransform:"none", letterSpacing:0, color:"#cbd5e1" }}>— opsional</span>
            </label>
            <div className="latlng-row">
              <div>
                <input className="modal-input mono" value={form.latitude || ""} onChange={e => set("latitude", e.target.value)} placeholder="-0.9492"/>
                <p style={{ fontSize:11, color:"#94a3b8", margin:"4px 0 0", paddingLeft:2 }}>Latitude (Lintang)</p>
              </div>
              <div>
                <input className="modal-input mono" value={form.longitude || ""} onChange={e => set("longitude", e.target.value)} placeholder="100.3543"/>
                <p style={{ fontSize:11, color:"#94a3b8", margin:"4px 0 0", paddingLeft:2 }}>Longitude (Bujur)</p>
              </div>
            </div>
            <p style={{ fontSize:11, color:"#94a3b8", marginTop:8 }}>💡 Buka <a href="https://maps.google.com" target="_blank" rel="noreferrer" style={{ color:"#4361ee" }}>Google Maps</a> → klik lokasi → salin koordinat</p>
          </div>

          <div style={{ height:1, background:"#eef0f8", margin:"22px 0" }}/>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
            {isEdit
              ? <button onClick={handleDelete} disabled={saving} style={{ display:"inline-flex", alignItems:"center", gap:6, fontSize:13, fontWeight:700, padding:"8px 16px", borderRadius:10, cursor:"pointer", border:"1.5px solid #fca5a5", background:"#fff1f1", color:"#ef4444" }}><Trash2 size={14}/> Hapus</button>
              : <div/>}
            <div style={{ display:"flex", gap:8 }}>
              <button onClick={onClose} className="secondary-btn">Batal</button>
              <button onClick={onSave} disabled={saving} className="primary-btn">{saving ? "Menyimpan..." : "Simpan"}</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function KelolaLokasiPage() {
  const router = useRouter();
  const [userName,   setUserName]   = useState("Admin");
  const [confirmModal, setConfirmModal] = useState({ open: false, title: "", message: "", onConfirm: null, confirmText: "Ya, Lanjutkan", confirmColor: "#dc2626" });
  const [userRegion, setUserRegion] = useState("Provinsi Sumatera Barat");
  const [searchText,  setSearchText]  = useState("");
  const [provRows,    setProvRows]    = useState([]);
  const [loadingProv, setLoadingProv] = useState(true);
  const [errorProv,   setErrorProv]   = useState("");
  const [selectedProv, setSelectedProv] = useState(null);
  const [kabRows,      setKabRows]      = useState([]);
  const [loadingKab,   setLoadingKab]   = useState(false);
  const [errorKab,     setErrorKab]     = useState("");
  const [expandedKab,    setExpandedKab]    = useState({});
  const [expandedKec,    setExpandedKec]    = useState({});
  const [kecamatanByKab, setKecamatanByKab] = useState({});
  const [nagariByKec,    setNagariByKec]    = useState({});
  const [modalType,    setModalType]    = useState(null);
  const [modalContext, setModalContext] = useState(null);
  const [modalSaving,  setModalSaving]  = useState(false);
  const [modalForm,    setModalForm]    = useState({ kode:"", nama:"", latitude:"", longitude:"" });

  const filteredProvRows = useMemo(() => {
    const q = (searchText || "").trim().toLowerCase();
    if (!q) return provRows;
    return provRows.filter(p => (p?.nama_provinsi || "").toLowerCase().includes(q) || (p?.kode_prov || "").toLowerCase().includes(q));
  }, [provRows, searchText]);

  const filteredKabRows = useMemo(() => {
    const q = (searchText || "").trim().toLowerCase();
    if (!q) return kabRows;
    return kabRows.filter(k => (k?.nama_kabkota || k?.nama_kabupaten || "").toLowerCase().includes(q) || (k?.kode_kab || "").toLowerCase().includes(q));
  }, [kabRows, searchText]);

  const navItems = useMemo(() => ([
    { label:"Dashboard",          icon:Home,      href:"/dashboard-admin" },
    { label:"Persebaran Data",    icon:MapPin,    href:"/admin/pemetaan" },
    { label:"Laporan",            icon:FileText,  href:"/admin/laporan" },
    { label:"Kelola Data Master", icon:Settings,  href:"/admin/master", active:true },
    { label:"Kelola Pengguna",    icon:Users2,    href:"/admin/kelola-pengguna" },
    { label:"Akun",               icon:UserRound, href:"/akun" },
    { label:"Ganti Password",     icon:KeyRound,  href:"/ganti-password" },
    { label:"Keluar",             icon:LogOut,    onClick: () => { localStorage.removeItem("token"); localStorage.removeItem("user"); document.cookie = "token=; Path=/; Max-Age=0"; window.location.href = "/login?loggedout=1"; } },
  ]), []);

  useEffect(() => {
    (async () => {
      try {
        const me = await api.get("/api/auth/me", { validateStatus: () => true });
        const u = me.data?.data || null; if (u?.role !== 'admin') { router.push('/login'); return; }
        if (me.status === 401) { router.push("/login"); return; }
        setUserName(u.nama || u.name || "Admin");
        setUserRegion(u.region || "Provinsi Sumatera Barat");
        await fetchProvinsi();
      } catch { setErrorProv("Gagal memuat data awal"); }
      finally { setLoadingProv(false); }
    })();
  }, [router]);

  const fetchProvinsi = async () => {
    setLoadingProv(true); setErrorProv("");
    try {
      const r = await api.get("/api/wilayah/provinsi", { validateStatus: () => true });
      if (r.status < 300) setProvRows(Array.isArray(r.data?.data) ? r.data.data : []);
      else { setErrorProv(r.data?.message || `Gagal (${r.status})`); setProvRows([]); }
    } catch (e) { setErrorProv(e?.response?.data?.message || e.message || "Gagal"); setProvRows([]); }
    finally { setLoadingProv(false); }
  };

  const fetchKabupaten = async (kode_prov) => {
    if (!kode_prov) return;
    setLoadingKab(true); setErrorKab(""); setSearchText("");
    try {
      const r = await api.get("/api/wilayah/kabupaten", { params: { kode_prov }, validateStatus: () => true });
      if (r.status < 300) setKabRows(Array.isArray(r.data?.data) ? r.data.data : []);
      else { setErrorKab(r.data?.message || `Gagal (${r.status})`); setKabRows([]); }
    } catch (e) { setErrorKab(e?.response?.data?.message || e.message || "Gagal"); setKabRows([]); }
    finally { setLoadingKab(false); }
  };

  const fetchKecamatan = async (kode_kab) => {
    if (!kode_kab) return;
    setKecamatanByKab(p => ({ ...p, [kode_kab]: { ...(p[kode_kab] || {}), loading:true, error:"" } }));
    try {
      const r = await api.get("/api/wilayah/kecamatan", { params: { kode_kab }, validateStatus: () => true });
      if (r.status < 300) setKecamatanByKab(p => ({ ...p, [kode_kab]: { loading:false, error:"", rows: Array.isArray(r.data?.data) ? r.data.data : [] } }));
      else setKecamatanByKab(p => ({ ...p, [kode_kab]: { loading:false, error: r.data?.message || "Gagal", rows:[] } }));
    } catch (e) { setKecamatanByKab(p => ({ ...p, [kode_kab]: { loading:false, error: e?.response?.data?.message || e.message, rows:[] } })); }
  };

  const fetchNagari = async (kode_kec) => {
    if (!kode_kec) return;
    setNagariByKec(p => ({ ...p, [kode_kec]: { ...(p[kode_kec] || {}), loading:true, error:"" } }));
    try {
      const r = await api.get("/api/wilayah/nagari", { params: { kode_kec }, validateStatus: () => true });
      if (r.status < 300) setNagariByKec(p => ({ ...p, [kode_kec]: { loading:false, error:"", rows: Array.isArray(r.data?.data) ? r.data.data : [] } }));
      else setNagariByKec(p => ({ ...p, [kode_kec]: { loading:false, error: r.data?.message || "Gagal", rows:[] } }));
    } catch (e) { setNagariByKec(p => ({ ...p, [kode_kec]: { loading:false, error: e?.response?.data?.message || e.message, rows:[] } })); }
  };

  const goBackToProvinsiList = () => {
    setSelectedProv(null); setKabRows([]);
    setExpandedKab({}); setExpandedKec({});
    setKecamatanByKab({}); setNagariByKec({});
    setSearchText("");
  };

  const openProvinsi = (prov) => {
    setKabRows([]); setExpandedKab({}); setExpandedKec({});
    setKecamatanByKab({}); setNagariByKec({});
    setErrorKab(""); setSearchText("");
    setSelectedProv(prov);
    fetchKabupaten(prov.kode_prov);
  };

  const toggleKabupaten = (kab) => {
    const id = kab.kode_kab;
    setExpandedKab(p => ({ ...p, [id]: !p[id] }));
    if (!kecamatanByKab[id]?.rows && !kecamatanByKab[id]?.loading) fetchKecamatan(id);
  };

  const toggleKecamatan = (kec) => {
    const id = kec.kode_kec;
    setExpandedKec(p => ({ ...p, [id]: !p[id] }));
    if (!nagariByKec[id]?.rows && !nagariByKec[id]?.loading) fetchNagari(id);
  };

  const deleteProvinsi = async (prov) => {
    if (!prov?.kode_prov) return;
    const check = await api.delete("/api/wilayah/provinsi",
      { params: { kode_prov: prov.kode_prov }, validateStatus: () => true });
    if (check.data?.requireConfirm) {
      const { kabupaten, kecamatan, nagari } = check.data.detail;
      const parts = [];
      if (kabupaten > 0) parts.push(`${kabupaten} kabupaten/kota`);
      if (kecamatan > 0) parts.push(`${kecamatan} kecamatan`);
      if (nagari    > 0) parts.push(`${nagari} nagari/desa`);
      showConfirm({
        title: "Hapus Provinsi",
        message: `Hapus provinsi "${prov.nama_provinsi}"? Masih memiliki: ${parts.join(", ")}. Semua data akan ikut terhapus permanen.`,
        confirmText: "Ya, Hapus Semua",
        onConfirm: async () => {
          const r = await api.delete("/api/wilayah/provinsi",
            { params: { kode_prov: prov.kode_prov, confirm: "cascade" }, validateStatus: () => true });
          if (r.status < 300) { await fetchProvinsi(); if (selectedProv?.kode_prov === prov.kode_prov) goBackToProvinsiList(); }
          else toast.error(r.data?.message || "Gagal menghapus provinsi");
        }
      });
      return;
    }
    showConfirm({
      title: "Hapus Provinsi",
      message: `Hapus provinsi "${prov.nama_provinsi}"?`,
      confirmText: "Ya, Hapus",
      onConfirm: async () => {
        if (check.status < 300) { await fetchProvinsi(); if (selectedProv?.kode_prov === prov.kode_prov) goBackToProvinsiList(); }
        else toast.error(check.data?.message || "Gagal menghapus provinsi");
      }
    });
  };

  const deleteKabupaten = async (kab) => {
    if (!kab?.kode_kab) return;
    const check = await api.delete("/api/wilayah/kabupaten",
      { params: { kode_kab: kab.kode_kab }, validateStatus: () => true });
    if (check.data?.requireConfirm) {
      const { kecamatan, nagari } = check.data.detail;
      const parts = [];
      if (kecamatan > 0) parts.push(`${kecamatan} kecamatan`);
      if (nagari    > 0) parts.push(`${nagari} nagari/desa`);
      showConfirm({
        title: "Hapus Kabupaten/Kota",
        message: `Hapus "${kab.nama_kabkota || kab.nama_kabupaten}"? Masih memiliki: ${parts.join(", ")}. Semua data akan ikut terhapus permanen.`,
        confirmText: "Ya, Hapus Semua",
        onConfirm: async () => {
          const r = await api.delete("/api/wilayah/kabupaten",
            { params: { kode_kab: kab.kode_kab, confirm: "cascade" }, validateStatus: () => true });
          if (r.status < 300) { if (selectedProv?.kode_prov) await fetchKabupaten(selectedProv.kode_prov); }
          else toast.error(r.data?.message || "Gagal menghapus kabupaten/kota");
        }
      });
      return;
    }
    showConfirm({
      title: "Hapus Kabupaten/Kota",
      message: `Hapus "${kab.nama_kabkota || kab.nama_kabupaten}"?`,
      confirmText: "Ya, Hapus",
      onConfirm: async () => {
        if (check.status < 300) { if (selectedProv?.kode_prov) await fetchKabupaten(selectedProv.kode_prov); }
        else toast.error(check.data?.message || "Gagal menghapus kabupaten/kota");
      }
    });
  };

  const deleteKecamatan = async (kab, kec) => {
    if (!kec?.kode_kec) return;
    const check = await api.delete("/api/wilayah/kecamatan",
      { params: { kode_kec: kec.kode_kec }, validateStatus: () => true });
    if (check.data?.requireConfirm) {
      const { nagari } = check.data.detail;
      showConfirm({
        title: "Hapus Kecamatan",
        message: `Hapus kecamatan "${kec.nama_kecamatan}"? Masih memiliki ${nagari} nagari/desa. Semua data akan ikut terhapus permanen.`,
        confirmText: "Ya, Hapus Semua",
        onConfirm: async () => {
          const r = await api.delete("/api/wilayah/kecamatan",
            { params: { kode_kec: kec.kode_kec, confirm: "cascade" }, validateStatus: () => true });
          if (r.status < 300) { if (kab?.kode_kab) await fetchKecamatan(kab.kode_kab); }
          else toast.error(r.data?.message || "Gagal menghapus kecamatan");
        }
      });
      return;
    }
    showConfirm({
      title: "Hapus Kecamatan",
      message: `Hapus kecamatan "${kec.nama_kecamatan}"?`,
      confirmText: "Ya, Hapus",
      onConfirm: async () => {
        if (check.status < 300) { if (kab?.kode_kab) await fetchKecamatan(kab.kode_kab); }
        else toast.error(check.data?.message || "Gagal menghapus kecamatan");
      }
    });
  };

  const deleteNagari = async (kec, nag) => {
    if (!nag?.kode_nag) return;
    showConfirm({
      title: "Hapus Nagari",
      message: `Hapus nagari "${nag.nama_nagari}"? Tindakan tidak dapat dibatalkan.`,
      confirmText: "Ya, Hapus",
      onConfirm: async () => {
    try {
      const r = await api.delete("/api/wilayah/nagari",
        { params: { kode_nag: nag.kode_nag }, validateStatus: () => true });
      if (r.status < 300) { if (kec?.kode_kec) await fetchNagari(kec.kode_kec); }
      else toast.error(r.data?.message || "Gagal menghapus nagari");
    } catch (e) { toast.error(e?.response?.data?.message || e?.message || "Gagal menghapus nagari"); }
      }
    });
  };

  const EMPTY = { kode:"", nama:"", latitude:"", longitude:"" };
  const openAddProvinsi  = (prov = null)          => { setModalType("provinsi");  setModalContext(prov ? { prov } : null);               setModalForm({ kode: prov?.kode_prov || "", nama: prov?.nama_provinsi || "", latitude: prov?.latitude || "", longitude: prov?.longitude || "" }); };
  const openAddKabupaten = (prov, kab = null)     => { setModalType("kabupaten"); setModalContext({ prov, kab });                         setModalForm({ kode: kab?.kode_kab || "", nama: kab?.nama_kabkota || kab?.nama_kabupaten || "", latitude: kab?.latitude || "", longitude: kab?.longitude || "" }); };
  const openAddKecamatan = (kab, kec = null)      => { setModalType("kecamatan"); setModalContext({ prov: selectedProv, kab, kec });      setModalForm({ kode: kec?.kode_kec || "", nama: kec?.nama_kecamatan || "", latitude: kec?.latitude || "", longitude: kec?.longitude || "" }); };
  const openAddNagari    = (kab, kec, nag = null) => { setModalType("nagari");    setModalContext({ prov: selectedProv, kab, kec, nag }); setModalForm({ kode: nag?.kode_nag || "", nama: nag?.nama_nagari || "", latitude: nag?.latitude || "", longitude: nag?.longitude || "" }); };
  const closeModal = () => { setModalType(null); setModalContext(null); setModalSaving(false); setModalForm(EMPTY); };

  const parseCoord = (v) => { if (!v || String(v).trim() === "") return undefined; const n = parseFloat(String(v).trim()); return isNaN(n) ? undefined : n; };

  const submitModal = async () => {
    const kode = (modalForm.kode || "").trim();
    const nama = (modalForm.nama || "").trim();
    if (!nama) { alert("Nama wajib diisi"); return; }
    const lat = parseCoord(modalForm.latitude);
    const lng = parseCoord(modalForm.longitude);
    const coords = {};
    if (lat !== undefined) coords.latitude = lat;
    if (lng !== undefined) coords.longitude = lng;
    const isEdit = (
      (modalType === "provinsi"  && !!modalContext?.prov) ||
      (modalType === "kabupaten" && !!modalContext?.kab)  ||
      (modalType === "kecamatan" && !!modalContext?.kec)  ||
      (modalType === "nagari"    && !!modalContext?.nag)
    );
    if (!isEdit && !kode) { alert("Kode wilayah wajib diisi"); return; }
    setModalSaving(true);
    try {
      let resp;
      if (modalType === "provinsi") {
        if (isEdit) resp = await api.put("/api/wilayah/provinsi", { nama_provinsi: nama }, { params: { kode_prov: modalContext.prov.kode_prov }, validateStatus: () => true });
        else resp = await api.post("/api/wilayah/provinsi", { kode_prov: kode, nama_provinsi: nama }, { validateStatus: () => true });
        if (resp.status < 300) await fetchProvinsi();
      } else if (modalType === "kabupaten") {
        const prov = modalContext?.prov;
        if (isEdit) resp = await api.put("/api/wilayah/kabupaten", { nama_kabkota: nama }, { params: { kode_kab: modalContext.kab.kode_kab }, validateStatus: () => true });
        else resp = await api.post("/api/wilayah/kabupaten", { kode_kab: kode, kode_prov: prov?.kode_prov, nama_kabkota: nama }, { validateStatus: () => true });
        if (resp.status < 300 && prov?.kode_prov) await fetchKabupaten(prov.kode_prov);
      } else if (modalType === "kecamatan") {
        const { kab } = modalContext || {};
        if (isEdit) resp = await api.put("/api/wilayah/kecamatan", { nama_kecamatan: nama }, { params: { kode_kec: modalContext.kec.kode_kec }, validateStatus: () => true });
        else resp = await api.post("/api/wilayah/kecamatan", { kode_kec: kode, kode_kab: kab?.kode_kab, kode_prov: selectedProv?.kode_prov, nama_kecamatan: nama }, { validateStatus: () => true });
        if (resp.status < 300 && kab?.kode_kab) await fetchKecamatan(kab.kode_kab);
      } else if (modalType === "nagari") {
        const { kab, kec } = modalContext || {};
        if (isEdit) resp = await api.put("/api/wilayah/nagari", { nama_nagari: nama, ...coords }, { params: { kode_nag: modalContext.nag.kode_nag }, validateStatus: () => true });
        else resp = await api.post("/api/wilayah/nagari", { kode_nag: kode, kode_kec: kec?.kode_kec, kode_kab: kab?.kode_kab, kode_prov: selectedProv?.kode_prov, nama_nagari: nama, ...coords }, { validateStatus: () => true });
        if (resp.status < 300 && kec?.kode_kec) await fetchNagari(kec.kode_kec);
      }
      if (resp && resp.status >= 300) { alert(resp.data?.message || `Gagal menyimpan (${resp.status})`); setModalSaving(false); return; }
      closeModal();
    } catch (e) { alert(e?.response?.data?.message || e?.message || "Gagal menyimpan"); setModalSaving(false); }
  };

  return (
    <DashboardLayout
      logoSrc="/logo-sumbar.png" logoAlt="Logo Kesbangpol Sumbar"
      organization="Badan Kesbangpol" subOrganization="Provinsi Sumatera Barat"
      navItems={navItems} userName={userName} userRegion={userRegion}
      headerTitle="Kelola Wilayah"
    >
      <style>{GLOBAL_CSS}</style>
      <Modal type={modalType} context={modalContext} form={modalForm} saving={modalSaving}
        onChange={setModalForm} onSave={submitModal} onClose={closeModal}
        onDeleteProvinsi={deleteProvinsi} onDeleteKabupaten={deleteKabupaten}
        onDeleteKecamatan={deleteKecamatan} onDeleteNagari={deleteNagari}/>

      <div className="wil-root" style={{ maxWidth:860, margin:"0 auto", padding:"0 2px 32px" }}>
        <div style={{ display:"flex", alignItems:"flex-start", justifyContent:"space-between", flexWrap:"wrap", gap:14, marginBottom:24 }}>
          <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
            <div style={{ display:"flex", alignItems:"center", gap:8 }}>
              <button className="secondary-btn" onClick={() => selectedProv ? goBackToProvinsiList() : router.push("/admin/master")}>
  <ArrowLeft size={14}/> {selectedProv ? "Kembali ke Provinsi" : "Kembali ke Master"}
</button>
              {selectedProv && (
                <button className="secondary-btn" onClick={goBackToProvinsiList} style={{ borderColor:"#c7d2fe", color:"#4361ee", background:"#eef0ff" }}>
                  <Globe size={14}/> Daftar Provinsi
                </button>
              )}
            </div>

          </div>
          <div style={{ display:"flex", alignItems:"center", gap:10, flexWrap:"wrap" }}>
            <div style={{ position:"relative" }}>
              <Search size={14} style={{ position:"absolute", left:11, top:"50%", transform:"translateY(-50%)", color:"#94a3b8", pointerEvents:"none" }}/>
              <input className="search-input" value={searchText} onChange={e => setSearchText(e.target.value)} placeholder={selectedProv ? "Cari kabupaten/kota..." : "Cari provinsi..."}/>
              {!!searchText && <button onClick={() => setSearchText("")} style={{ position:"absolute", right:9, top:"50%", transform:"translateY(-50%)", background:"none", border:"none", cursor:"pointer", color:"#94a3b8", display:"flex", padding:0 }}><X size={13}/></button>}
            </div>
            <button className="primary-btn" onClick={() => selectedProv ? openAddKabupaten(selectedProv) : openAddProvinsi()}>
              <Plus size={15}/>{selectedProv ? "Tambah Kab/Kota" : "Tambah Provinsi"}
            </button>
          </div>
        </div>

        {selectedProv && (
          <div style={{ marginBottom:20 }}>
            <h1 style={{ fontSize:24, fontWeight:900, color:"#0f172a", margin:0, letterSpacing:"-.03em" }}>{selectedProv.nama_provinsi}</h1>
            <p style={{ fontSize:13, color:"#64748b", margin:"4px 0 0", fontWeight:500 }}>Kabupaten/Kota · Kecamatan · Nagari/Desa</p>
          </div>
        )}

        {!selectedProv && (
          <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
            {loadingProv && <div style={{ padding:"60px 0", textAlign:"center" }}><div className="spinner"/><p style={{ color:"#94a3b8", marginTop:12, fontSize:13, fontWeight:600 }}>Memuat data provinsi...</p></div>}
            {!loadingProv && filteredProvRows.length === 0 && <div style={{ padding:"60px 0", textAlign:"center", color:"#94a3b8", fontSize:14 }}>{errorProv || "Belum ada data provinsi"}</div>}
            {!loadingProv && filteredProvRows.map((prov, idx) => (
              <div key={prov.kode_prov || idx} className="wil-prov-card" style={{ cursor:"pointer" }} onClick={() => openProvinsi(prov)}>
                <div style={{ display:"flex", alignItems:"center", gap:14, padding:"16px 20px" }}>
                  <div style={{ width:4, alignSelf:"stretch", minHeight:46, borderRadius:4, background:"linear-gradient(180deg,#4361ee,#818cf8)", flexShrink:0 }}/>
                  <IconCircle level="provinsi" size={44}/>
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ display:"flex", alignItems:"center", gap:7, marginBottom:5, flexWrap:"wrap" }}>
                      <Badge level="provinsi"/>
                      <span className="code-pill">{prov.kode_prov}</span>
                      {(prov.latitude || prov.longitude) && <span style={{ fontSize:11, color:"#94a3b8", display:"inline-flex", alignItems:"center", gap:3 }}><Navigation size={10}/> {prov.latitude}, {prov.longitude}</span>}
                    </div>
                    <div style={{ fontSize:15, fontWeight:800, color:"#0f172a", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{prov.nama_provinsi}</div>
                  </div>
                  <div style={{ display:"flex", alignItems:"center", gap:8, flexShrink:0 }}>
                    <button className="icon-btn" title="Edit" onClick={e => { e.stopPropagation(); openAddProvinsi(prov); }}><Pencil size={14}/></button>
                    <div style={{ display:"inline-flex", alignItems:"center", gap:5, fontSize:12, fontWeight:700, padding:"6px 14px", borderRadius:100, border:"1.5px solid #eaecf4", background:"#f6f7fb", color:"#64748b" }}>Lihat <ChevronRight size={13}/></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {selectedProv && (
          <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
            {loadingKab && <div style={{ padding:"60px 0", textAlign:"center" }}><div className="spinner"/><p style={{ color:"#94a3b8", marginTop:12, fontSize:13, fontWeight:600 }}>Memuat kabupaten/kota...</p></div>}
            {!loadingKab && filteredKabRows.length === 0 && (
              <div style={{ padding:"48px 24px", textAlign:"center" }}>
                {errorKab
                  ? <div style={{ background:"#fff1f1", border:"1.5px solid #fca5a5", borderRadius:12, padding:"16px 20px" }}><div style={{ color:"#ef4444", fontWeight:800, fontSize:14, marginBottom:4 }}>Gagal memuat data</div><div style={{ color:"#b91c1c", fontSize:13 }}>{errorKab}</div></div>
                  : <div style={{ color:"#94a3b8", fontSize:14 }}>Belum ada data kabupaten/kota</div>
                }
              </div>
            )}
            {!loadingKab && filteredKabRows.map((kab, idx) => {
              const kabId = kab.kode_kab || String(idx);
              const isOpen = !!expandedKab[kabId];
              const kecState = kecamatanByKab[kabId] || { loading:false, error:"", rows:null };
              return (
                <div key={kabId} className="wil-kab-card">
                  <div style={{ display:"flex", alignItems:"center", gap:14, padding:"18px 22px", flexWrap:"wrap" }}>
                    <div style={{ width:4, alignSelf:"stretch", minHeight:46, borderRadius:4, background:"linear-gradient(180deg,#0284c7,#38bdf8)", flexShrink:0 }}/>
                    <IconCircle level="kabkota" size={44}/>
                    <div style={{ flex:1, minWidth:0 }}>
                      <div style={{ display:"flex", alignItems:"center", gap:7, marginBottom:5, flexWrap:"wrap" }}>
                        <Badge level="kabkota"/>
                        <span className="code-pill">{kab.kode_kab}</span>
                        {(kab.latitude || kab.longitude) && <span style={{ fontSize:11, color:"#94a3b8", display:"inline-flex", alignItems:"center", gap:3 }}><Navigation size={10}/> {kab.latitude}, {kab.longitude}</span>}
                      </div>
                      <div style={{ fontSize:15, fontWeight:800, color:"#0f172a" }}>{kab.nama_kabkota || kab.nama_kabupaten || "—"}</div>
                    </div>
                    <div style={{ display:"flex", alignItems:"center", gap:8, flexShrink:0, flexWrap:"wrap" }}>
                      <button className="icon-btn" title="Edit" onClick={() => openAddKabupaten(selectedProv, kab)}><Pencil size={14}/></button>
                      <button className="primary-btn sm" onClick={() => openAddKecamatan(kab)}><Plus size={13}/> Kecamatan</button>
                      <button className={`chip-btn ${isOpen ? "active" : ""}`} onClick={() => toggleKabupaten(kab)}>
                        {isOpen ? <><ChevronDown size={13}/> Sembunyikan</> : <><ChevronRight size={13}/> Kecamatan</>}
                      </button>
                    </div>
                  </div>
                  {isOpen && (
                    <div style={{ borderTop:"1.5px solid #f0f2fa", padding:"18px 22px", background:"#f7f8fd" }}>
                      <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:14 }}>
                        <Layers size={14} color="#7c3aed"/>
                        <span style={{ fontSize:13, fontWeight:800, color:"#0f172a" }}>Kecamatan</span>
                        {Array.isArray(kecState.rows) && <span style={{ fontSize:10, fontWeight:800, background:"#ede9fe", color:"#7c3aed", borderRadius:20, padding:"2px 9px" }}>{kecState.rows.length}</span>}
                      </div>
                      {kecState.loading && <div style={{ color:"#94a3b8", fontSize:13 }}>Memuat kecamatan...</div>}
                      {!kecState.loading && kecState.error && <div style={{ color:"#ef4444", fontSize:13 }}>{kecState.error}</div>}
                      {!kecState.loading && !kecState.error && Array.isArray(kecState.rows) && kecState.rows.length === 0 && <div style={{ color:"#94a3b8", fontSize:13 }}>Belum ada kecamatan</div>}
                      {!kecState.loading && Array.isArray(kecState.rows) && (
                        <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
                          {kecState.rows.map((kec, kidx) => {
                            const kecId = kec.kode_kec || `${kabId}-${kidx}`;
                            const kecOpen = !!expandedKec[kecId];
                            const nagState = nagariByKec[kecId] || { loading:false, error:"", rows:null };
                            return (
                              <div key={kecId} className="kec-item">
                                <div style={{ display:"flex", alignItems:"center", gap:10, padding:"12px 16px" }}>
                                  <button onClick={() => toggleKecamatan(kec)} style={{ width:28, height:28, borderRadius:8, border:`1.5px solid ${kecOpen ? "#c4b5fd" : "#e2e5f0"}`, background: kecOpen ? "#ede9fe" : "#f6f7fb", cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0, color: kecOpen ? "#7c3aed" : "#94a3b8", transition:"all .15s" }}>
                                    {kecOpen ? <ChevronDown size={13}/> : <ChevronRight size={13}/>}
                                  </button>
                                  <IconCircle level="kecamatan" size={32}/>
                                  <div style={{ flex:1, minWidth:0 }}>
                                    <div style={{ fontSize:13, fontWeight:800, color:"#0f172a" }}>{kec.nama_kecamatan}</div>
                                    <div style={{ display:"flex", alignItems:"center", gap:6, marginTop:3, flexWrap:"wrap" }}>
                                      <span className="code-pill">{kec.kode_kec}</span>
                                      {(kec.latitude || kec.longitude) && <span style={{ fontSize:11, color:"#94a3b8", display:"inline-flex", alignItems:"center", gap:3 }}><Navigation size={10}/> {kec.latitude}, {kec.longitude}</span>}
                                    </div>
                                  </div>
                                  <div style={{ display:"flex", alignItems:"center", gap:6, flexShrink:0 }}>
                                    <button onClick={() => openAddKecamatan(kab, kec)} className="icon-btn" title="Edit"><Pencil size={13}/></button>
                                    <button onClick={() => openAddNagari(kab, kec)} style={{ display:"inline-flex", alignItems:"center", gap:4, fontSize:11, fontWeight:700, padding:"5px 11px", borderRadius:8, cursor:"pointer", border:"1.5px solid #c4b5fd", background:"#ede9fe", color:"#7c3aed" }}><Plus size={11}/> Nagari</button>
                                    <button className="icon-btn danger" title="Hapus" onClick={() => deleteKecamatan(kab, kec)}><Trash2 size={12}/></button>
                                  </div>
                                </div>
                                {kecOpen && (
                                  <div style={{ borderTop:"1px solid #f0f2fa" }}>
                                    <div style={{ padding:"10px 16px 6px", display:"flex", alignItems:"center", gap:7 }}>
                                      <Leaf size={12} color="#059669"/>
                                      <span className="section-label badge-nag" style={{ borderRadius:6, padding:"2px 8px" }}>Nagari / Desa</span>
                                      {Array.isArray(nagState.rows) && <span style={{ fontSize:10, fontWeight:800, background:"#d1fae5", color:"#059669", borderRadius:20, padding:"1px 8px" }}>{nagState.rows.length}</span>}
                                    </div>
                                    {nagState.loading && <div style={{ padding:"6px 16px 12px", fontSize:12, color:"#94a3b8" }}>Memuat nagari...</div>}
                                    {!nagState.loading && nagState.error && <div style={{ padding:"6px 16px 12px", fontSize:12, color:"#ef4444" }}>{nagState.error}</div>}
                                    {!nagState.loading && Array.isArray(nagState.rows) && nagState.rows.length === 0 && <div style={{ padding:"6px 16px 12px", fontSize:12, color:"#94a3b8" }}>Belum ada nagari</div>}
                                    {!nagState.loading && Array.isArray(nagState.rows) && nagState.rows.map((nag, nidx) => (
                                      <div key={nag.kode_nag || `${kecId}-n${nidx}`} className="nag-row">
                                        <div style={{ display:"flex", alignItems:"center", gap:10, minWidth:0 }}>
                                          <div className="dot-nag"/>
                                          <div style={{ minWidth:0 }}>
                                            <div style={{ fontSize:13, fontWeight:700, color:"#1e293b", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{nag.nama_nagari}</div>
                                            <div style={{ display:"flex", alignItems:"center", gap:6, marginTop:2 }}>
                                              <span className="code-pill">{nag.kode_nag}</span>
                                              {(nag.latitude || nag.longitude) && <span style={{ fontSize:11, color:"#94a3b8", display:"inline-flex", alignItems:"center", gap:3 }}><Navigation size={10}/> {nag.latitude}, {nag.longitude}</span>}
                                            </div>
                                          </div>
                                        </div>
                                        <div style={{ display:"flex", alignItems:"center", gap:6, flexShrink:0 }}>
                                          <button className="icon-btn" title="Edit" onClick={() => openAddNagari(kab, kec, nag)}><Pencil size={13}/></button>
                                          <button className="icon-btn danger" title="Hapus" onClick={() => deleteNagari(kec, nag)}><Trash2 size={12}/></button>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
