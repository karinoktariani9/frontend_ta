"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/app/(dashboard)/components/DashboardLayout";
import api from "@/lib/axios";
import {
  Home, Map as MapIcon, FileText, Database, Users2,
  UserRound, KeyRound, AlertTriangle, LogOut, Mail, MapPin,
  ShieldCheck, ShieldAlert, Pencil, X, Check,
  Building2, Hash, CreditCard, CalendarDays, BadgeCheck,
} from "lucide-react";

// ─── CSS ──────────────────────────────────────────────────────────────────────
const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap');

  .ak-wrap { font-family:'Plus Jakarta Sans',sans-serif; padding-bottom:40px; }
  .ak-mono { font-family:'JetBrains Mono',monospace; font-size:12.5px; letter-spacing:.02em; }

  /* ── Hero card ── */
  .ak-hero {
    background: linear-gradient(135deg, #0f1f6b 0%, #233897 55%, #1d4ed8 100%);
    border-radius:20px; padding:28px 32px; margin-bottom:16px;
    display:flex; align-items:center; justify-content:space-between;
    flex-wrap:wrap; gap:20px; position:relative; overflow:hidden;
  }
  .ak-hero::before {
    content:''; position:absolute; top:-60px; right:-60px;
    width:220px; height:220px; border-radius:50%;
    background:rgba(255,255,255,.05); pointer-events:none;
  }
  .ak-hero::after {
    content:''; position:absolute; bottom:-40px; right:120px;
    width:140px; height:140px; border-radius:50%;
    background:rgba(255,255,255,.04); pointer-events:none;
  }

  .ak-avatar {
    width:68px; height:68px; border-radius:18px;
    background:rgba(255,255,255,.15); display:flex;
    align-items:center; justify-content:center; flex-shrink:0;
    font-size:26px; font-weight:800; color:#fff;
    border:2px solid rgba(255,255,255,.2);
    letter-spacing:-.5px;
  }

  .ak-hero-name { font-size:22px; font-weight:800; color:#fff; margin:0 0 3px; line-height:1.2; }
  .ak-hero-sub  { font-size:12px; color:rgba(255,255,255,.65); font-weight:500; }

  .ak-badge-aktif    { display:inline-flex; align-items:center; gap:5px; padding:6px 14px; border-radius:99px; font-size:11px; font-weight:700; background:rgba(255,255,255,.15); color:#a5f3fc; border:1px solid rgba(255,255,255,.2); }
  .ak-badge-nonaktif { display:inline-flex; align-items:center; gap:5px; padding:6px 14px; border-radius:99px; font-size:11px; font-weight:700; background:rgba(239,68,68,.2); color:#fca5a5; border:1px solid rgba(239,68,68,.3); }

  .ak-edit-btn {
    display:inline-flex; align-items:center; gap:7px;
    padding:9px 20px; border-radius:10px; font-size:13px; font-weight:700;
    background:#fff; color:#233897; border:none; cursor:pointer;
    transition:all .15s; font-family:'Plus Jakarta Sans',sans-serif;
    box-shadow:0 2px 12px rgba(0,0,0,.15);
  }
  .ak-edit-btn:hover { background:#f0f4ff; transform:translateY(-1px); }

  /* ── Content grid ── */
  .ak-grid { display:grid; grid-template-columns:1fr 1fr; gap:14px; }
  @media(max-width:640px){ .ak-grid { grid-template-columns:1fr; } }

  /* ── Section card ── */
  .ak-card {
    background:#fff; border:1.5px solid #e2e8f0; border-radius:16px;
    overflow:hidden; box-shadow:0 2px 8px rgba(0,0,0,.04);
  }
  .ak-card-full { grid-column:1/-1; }

  .ak-card-header {
    padding:14px 20px; border-bottom:1px solid #f1f5f9;
    display:flex; align-items:center; gap:8px; background:#fafafa;
  }
  .ak-card-header-icon {
    width:30px; height:30px; border-radius:8px; display:flex;
    align-items:center; justify-content:center; flex-shrink:0;
  }
  .ak-card-title { font-size:11px; font-weight:800; text-transform:uppercase;
    letter-spacing:.1em; color:#64748b; }

  .ak-card-body { padding:16px 20px; }

  /* ── Field row ── */
  .ak-field { display:flex; flex-direction:column; gap:4px; }
  .ak-field-label { font-size:10.5px; font-weight:700; text-transform:uppercase; letter-spacing:.08em; color:#94a3b8; }
  .ak-field-value { font-size:13.5px; font-weight:600; color:#0f172a; line-height:1.4; }
  .ak-field-value.muted { color:#64748b; font-weight:400; font-style:italic; font-size:12.5px; }

  .ak-fields-grid { display:grid; grid-template-columns:1fr 1fr; gap:16px 24px; }
  @media(max-width:400px){ .ak-fields-grid { grid-template-columns:1fr; } }

  /* ── Edit form ── */
  .ak-input {
    width:100%; padding:9px 12px; font-size:13px; border-radius:9px;
    border:1.5px solid #e2e8f0; outline:none; color:#0f172a;
    font-family:'Plus Jakarta Sans',sans-serif; background:#fff;
    transition:border-color .15s;
  }
  .ak-input:focus { border-color:#233897; }

  .ak-form-actions {
    display:flex; align-items:center; justify-content:flex-end;
    gap:8px; padding-top:16px; margin-top:16px; border-top:1px solid #f1f5f9;
  }

  .ak-btn-cancel {
    display:inline-flex; align-items:center; gap:6px;
    padding:8px 16px; border-radius:9px; font-size:13px; font-weight:600;
    border:1.5px solid #e2e8f0; background:#fff; color:#64748b; cursor:pointer;
    font-family:'Plus Jakarta Sans',sans-serif; transition:all .15s;
  }
  .ak-btn-cancel:hover { border-color:#94a3b8; color:#334155; }

  .ak-btn-save {
    display:inline-flex; align-items:center; gap:6px;
    padding:8px 20px; border-radius:9px; font-size:13px; font-weight:700;
    border:none; background:#233897; color:#fff; cursor:pointer;
    font-family:'Plus Jakarta Sans',sans-serif; transition:all .15s;
  }
  .ak-btn-save:hover { background:#1a2b73; }
  .ak-btn-save:disabled { background:#93c5fd; cursor:not-allowed; }

  /* ── Alert ── */
  .ak-alert { padding:10px 14px; border-radius:9px; font-size:12.5px; font-weight:600; margin-top:12px; }
  .ak-alert-ok  { background:#f0fdf4; color:#16a34a; border:1px solid #bbf7d0; }
  .ak-alert-err { background:#fef2f2; color:#dc2626; border:1px solid #fecaca; }

  /* ── Role chip ── */
  .ak-role-chip {
    display:inline-flex; align-items:center; gap:6px;
    padding:5px 12px; border-radius:20px; font-size:12px; font-weight:700;
  }
  .ak-role-admin    { background:#eef2ff; color:#233897; }
  .ak-role-operator { background:#f0fdf4; color:#166534; }
  .ak-role-kepala   { background:#fef3c7; color:#92400e; }
  .ak-role-fkdm     { background:#f5f3ff; color:#5b21b6; }
`;

// ─── Helpers ─────────────────────────────────────────────────────────────────
const dash = (v) => (v == null || String(v).trim() === "" ? "-" : String(v).trim());

const initials = (name) => {
  if (!name) return "?";
  return name.trim().split(/\s+/).slice(0, 2).map(w => w[0]).join("").toUpperCase();
};

const roleLabel = {
  admin:   { label: "Administrator",    cls: "ak-role-admin" },
  kabkota: { label: "Kesbangpol Kab/Kota", cls: "ak-role-operator" },
  fkdm:    { label: "FKDM",            cls: "ak-role-fkdm" },
};

const jabatanLabel = (j) => {
  if (!j) return null;
  return j.charAt(0).toUpperCase() + j.slice(1);
};

// ─── Nav builder ─────────────────────────────────────────────────────────────
const buildNavItems = (role, jabatan) => {
  if (role === "admin") return [
    { label:"Dashboard",          icon:Home,      href:"/dashboard-admin" },
    { label:"Persebaran Data",    icon:MapIcon,   href:"/admin/pemetaan" },
    { label:"Laporan",            icon:FileText,  href:"/admin/laporan" },
    { label:"Kelola Data Master", icon:Database,  href:"/admin/master" },
        { label:"Kelola Pengguna",    icon:Users2,    href:"/admin/kelola-pengguna" },
    { label:"Akun",               icon:UserRound, active:true, href:"/akun" },
    { label:"Ganti Password",     icon:KeyRound,  href:"/ganti-password" },
    { label:"Keluar",             icon:LogOut,    onClick: () => { localStorage.removeItem("token"); localStorage.removeItem("user"); document.cookie = "token=; Path=/; Max-Age=0"; window.location.href = "/login?loggedout=1"; } },
  ];
  if (role === "fkdm") return [
    { label:"Dashboard",      icon:Home,      href:"/dashboard-fkdm" },
    { label:"Situasi Daerah", icon:FileText,  href:"/situasi-daerah" },
    { label:"Akun",           icon:UserRound, active:true, href:"/akun" },
    { label:"Ganti Password", icon:KeyRound,  href:"/ganti-password" },
    { label:"Keluar",         icon:LogOut,    onClick: () => { localStorage.removeItem("token"); localStorage.removeItem("user"); document.cookie = "token=; Path=/; Max-Age=0"; window.location.href = "/login?loggedout=1"; } },
  ];
  // kabkota
  return [
    { label:"Dashboard",       icon:Home,      href:"/dashboard" },
    { label:"Potensi Konflik", icon:FileText,  href:"/potensi-konflik" },
    { label:"Akun",            icon:UserRound, active:true, href:"/akun" },
    { label:"Ganti Password",  icon:KeyRound,  href:"/ganti-password" },
    { label:"Keluar",          icon:LogOut,    onClick: () => { localStorage.removeItem("token"); localStorage.removeItem("user"); document.cookie = "token=; Path=/; Max-Age=0"; window.location.href = "/login?loggedout=1"; } },
  ];
};

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function AkunPage() {
  const router = useRouter();

  const [user,    setUser]    = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving,  setSaving]  = useState(false);
  const [message, setMessage] = useState({ text:"", ok:true });

  const [form, setForm] = useState({ nama:"", email:"" });

  useEffect(() => {
    api.get("/api/auth/me", { validateStatus:()=>true }).then(res => {
      if (res.status === 401) { router.push("/login"); return; }
      if (res.status >= 200 && res.status < 300) {
        const u = res.data?.data || {};
        setUser(u);
        setForm({ nama: u.nama || u.name || "", email: u.email || "", no_hp: u.no_hp || "" });
      }
    }).finally(() => setLoading(false));
  }, [router]);

  const navItems = useMemo(() => {
    if (!user) return [];
    return buildNavItems(user.role, user.jabatan);
  }, [user]);

  const handleChange = (e) => {
    setForm(p => ({ ...p, [e.target.name]: e.target.value }));
    setMessage({ text:"", ok:true });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true); setMessage({ text:"", ok:true });
    try {
      const resp = await api.put("/api/auth/profile",
        { name: form.nama, email: form.email, no_hp: form.no_hp },
        { validateStatus:()=>true }
      );
      if (resp.status >= 200 && resp.status < 300) {
        const u = resp.data?.data || {};
        setUser(prev => ({ ...prev, ...u }));
        setForm({ nama: u.nama || u.name || form.nama, email: u.email || form.email, no_hp: u.no_hp || form.no_hp });
        setMessage({ text:"Profil berhasil diperbarui.", ok:true });
        setEditing(false);
      } else {
        setMessage({ text: resp.data?.message || "Gagal menyimpan.", ok:false });
      }
    } catch(err) {
      setMessage({ text: err.message || "Terjadi kesalahan.", ok:false });
    } finally { setSaving(false); }
  };

  const cancelEdit = () => {
    setEditing(false);
    setMessage({ text:"", ok:true });
    setForm({ nama: user?.nama || user?.name || "", email: user?.email || "", no_hp: user?.no_hp || "" });
  };

  const role    = user?.role || "";
  const jabatan = user?.jabatan || "";
  const isAktif = user?.status_akun !== false;
  const rl      = roleLabel[role] || { label: role, cls:"ak-role-operator" };

  const tanggalDaftar = user?.tanggal_terdaftar || user?.created_at
    ? new Date(user.tanggal_terdaftar || user.created_at).toLocaleDateString("id-ID",{day:"2-digit",month:"long",year:"numeric"})
    : "-";

  const displayName = form.nama || user?.nama || user?.name || "—";
  const displayRegion = user?.region || user?.kabupaten?.nama_kabkota || (role==="admin" ? "Provinsi Sumatera Barat" : "—");

  return (
    <>
      <style>{CSS}</style>
      <DashboardLayout
        logoSrc="/logo-sumbar.png" logoAlt="Logo Kesbangpol Sumbar"
        organization="Badan Kesbangpol" subOrganization="Provinsi Sumatera Barat"
        navItems={navItems}
        userName={displayName}
        userRegion={displayRegion}
        headerTitle="Akun Saya"
      >
        <div className="ak-wrap">

          {/* ── Hero ── */}
          <div className="ak-hero">
            <div style={{ display:"flex", alignItems:"center", gap:18 }}>
              <div className="ak-avatar">{initials(displayName)}</div>
              <div>
                <div className="ak-hero-name">{displayName}</div>
                <div className="ak-hero-sub">
                  {jabatanLabel(jabatan) || rl.label} · {displayRegion}
                </div>
                <div style={{ marginTop:8 }}>
                  {isAktif
                    ? <span className="ak-badge-aktif"><ShieldCheck size={11}/> Akun Aktif</span>
                    : <span className="ak-badge-nonaktif"><ShieldAlert size={11}/> Akun Nonaktif</span>
                  }
                </div>
              </div>
            </div>
            {!editing && (
              <button className="ak-edit-btn" onClick={() => { setEditing(true); setMessage({text:"",ok:true}); }}>
                <Pencil size={14}/> Edit Profil
              </button>
            )}
          </div>

          {/* ── Alert ── */}
          {message.text && (
            <div className={`ak-alert ${message.ok ? "ak-alert-ok" : "ak-alert-err"}`} style={{marginBottom:14}}>
              {message.text}
            </div>
          )}

          {/* ── Grid ── */}
          <div className="ak-grid">

            {/* Identitas */}
            <div className="ak-card">
              <div className="ak-card-header">
                <div className="ak-card-header-icon" style={{background:"#eef2ff"}}>
                  <UserRound size={15} color="#233897"/>
                </div>
                <span className="ak-card-title">Identitas</span>
              </div>
              <div className="ak-card-body">
                <form onSubmit={handleSave}>
                  <div className="ak-fields-grid">

                    {/* Nama */}
                    <div className="ak-field" style={{gridColumn:"1/-1"}}>
                      <div className="ak-field-label">Nama Lengkap</div>
                      {editing ? (
                        <input className="ak-input" name="nama" value={form.nama} onChange={handleChange} placeholder="Nama lengkap" />
                      ) : (
                        <div className="ak-field-value">{dash(displayName)}</div>
                      )}
                    </div>

                    {/* NIK */}
                    <div className="ak-field">
                      <div className="ak-field-label">NIK</div>
                      <div className="ak-field-value ak-mono">{dash(user?.nik)}</div>
                    </div>

                    {/* NIP (semua role kecuali fkdm) */}
                    {role !== "fkdm" && (
                      <div className="ak-field">
                        <div className="ak-field-label">NIP</div>
                        <div className="ak-field-value ak-mono">{dash(user?.nip)}</div>
                      </div>
                    )}

                    {/* Wilayah */}
                    <div className="ak-field" style={role==="fkdm"?{gridColumn:"2"}:{}}>
                      <div className="ak-field-label">Wilayah</div>
                      <div className="ak-field-value" style={{display:"flex",alignItems:"center",gap:5}}>
                        <MapPin size={13} color="#94a3b8" style={{flexShrink:0}}/>
                        {dash(displayRegion)}
                      </div>
                    </div>
                  </div>

                  {editing && (
                    <div className="ak-form-actions">
                      <button type="button" className="ak-btn-cancel" onClick={cancelEdit}>
                        <X size={13}/> Batal
                      </button>
                      <button type="submit" className="ak-btn-save" disabled={saving}>
                        <Check size={13}/> {saving ? "Menyimpan…" : "Simpan"}
                      </button>
                    </div>
                  )}
                </form>
              </div>
            </div>

            {/* Kontak */}
            <div className="ak-card">
              <div className="ak-card-header">
                <div className="ak-card-header-icon" style={{background:"#f0fdf4"}}>
                  <Mail size={15} color="#16a34a"/>
                </div>
                <span className="ak-card-title">Kontak</span>
              </div>
              <div className="ak-card-body">
                <div className="ak-fields-grid" style={{gridTemplateColumns:"1fr"}}>
                  <div className="ak-field">
                    <div className="ak-field-label">Email</div>
                    {editing ? (
                      <input className="ak-input" name="email" type="email" value={form.email} onChange={handleChange} placeholder="alamat@email.com" />
                    ) : (
                      <div className="ak-field-value">{dash(form.email)}</div>
                    )}
                  </div>
                  <div className="ak-field">
                    <div className="ak-field-label">Nomor HP</div>
                    {editing ? (<input className="ak-input" name="no_hp" type="tel" value={form.no_hp} onChange={handleChange} placeholder="08xxxxxxxxxx" maxLength={15} />) : (<div className={`ak-field-value${!form.no_hp && !user?.no_hp ? " muted" : ""}`}>{dash(form.no_hp || user?.no_hp)}</div>)}
                  </div>
                </div>
              </div>
            </div>

            {/* Akses & Info */}
            <div className="ak-card ak-card-full">
              <div className="ak-card-header">
                <div className="ak-card-header-icon" style={{background:"#fef3c7"}}>
                  <BadgeCheck size={15} color="#d97706"/>
                </div>
                <span className="ak-card-title">Akses &amp; Info</span>
              </div>
              <div className="ak-card-body">
                <div className="ak-fields-grid">
                  <div className="ak-field">
                    <div className="ak-field-label">Role</div>
                    <div><span className={`ak-role-chip ${rl.cls}`}>{rl.label}</span></div>
                  </div>
                  {jabatan && (
                    <div className="ak-field">
                      <div className="ak-field-label">Jabatan</div>
                      <div className="ak-field-value">{jabatanLabel(jabatan)}</div>
                    </div>
                  )}
                  <div className="ak-field">
                    <div className="ak-field-label">Instansi</div>
                    <div className="ak-field-value" style={{display:"flex",alignItems:"center",gap:5}}>
                      <Building2 size={13} color="#94a3b8" style={{flexShrink:0}}/>
                      Badan Kesbangpol Provinsi Sumatera Barat
                    </div>
                  </div>
                  <div className="ak-field">
                    <div className="ak-field-label">Terdaftar Sejak</div>
                    <div className="ak-field-value" style={{display:"flex",alignItems:"center",gap:5}}>
                      <CalendarDays size={13} color="#94a3b8" style={{flexShrink:0}}/>
                      {tanggalDaftar}
                    </div>
                  </div>
                </div>
              </div>
            </div>

          </div>{/* end grid */}
        </div>
      </DashboardLayout>
    </>
  );
}