"use client";
import ConfirmModal from '../../(dashboard)/components/ConfirmModal';
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { useEffect, useMemo, useState } from "react";
import { useAutoRefresh } from "@/lib/useSocket";
import { useRouter } from "next/navigation";
import api from "@/lib/axios";
import DashboardLayout from "@/app/(dashboard)/components/DashboardLayout";
import {
  Home, Map as MapIcon, FileText, Users2, UserRound, KeyRound,
  AlertTriangle, LogOut, Search, Plus, Edit2, X, Check, ChevronLeft,
  ChevronRight, Tag, Database, PowerOff, Power,
} from "lucide-react";

const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap');
  .kat-wrap { font-family:'Plus Jakarta Sans',sans-serif; padding-bottom:32px; }
  .kat-mono { font-family:'JetBrains Mono',monospace; }

  .kat-back-btn { display:inline-flex; align-items:center; gap:7px; padding:8px 14px; margin-bottom:18px; background:#fff; border:1.5px solid #e2e8f0; border-radius:10px; cursor:pointer; font-size:13px; font-weight:600; color:#475569; font-family:'Plus Jakarta Sans',sans-serif; transition:all .15s; }
  .kat-back-btn:hover { border-color:#233897; color:#233897; background:#f8fafc; }

  .kat-toolbar { display:flex; align-items:center; gap:10px; margin-bottom:16px; }
  .kat-search { display:flex; align-items:center; background:#fff; border:1.5px solid #e2e8f0; border-radius:10px; overflow:hidden; flex:1; transition:border-color .15s, box-shadow .15s; }
  .kat-search input { flex:1; border:none; outline:none; padding:9px 14px; font-size:13px; font-family:'Plus Jakarta Sans',sans-serif; color:#334155; background:transparent; }
  .kat-search-icon { padding:0 12px; color:#94a3b8; display:flex; align-items:center; }
  .kat-search:focus-within { border-color:#233897; box-shadow:0 0 0 3px rgba(35,56,151,.08); }

  .kat-btn { display:inline-flex; align-items:center; gap:6px; padding:8px 16px; border-radius:10px; font-size:13px; font-weight:700; cursor:pointer; border:none; font-family:'Plus Jakarta Sans',sans-serif; transition:all .15s; white-space:nowrap; }
  .kat-btn-primary { background:#233897; color:#fff; }
  .kat-btn-primary:hover { background:#1a2a70; }
  .kat-btn-ghost { background:#fff; color:#475569; border:1.5px solid #e2e8f0; }
  .kat-btn-ghost:hover { border-color:#94a3b8; color:#1e293b; background:#f8fafc; }
  .kat-btn-danger { background:#fef2f2; color:#ef4444; border:1.5px solid #fecaca; }
  .kat-btn-danger:hover { background:#fee2e2; border-color:#ef4444; }
  .kat-btn-success { background:#f0fdf4; color:#16a34a; border:1.5px solid #bbf7d0; }
  .kat-btn-success:hover { background:#dcfce7; border-color:#16a34a; }
  .kat-btn-sm { padding:5px 10px; font-size:12px; border-radius:7px; }
  .kat-btn-icon { width:32px; height:32px; padding:0; justify-content:center; }

  .kat-table-card { background:#fff; border:1.5px solid #e2e8f0; border-radius:14px; overflow:hidden; box-shadow:0 2px 10px rgba(0,0,0,.05); }
  .kat-table { width:100%; border-collapse:collapse; font-size:13px; }
  .kat-table thead tr { background:#233897; }
  .kat-table th { padding:11px 16px; text-align:left; font-size:10px; font-weight:700; text-transform:uppercase; letter-spacing:.1em; color:rgba(255,255,255,.8); border:none; }
  .kat-table th:last-child { text-align:center; }
  .kat-table td { padding:11px 16px; border-bottom:1px solid #f1f5f9; color:#334155; vertical-align:middle; }
  .kat-table tbody tr:last-child td { border-bottom:none; }
  .kat-table tbody tr:hover td { background:#f8fafc; }
  .kat-table tbody tr.row-inactive td { background:#fafafa; opacity:.7; }
  .kat-table td:last-child { text-align:center; }

  .kat-jenis-badge { display:inline-flex; align-items:center; gap:5px; font-size:11px; font-weight:700; padding:3px 10px; border-radius:20px; }
  .kat-jenis-pk { background:#fef3c7; color:#d97706; }
  .kat-jenis-sd { background:#eff6ff; color:#3b82f6; }
  .kat-status-badge { display:inline-flex; align-items:center; gap:4px; font-size:11px; font-weight:700; padding:3px 10px; border-radius:20px; }
  .kat-status-aktif { background:#f0fdf4; color:#16a34a; }
  .kat-status-nonaktif { background:#f1f5f9; color:#94a3b8; }

  .kat-empty { padding:48px 24px; text-align:center; color:#94a3b8; }
  .kat-empty-icon { width:48px; height:48px; background:#f1f5f9; border-radius:12px; display:flex; align-items:center; justify-content:center; margin:0 auto 12px; }

  .kat-pagination { display:flex; align-items:center; justify-content:space-between; padding:12px 16px; border-top:1px solid #f1f5f9; }
  .kat-page-info { font-size:12px; color:#94a3b8; font-weight:500; }
  .kat-page-btns { display:flex; gap:6px; align-items:center; }
  .kat-page-btn { width:32px; height:32px; border-radius:8px; display:flex; align-items:center; justify-content:center; border:1.5px solid #e2e8f0; background:#fff; color:#475569; cursor:pointer; font-size:12px; font-weight:600; transition:all .15s; }
  .kat-page-btn:hover:not(:disabled) { border-color:#233897; color:#233897; }
  .kat-page-btn:disabled { opacity:.4; cursor:not-allowed; }
  .kat-page-btn.active { background:#233897; border-color:#233897; color:#fff; }

  .kat-modal-backdrop { position:fixed; inset:0; background:rgba(15,23,42,.45); z-index:1060; display:flex; align-items:center; justify-content:center; padding:16px; }
  .kat-modal { background:#fff; border-radius:16px; width:100%; max-width:480px; box-shadow:0 24px 60px rgba(0,0,0,.2); overflow:hidden; }
  .kat-modal-header { padding:18px 20px; border-bottom:1px solid #f1f5f9; display:flex; align-items:center; justify-content:space-between; }
  .kat-modal-title { font-size:16px; font-weight:800; color:#0f172a; }
  .kat-modal-body { padding:20px; display:flex; flex-direction:column; gap:16px; }
  .kat-modal-footer { padding:16px 20px; border-top:1px solid #f1f5f9; display:flex; justify-content:space-between; align-items:center; gap:8px; }
  .kat-modal-footer-right { display:flex; gap:8px; }
  .kat-field label { display:block; font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:.07em; color:#64748b; margin-bottom:6px; }
  .kat-field input, .kat-field select { width:100%; padding:9px 12px; border-radius:9px; border:1.5px solid #e2e8f0; font-size:13px; font-family:'Plus Jakarta Sans',sans-serif; color:#334155; outline:none; transition:border-color .15s; background:#fff; box-sizing:border-box; }
  .kat-field input:focus, .kat-field select:focus { border-color:#233897; }
  .kat-field .hint { font-size:11px; color:#94a3b8; margin-top:5px; }

  .kat-divider { height:1px; background:#f1f5f9; margin:0 -20px; }

  @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.5} }
`;

const JENIS_OPTIONS = [
  { value: "potensi_konflik", label: "Jenis Potensi Konflik", cls: "kat-jenis-pk" },
  { value: "situasi_daerah",  label: "Klasifikasi Daerah",   cls: "kat-jenis-sd" },
];

const JenisBadge = ({ val }) => {
  const opt = JENIS_OPTIONS.find(o => o.value === val);
  if (!opt) return <span style={{ color:"#94a3b8", fontSize:12 }}>{val || "-"}</span>;
  return <span className={`kat-jenis-badge ${opt.cls}`}><Tag size={10}/>{opt.label}</span>;
};

const StatusBadge = ({ aktif }) => aktif
  ? <span className="kat-status-badge kat-status-aktif"><Power size={9}/>Aktif</span>
  : <span className="kat-status-badge kat-status-nonaktif"><PowerOff size={9}/>Nonaktif</span>;

export default function KelolaKategoriPage() {
  const router = useRouter();
  const [userName,   setUserName]   = useState("Admin");
  const [confirmModal, setConfirmModal] = useState({ open: false, title: "", message: "", onConfirm: null, confirmText: "Ya, Lanjutkan", confirmColor: "#dc2626" });
  const [userRegion, setUserRegion] = useState("Provinsi Sumatera Barat");
  const [rows,       setRows]       = useState([]);
  const [page,       setPage]       = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total,      setTotal]      = useState(0);
  const [loading,    setLoading]    = useState(true);
  const [error,      setError]      = useState("");
  const [searchText, setSearchText] = useState("");
  const [searchDeb,  setSearchDeb]  = useState("");
  const pageSize = 10;

  const [addOpen,    setAddOpen]    = useState(false);
  const [saving,     setSaving]     = useState(false);
  const [form,       setForm]       = useState({ nama_kategori: "", jenis_kategori: "" });
  const [editOpen,   setEditOpen]   = useState(false);
  const [editSaving, setEditSaving] = useState(false);
  const [togglingId, setTogglingId] = useState(null);
  const [editForm,   setEditForm]   = useState({ category_id: "", nama_kategori: "", jenis_kategori: "", is_active: true });

  const navItems = useMemo(() => ([
    { label:"Dashboard",          icon:Home,      href:"/dashboard-admin" },
    { label:"Persebaran Data",    icon:MapIcon,   href:"/admin/pemetaan" },
    { label:"Laporan",            icon:FileText,  href:"/admin/laporan" },
    { label:"Kelola Data Master", icon:Database,  href:"/admin/master", active:true },
    { label:"Kelola Pengguna",    icon:Users2,    href:"/admin/kelola-pengguna" },
    { label:"Akun",               icon:UserRound, href:"/akun" },
    { label:"Ganti Password",     icon:KeyRound,  href:"/ganti-password" },
    { label:"Keluar",             icon:LogOut,    onClick: () => { localStorage.removeItem("token"); localStorage.removeItem("user"); document.cookie = "token=; Path=/; Max-Age=0"; window.location.href = "/login?loggedout=1"; } },
  ]), []);

  useEffect(() => {
    const t = setTimeout(() => setSearchDeb(searchText.trim()), 400);
    return () => clearTimeout(t);
  }, [searchText]);

  const fetchList = async (pg = 1) => {
    setLoading(true); setError("");
    try {
      const resp = await api.get("/api/categories/admin", {
        params: { page: pg, limit: pageSize, search: searchDeb || undefined },
        validateStatus: () => true,
      });
      if (resp.status === 401) { router.push("/login"); return; }
      if (resp.status >= 200 && resp.status < 300) {
        setRows(Array.isArray(resp.data?.data) ? resp.data.data : []);
        const p = resp.data?.pagination;
        setPage(p?.page || pg);
        setTotalPages(p?.totalPages || 1);
        setTotal(p?.total || 0);
      } else {
        setError(resp.data?.message || "Gagal memuat data");
        setRows([]);
      }
    } catch (e) {
      setError(e.message || "Terjadi kesalahan");
      setRows([]);
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchList(1); }, [searchDeb]);
  useEffect(() => {
    api.get("/api/auth/me", { validateStatus: () => true }).then(me => {
      const u = me.data?.data || null;
      if (u?.role !== 'admin') { router.push('/login'); return; }
      if (me.status === 401) { router.push("/login"); return; }
      const userData = me.data?.data || {};
      setUserName(userData.nama || userData.name || "Admin");
      setUserRegion(userData.region || "Provinsi Sumatera Barat");
    });
  }, [router]);

  useAutoRefresh(fetchList, ['laporan_pk_baru', 'laporan_updated', 'laporan_deleted']);

  const saveAdd = async () => {
    if (!form.nama_kategori.trim()) { toast.error("Nama kategori wajib diisi"); return; }
    if (!form.jenis_kategori) { toast.error("Pilih jenis kategori"); return; }
    try {
      setSaving(true);
      const resp = await api.post("/api/categories/admin",
        { nama_kategori: form.nama_kategori, jenis_kategori: form.jenis_kategori },
        { validateStatus: () => true }
      );
      if (resp.status >= 200 && resp.status < 300) {
        setAddOpen(false);
        setForm({ nama_kategori: "", jenis_kategori: "" });
        toast.success("Kategori berhasil ditambahkan");
        fetchList(1);
      } else {
        toast.error(resp.data?.message || "Gagal menyimpan");
      }
    } catch (e) { toast.error(e.message || "Gagal menyimpan"); }
    finally { setSaving(false); }
  };

  const saveEdit = async () => {
    if (!editForm.nama_kategori?.trim()) { toast.error("Nama kategori wajib diisi"); return; }
    try {
      setEditSaving(true);
      const resp = await api.put(`/api/categories/admin/${editForm.category_id}`,
        { nama_kategori: editForm.nama_kategori, jenis_kategori: editForm.jenis_kategori },
        { validateStatus: () => true }
      );
      if (resp.status >= 200 && resp.status < 300) {
        setEditOpen(false);
        toast.success("Kategori berhasil diperbarui");
        fetchList(page);
      } else {
        toast.error(resp.data?.message || "Gagal memperbarui");
      }
    } catch (e) { toast.error(e.message || "Gagal memperbarui"); }
    finally { setEditSaving(false); }
  };

  const toggleActive = async (row, fromModal = false) => {
    const isAktif = row.is_active;
    const aksi = isAktif ? "nonaktifkan" : "aktifkan";
    showConfirm({
      title: isAktif ? "Nonaktifkan Kategori" : "Aktifkan Kategori",
      message: isAktif
        ? `Kategori "${row.nama_kategori}" akan dinonaktifkan dan tidak muncul di form laporan baru. Laporan yang sudah ada tidak terpengaruh.`
        : `Kategori "${row.nama_kategori}" akan diaktifkan kembali dan muncul di form laporan.`,
      confirmText: isAktif ? "Ya, Nonaktifkan" : "Ya, Aktifkan",
      confirmColor: isAktif ? "#dc2626" : "#16a34a",
      onConfirm: async () => {
        try {
          setTogglingId(row.category_id || row.id);
          const catId = row.category_id || row.id;
          const jenisKat = row.jenis_kategori;
          let resp;
          if (isAktif) {
            // DELETE — axios delete config ada di arg ke-2
            resp = await api.delete(`/api/categories/admin/${catId}`, {
              params: { jenis_kategori: jenisKat },
              validateStatus: () => true,
            });
          } else {
            // PATCH — axios patch: arg ke-2 adalah body, arg ke-3 adalah config
            resp = await api.patch(`/api/categories/admin/${catId}/restore`, null, {
              params: { jenis_kategori: jenisKat },
              validateStatus: () => true,
            });
          }
          if (resp.status >= 200 && resp.status < 300) {
            toast.success(isAktif ? "Kategori berhasil dinonaktifkan" : "Kategori berhasil diaktifkan kembali");
            if (fromModal) setEditOpen(false);
            fetchList(page);
          } else {
            toast.error(resp.data?.message || `Gagal ${aksi} kategori`);
          }
        } catch (e) {
          toast.error(e?.response?.data?.message || e.message || `Gagal ${aksi} kategori`);
        } finally { setTogglingId(null); }
      }
    });
  };

  const showConfirm = ({ title, message, onConfirm, confirmText = "Ya, Lanjutkan", confirmColor = "#dc2626" }) => {
    setConfirmModal({ open: true, title, message, onConfirm: () => { setConfirmModal(m => ({...m, open: false})); onConfirm(); }, confirmColor, confirmText });
  };

  return (
    <>
      <style>{CSS}</style>
      <DashboardLayout
        logoSrc="/logo-sumbar.png" logoAlt="Logo Kesbangpol Sumbar"
        organization="Badan Kesbangpol" subOrganization="Provinsi Sumatera Barat"
        navItems={navItems} userName={userName} userRegion={userRegion}
        headerTitle="Kelola Data Master"
      >
        <div className="kat-wrap">

          <button className="kat-back-btn" onClick={() => router.push("/admin/master")}>
            <ChevronLeft size={15}/> Kembali ke Data Master
          </button>

          <div className="kat-toolbar">
            <div className="kat-search">
              <span className="kat-search-icon"><Search size={15}/></span>
              <input
                placeholder="Cari nama kategori..."
                value={searchText}
                onChange={e => setSearchText(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter") fetchList(1); }}
              />
              {searchText && (
                <button
                  style={{ background:"none", border:"none", cursor:"pointer", padding:"0 10px", color:"#94a3b8", display:"flex", alignItems:"center" }}
                  onClick={() => { setSearchText(""); setSearchDeb(""); }}>
                  <X size={13}/>
                </button>
              )}
            </div>
            <button className="kat-btn kat-btn-primary"
              onClick={() => { setForm({ nama_kategori: "", jenis_kategori: "" }); setAddOpen(true); }}>
              <Plus size={14}/> Tambah Kategori
            </button>
          </div>

          <div className="kat-table-card">
            {error && (
              <div style={{ padding:"12px 16px", background:"#fef2f2", borderBottom:"1px solid #fecaca", fontSize:13, color:"#ef4444" }}>
                {error}
              </div>
            )}
            <table className="kat-table">
              <thead>
                <tr>
                  <th style={{ width:50 }}>#</th>
                  <th>Nama Kategori</th>
                  <th>Jenis</th>
                  <th>Status</th>
                  <th style={{ width:80 }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  [...Array(5)].map((_, i) => (
                    <tr key={i}>
                      {[50, 200, 180, 100, 60].map((w, j) => (
                        <td key={j}>
                          <div style={{ height:14, borderRadius:4, background:"#f1f5f9", width:w, animation:"pulse 1.5s infinite" }}/>
                        </td>
                      ))}
                    </tr>
                  ))
                ) : rows.length === 0 ? (
                  <tr>
                    <td colSpan={5}>
                      <div className="kat-empty">
                        <div className="kat-empty-icon"><Tag size={22} color="#94a3b8"/></div>
                        <div style={{ fontWeight:600, color:"#475569", marginBottom:4 }}>Belum ada kategori</div>
                        <div style={{ fontSize:12 }}>Tambah kategori untuk mulai menggunakannya</div>
                      </div>
                    </td>
                  </tr>
                ) : rows.map((r, idx) => (
                  <tr key={r.category_id || r.id} className={r.is_active === false ? "row-inactive" : ""}>
                    <td className="kat-mono" style={{ color:"#94a3b8", fontSize:12 }}>{(page - 1) * pageSize + idx + 1}</td>
                    <td style={{ fontWeight:600, color: r.is_active === false ? "#94a3b8" : "#334155" }}>{r.nama_kategori}</td>
                    <td><JenisBadge val={r.jenis_kategori}/></td>
                    <td><StatusBadge aktif={r.is_active !== false}/></td>
                    <td>
                      <div style={{ display:"flex", gap:6, justifyContent:"center" }}>
                        <button className="kat-btn kat-btn-ghost kat-btn-sm kat-btn-icon" title="Ubah"
                          onClick={() => {
                            setEditForm({
                              category_id: r.category_id || r.id,
                              nama_kategori: r.nama_kategori || "",
                              jenis_kategori: r.jenis_kategori || "",
                              is_active: r.is_active !== false,
                            });
                            setEditOpen(true);
                          }}>
                          <Edit2 size={13}/>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {!loading && rows.length > 0 && (
              <div className="kat-pagination">
                <span className="kat-page-info">Halaman {page} dari {totalPages} &nbsp;·&nbsp; {total} kategori</span>
                <div className="kat-page-btns">
                  <button className="kat-page-btn" disabled={page <= 1 || loading} onClick={() => fetchList(page - 1)}>
                    <ChevronLeft size={14}/>
                  </button>
                  {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                    const p = totalPages <= 5 ? i + 1 : page <= 3 ? i + 1 : page + i - 2;
                    if (p < 1 || p > totalPages) return null;
                    return (
                      <button key={p} className={`kat-page-btn${p === page ? " active" : ""}`}
                        onClick={() => p !== page && fetchList(p)}>{p}</button>
                    );
                  })}
                  <button className="kat-page-btn" disabled={page >= totalPages || loading} onClick={() => fetchList(page + 1)}>
                    <ChevronRight size={14}/>
                  </button>
                </div>
              </div>
            )}
          </div>

        </div>

        {/* Modal Tambah */}
        {addOpen && (
          <div className="kat-modal-backdrop" onClick={() => setAddOpen(false)}>
            <div className="kat-modal" onClick={e => e.stopPropagation()}>
              <div className="kat-modal-header">
                <span className="kat-modal-title">Tambah Kategori</span>
                <button className="kat-btn kat-btn-ghost kat-btn-sm kat-btn-icon" onClick={() => setAddOpen(false)}><X size={14}/></button>
              </div>
              <div className="kat-modal-body">
                <div className="kat-field">
                  <label>Nama Kategori</label>
                  <input placeholder="cth: SARA" value={form.nama_kategori}
                    onChange={e => setForm({ ...form, nama_kategori: e.target.value })}
                    onKeyDown={e => { if (e.key === "Enter") saveAdd(); }}/>
                </div>
                <div className="kat-field">
                  <label>Jenis Kategori</label>
                  <select value={form.jenis_kategori} onChange={e => setForm({ ...form, jenis_kategori: e.target.value })}>
                    <option value="">Pilih jenis</option>
                    {JENIS_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                  <div className="hint">Jenis kategori tidak dapat diubah setelah disimpan.</div>
                </div>
              </div>
              <div className="kat-modal-footer">
                <div/>
                <div className="kat-modal-footer-right">
                  <button className="kat-btn kat-btn-ghost" onClick={() => setAddOpen(false)}>Batal</button>
                  <button className="kat-btn kat-btn-primary" disabled={saving} onClick={saveAdd}>
                    {saving ? "Menyimpan…" : <><Check size={13}/> Simpan</>}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Modal Edit */}
        {editOpen && (
          <div className="kat-modal-backdrop" onClick={() => setEditOpen(false)}>
            <div className="kat-modal" onClick={e => e.stopPropagation()}>
              <div className="kat-modal-header">
                <span className="kat-modal-title">Ubah Kategori</span>
                <button className="kat-btn kat-btn-ghost kat-btn-sm kat-btn-icon" onClick={() => setEditOpen(false)}><X size={14}/></button>
              </div>
              <div className="kat-modal-body">
                <div className="kat-field">
                  <label>Nama Kategori</label>
                  <input value={editForm.nama_kategori}
                    onChange={e => setEditForm({ ...editForm, nama_kategori: e.target.value })}
                    onKeyDown={e => { if (e.key === "Enter") saveEdit(); }}/>
                </div>
                <div className="kat-field">
                  <label>Jenis Kategori</label>
                  <select value={editForm.jenis_kategori} disabled style={{ opacity:.6, cursor:"not-allowed" }}>
                    {JENIS_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                  <div className="hint">Jenis kategori tidak dapat diubah.</div>
                </div>

                {/* Info status saat ini */}
                <div style={{ display:"flex", alignItems:"center", gap:8, padding:"10px 14px", borderRadius:10, background: editForm.is_active ? "#f0fdf4" : "#f8fafc", border: `1.5px solid ${editForm.is_active ? "#bbf7d0" : "#e2e8f0"}` }}>
                  <StatusBadge aktif={editForm.is_active}/>
                  <span style={{ fontSize:12, color:"#64748b" }}>
                    {editForm.is_active ? "Kategori ini aktif dan muncul di form laporan." : "Kategori ini nonaktif dan tidak muncul di form laporan baru."}
                  </span>
                </div>
              </div>

              <div className="kat-modal-footer">
                {/* Tombol toggle aktif/nonaktif di kiri */}
                <button
                  className={`kat-btn kat-btn-sm ${editForm.is_active ? "kat-btn-danger" : "kat-btn-success"}`}
                  disabled={togglingId === editForm.category_id}
                  onClick={() => toggleActive(editForm, true)}>
                  {editForm.is_active
                    ? <><PowerOff size={13}/> Nonaktifkan</>
                    : <><Power size={13}/> Aktifkan Kembali</>
                  }
                </button>
                <div className="kat-modal-footer-right">
                  <button className="kat-btn kat-btn-ghost" onClick={() => setEditOpen(false)}>Batal</button>
                  <button className="kat-btn kat-btn-primary" disabled={editSaving} onClick={saveEdit}>
                    {editSaving ? "Menyimpan…" : <><Check size={13}/> Simpan</>}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

      </DashboardLayout>
      <ToastContainer position="top-right" autoClose={3000} />
      <ConfirmModal
        open={confirmModal.open}
        title={confirmModal.title}
        message={confirmModal.message}
        onConfirm={confirmModal.onConfirm}
        confirmText={confirmModal.confirmText}
        confirmColor={confirmModal.confirmColor}
        onCancel={() => setConfirmModal(m => ({...m, open: false}))}
      />
    </>
  );
}