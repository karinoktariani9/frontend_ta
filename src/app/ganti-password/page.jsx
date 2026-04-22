"use client";
import { Suspense } from "react";
import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import api from "@/lib/axios";
import {
  Home, FileText, UserRound, KeyRound, LogOut,
  MapPin, Database, Users2, Eye, EyeOff, Check, X, AlertTriangle } from "lucide-react";
import DashboardLayout from "@/app/(dashboard)/components/DashboardLayout";

// ─── CSS ──────────────────────────────────────────────────────────────────────
const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');

  .gp-wrap { font-family:'Plus Jakarta Sans',sans-serif; display:flex; align-items:flex-start; justify-content:center; padding-bottom:40px; }

  .gp-card {
    background:#fff; border:1.5px solid #e2e8f0; border-radius:20px;
    width:100%; max-width:480px;
    box-shadow:0 4px 24px rgba(35,56,151,.08); overflow:hidden;
  }

  /* top accent bar */
  .gp-card-top {
    background:linear-gradient(135deg,#0f1f6b 0%,#233897 55%,#1d4ed8 100%);
    padding:28px 32px 24px;
  }
  .gp-card-top h2 { font-size:19px; font-weight:800; color:#fff; margin:0 0 4px; }
  .gp-card-top p  { font-size:12px; color:rgba(255,255,255,.65); margin:0; }

  .gp-card-body { padding:28px 32px; display:flex; flex-direction:column; gap:18px; }

  /* field */
  .gp-field { display:flex; flex-direction:column; gap:5px; }
  .gp-field label { font-size:11.5px; font-weight:700; text-transform:uppercase; letter-spacing:.08em; color:#64748b; }
  .gp-input-wrap { position:relative; }
  .gp-input {
    width:100%; padding:10px 42px 10px 14px; font-size:13.5px;
    border:1.5px solid #e2e8f0; border-radius:10px; outline:none;
    color:#0f172a; background:#fff; font-family:'Plus Jakarta Sans',sans-serif;
    transition:border-color .15s, box-shadow .15s;
  }
  .gp-input:focus { border-color:#233897; box-shadow:0 0 0 3px rgba(35,56,151,.1); }
  .gp-input.err   { border-color:#ef4444; }
  .gp-input.ok    { border-color:#22c55e; }
  .gp-eye {
    position:absolute; right:13px; top:50%; transform:translateY(-50%);
    cursor:pointer; color:#94a3b8; border:none; background:none;
    display:flex; align-items:center; padding:0;
    transition:color .15s;
  }
  .gp-eye:hover { color:#475569; }

  /* strength bar */
  .gp-strength { margin-top:6px; }
  .gp-strength-bar { display:flex; gap:3px; margin-bottom:5px; }
  .gp-strength-seg { flex:1; height:3px; border-radius:99px; background:#e2e8f0; transition:background .2s; }
  .gp-strength-label { font-size:11px; font-weight:600; }

  /* rules */
  .gp-rules { display:flex; flex-direction:column; gap:4px; margin-top:2px; }
  .gp-rule  { display:flex; align-items:center; gap:6px; font-size:11.5px; color:#94a3b8; transition:color .15s; }
  .gp-rule.pass { color:#22c55e; }
  .gp-rule.fail { color:#ef4444; }
  .gp-rule-icon { flex-shrink:0; }

  /* alert */
  .gp-alert { padding:11px 14px; border-radius:10px; font-size:12.5px; font-weight:600; display:flex; align-items:center; gap:8px; }
  .gp-alert-ok  { background:#f0fdf4; color:#16a34a; border:1px solid #bbf7d0; }
  .gp-alert-err { background:#fef2f2; color:#dc2626; border:1px solid #fecaca; }

  /* first-use banner */
  .gp-banner { background:#fffbeb; border:1px solid #fcd34d; border-radius:10px; padding:11px 14px; font-size:12.5px; color:#92400e; font-weight:600; }

  /* actions */
  .gp-actions { display:flex; gap:10px; padding-top:4px; }
  .gp-btn-cancel {
    flex:1; padding:11px; border-radius:10px; font-size:13.5px; font-weight:700;
    border:1.5px solid #e2e8f0; background:#fff; color:#64748b; cursor:pointer;
    font-family:'Plus Jakarta Sans',sans-serif; transition:all .15s;
  }
  .gp-btn-cancel:hover { border-color:#94a3b8; color:#334155; }
  .gp-btn-save {
    flex:2; padding:11px; border-radius:10px; font-size:13.5px; font-weight:800;
    border:none; background:linear-gradient(135deg,#1a2b73,#233897);
    color:#fff; cursor:pointer; font-family:'Plus Jakarta Sans',sans-serif;
    transition:all .15s; box-shadow:0 4px 14px rgba(35,56,151,.25);
  }
  .gp-btn-save:hover:not(:disabled) { background:linear-gradient(135deg,#111e55,#1a2b73); transform:translateY(-1px); }
  .gp-btn-save:disabled { opacity:.5; cursor:not-allowed; transform:none; }
`;

// ─── Password strength ────────────────────────────────────────────────────────
const rules = [
  { id:"len",   label:"Minimal 8 karakter",               test: (p) => p.length >= 8 },
  { id:"upper", label:"Mengandung huruf besar (A–Z)",      test: (p) => /[A-Z]/.test(p) },
  { id:"lower", label:"Mengandung huruf kecil (a–z)",      test: (p) => /[a-z]/.test(p) },
  { id:"num",   label:"Mengandung angka (0–9)",            test: (p) => /\d/.test(p) },
];

const strengthMeta = [
  { label:"", color:"#e2e8f0" },
  { label:"Lemah",   color:"#ef4444" },
  { label:"Cukup",   color:"#f59e0b" },
  { label:"Baik",    color:"#3b82f6" },
  { label:"Kuat",    color:"#22c55e" },
];

function getStrength(pw) {
  if (!pw) return 0;
  return rules.filter(r => r.test(pw)).length;
}

// ─── Nav builder ─────────────────────────────────────────────────────────────
function buildNav(role) {
  if (role === "admin") return [
    { label:"Dashboard",          icon:Home,      href:"/dashboard-admin" },
    { label:"Persebaran Data",    icon:MapPin,    href:"/admin/pemetaan" },
    { label:"Laporan",            icon:FileText,  href:"/admin/laporan" },
    { label:"Kelola Data Master", icon:Database,  href:"/admin/master" },
{ label:"Kelola Pengguna",    icon:Users2,    href:"/admin/kelola-pengguna" },
    { label:"Akun",               icon:UserRound, href:"/akun" },
    { label:"Ganti Password",     icon:KeyRound,  active:true, href:"/ganti-password" },
    { label:"Keluar",             icon:LogOut,    onClick: () => { document.dispatchEvent(new CustomEvent("sitimdu:logout")); } },
  ];
  if (role === "fkdm") return [
    { label:"Dashboard",      icon:Home,      href:"/dashboard-fkdm" },
    { label:"Situasi Daerah", icon:FileText,  href:"/situasi-daerah" },
    { label:"Akun",           icon:UserRound, href:"/akun" },
    { label:"Ganti Password", icon:KeyRound,  active:true, href:"/ganti-password" },
    { label:"Keluar",         icon:LogOut,    onClick: () => { localStorage.removeItem("token"); localStorage.removeItem("user"); document.cookie = "token=; Path=/; Max-Age=0"; window.location.href = "/login?loggedout=1"; } },
  ];
  return [
    { label:"Dashboard",       icon:Home,      href:"/dashboard" },
    { label:"Potensi Konflik", icon:FileText,  href:"/potensi-konflik" },
    { label:"Akun",            icon:UserRound, href:"/akun" },
    { label:"Ganti Password",  icon:KeyRound,  active:true, href:"/ganti-password" },
    { label:"Keluar",          icon:LogOut,    onClick: () => { localStorage.removeItem("token"); localStorage.removeItem("user"); document.cookie = "token=; Path=/; Max-Age=0"; window.location.href = "/login?loggedout=1"; } },
  ];
}

// ─── Page ─────────────────────────────────────────────────────────────────────
function GantiPasswordPageInner() {
  const router = useRouter();
  const sp     = useSearchParams();
  const isFirst = sp.get("first") === "1";

  const [user,    setUser]    = useState(null);
  const [form,    setForm]    = useState({ current_password:"", new_password:"", confirm:"" });
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState("");
  const [success, setSuccess] = useState("");
  const [show,    setShow]    = useState({ cur:false, new:false, con:false });

  useEffect(() => {
    api.get("/api/auth/me", { validateStatus:()=>true }).then(res => {
      if (res.status === 401) { router.push("/login"); return; }
      setUser(res.data?.data || null);
    }).catch(()=>{});
  }, [router]);

  const navItems = useMemo(() => buildNav(user?.role || ""), [user?.role]);

  const onChange = (e) => {
    const { name, value } = e.target;
    setForm(p => ({ ...p, [name]: value }));
    setError(""); setSuccess("");
  };

  const strength  = getStrength(form.new_password);
  const smeta     = strengthMeta[strength];
  const allPass   = rules.every(r => r.test(form.new_password));
  const matchOk   = form.confirm.length > 0 && form.new_password === form.confirm;
  const matchFail = form.confirm.length > 0 && form.new_password !== form.confirm;

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!allPass) { setError("Password baru belum memenuhi semua syarat."); return; }
    if (matchFail || !form.confirm) { setError("Konfirmasi password tidak cocok."); return; }
    setLoading(true); setError(""); setSuccess("");
    try {
      const resp = await api.post("/api/auth/change-password",
        { current_password: form.current_password, new_password: form.new_password },
        { validateStatus:()=>true }
      );
      if (resp.status >= 200 && resp.status < 300) {
        setSuccess("Password berhasil diperbarui. Mengarahkan ke login…");
        setTimeout(() => router.push("/login?loggedout=1"), 1400);
      } else {
        setError(resp.data?.message || "Gagal mengganti password.");
      }
    } catch(err) {
      setError(err.message || "Terjadi kesalahan.");
    } finally { setLoading(false); }
  };

  const userName   = user?.nama || user?.name || "-";
  const userRegion = user?.region || user?.kabupaten?.nama_kabkota || "";

  return (
    <>
      <style>{CSS}</style>
      <DashboardLayout
        logoSrc="/logo-sumbar.png" logoAlt="Logo Kesbangpol Sumbar"
        organization="Badan Kesbangpol" subOrganization="Provinsi Sumatera Barat"
        navItems={navItems} userName={userName} userRegion={userRegion}
        headerTitle="Ganti Password"
      >
        <div className="gp-wrap">
          <div className="gp-card">

            {/* Top */}
            <div className="gp-card-top">
              <h2>Perbarui Password</h2>
              <p>Gunakan kombinasi huruf besar, kecil, dan angka untuk keamanan optimal.</p>
            </div>

            {/* Body */}
            <div className="gp-card-body">

              {isFirst && (
                <div className="gp-banner">
                  ⚠️ Ganti password sebelum mulai menggunakan aplikasi.
                </div>
              )}

              {error   && <div className="gp-alert gp-alert-err"><X size={14}/>{error}</div>}
              {success && <div className="gp-alert gp-alert-ok"><Check size={14}/>{success}</div>}

              <form onSubmit={onSubmit} style={{display:"flex",flexDirection:"column",gap:18}}>

                {/* Password saat ini */}
                <div className="gp-field">
                  <label>Password Saat Ini</label>
                  <div className="gp-input-wrap">
                    <input
                      className="gp-input"
                      type={show.cur ? "text" : "password"}
                      name="current_password"
                      value={form.current_password}
                      onChange={onChange}
                      required
                      placeholder="Masukkan password saat ini"
                    />
                    <button type="button" className="gp-eye" onClick={() => setShow(p=>({...p,cur:!p.cur}))}>
                      {show.cur ? <EyeOff size={15}/> : <Eye size={15}/>}
                    </button>
                  </div>
                </div>

                {/* Password baru */}
                <div className="gp-field">
                  <label>Password Baru</label>
                  <div className="gp-input-wrap">
                    <input
                      className={`gp-input ${form.new_password ? (allPass ? "ok" : "err") : ""}`}
                      type={show.new ? "text" : "password"}
                      name="new_password"
                      value={form.new_password}
                      onChange={onChange}
                      required
                      placeholder="Buat password baru"
                    />
                    <button type="button" className="gp-eye" onClick={() => setShow(p=>({...p,new:!p.new}))}>
                      {show.new ? <EyeOff size={15}/> : <Eye size={15}/>}
                    </button>
                  </div>

                  {/* Strength bar */}
                  {form.new_password && (
                    <div className="gp-strength">
                      <div className="gp-strength-bar">
                        {[1,2,3,4].map(i => (
                          <div key={i} className="gp-strength-seg"
                            style={{ background: i <= strength ? smeta.color : "#e2e8f0" }}/>
                        ))}
                      </div>
                      <span className="gp-strength-label" style={{ color: smeta.color }}>{smeta.label}</span>
                    </div>
                  )}

                  {/* Rules */}
                  <div className="gp-rules">
                    {rules.map(r => {
                      const passed = r.test(form.new_password);
                      return (
                        <div key={r.id} className={`gp-rule ${form.new_password ? (passed?"pass":"fail") : ""}`}>
                          <span className="gp-rule-icon">
                            {form.new_password
                              ? passed ? <Check size={11}/> : <X size={11}/>
                              : <span style={{width:11,height:11,borderRadius:"50%",background:"#e2e8f0",display:"inline-block"}}/>
                            }
                          </span>
                          {r.label}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Konfirmasi */}
                <div className="gp-field">
                  <label>Konfirmasi Password Baru</label>
                  <div className="gp-input-wrap">
                    <input
                      className={`gp-input ${form.confirm ? (matchOk?"ok":matchFail?"err":"") : ""}`}
                      type={show.con ? "text" : "password"}
                      name="confirm"
                      value={form.confirm}
                      onChange={onChange}
                      required
                      placeholder="Ulangi password baru"
                    />
                    <button type="button" className="gp-eye" onClick={() => setShow(p=>({...p,con:!p.con}))}>
                      {show.con ? <EyeOff size={15}/> : <Eye size={15}/>}
                    </button>
                  </div>
                  {matchFail && <div style={{fontSize:11.5,color:"#ef4444",marginTop:4,fontWeight:600}}>Password tidak cocok</div>}
                  {matchOk   && <div style={{fontSize:11.5,color:"#22c55e",marginTop:4,fontWeight:600}}>Password cocok ✓</div>}
                </div>

                {/* Actions */}
                <div className="gp-actions">
                  <button type="button" className="gp-btn-cancel" onClick={() => router.back()} disabled={loading}>
                    Batal
                  </button>
                  <button type="submit" className="gp-btn-save" disabled={loading || !allPass || !matchOk}>
                    {loading ? "Menyimpan…" : "Simpan Password"}
                  </button>
                </div>

              </form>
            </div>
          </div>
        </div>
      </DashboardLayout>
    </>
  );
}

export default function Page(props) { return <Suspense fallback={null}><GantiPasswordPageInner {...props} /></Suspense>; }
