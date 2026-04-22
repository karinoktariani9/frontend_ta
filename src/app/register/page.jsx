"use client";
import { useEffect, useState, useRef } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, ArrowRight, Check, X, CheckCircle2 } from "lucide-react";
import api from "@/lib/axios";

const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Lora:wght@600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  .rg-root {
    min-height: 100vh;
    display: flex;
    font-family: 'Plus Jakarta Sans', sans-serif;
    background: #f0f2f7;
  }

  /* ── LEFT PANEL (sticky, sama persis dengan login) ── */
  .rg-left {
    flex: 0 0 36%;
    background: #0c1a4e;
    position: sticky; top: 0;
    height: 100vh;
    display: flex; flex-direction: column;
    align-items: center; justify-content: center;
    overflow: hidden; padding: 48px 36px;
  }
  .rg-left::before {
    content: '';
    position: absolute; inset: 0;
    background-image:
      repeating-linear-gradient(60deg, rgba(255,255,255,.03) 0px, rgba(255,255,255,.03) 1px, transparent 1px, transparent 40px),
      repeating-linear-gradient(-60deg, rgba(255,255,255,.03) 0px, rgba(255,255,255,.03) 1px, transparent 1px, transparent 40px),
      repeating-linear-gradient(0deg, rgba(255,255,255,.02) 0px, rgba(255,255,255,.02) 1px, transparent 1px, transparent 40px);
  }
  .rg-left::after {
    content: '';
    position: absolute; bottom: -80px; left: 50%; transform: translateX(-50%);
    width: 400px; height: 300px; border-radius: 50%;
    background: radial-gradient(ellipse, rgba(59,130,246,.18) 0%, transparent 70%);
  }
  .rg-deco-1 { position:absolute; top:-60px; right:-60px; width:240px; height:240px; border-radius:50%; border:1px solid rgba(255,255,255,.07); }
  .rg-deco-2 { position:absolute; bottom:60px; left:-80px; width:200px; height:200px; border-radius:50%; border:1px solid rgba(59,130,246,.1); }

  .rg-left-inner {
    position: relative; z-index: 1;
    display: flex; flex-direction: column;
    align-items: center; text-align: center; gap: 18px;
    animation: fadeUp .6s ease both;
  }
  .rg-logo-ring {
    width: 120px; height: 120px; border-radius: 50%;
    background: rgba(255,255,255,.08);
    border: 1.5px solid rgba(255,255,255,.15);
    display: flex; align-items: center; justify-content: center;
    box-shadow: 0 0 40px rgba(59,130,246,.2);
  }
  .rg-org-name { font-family:'Lora',Georgia,serif; font-size:20px; font-weight:700; color:#fff; letter-spacing:.5px; line-height:1.3; }
  .rg-org-sub  { font-size:11px; color:rgba(255,255,255,.5); font-weight:500; letter-spacing:1.5px; text-transform:uppercase; margin-top:4px; }
  .rg-divider  { width:40px; height:2px; background:linear-gradient(90deg,transparent,rgba(255,255,255,.3),transparent); }

  /* Steps indicator */
  .rg-steps { display:flex; flex-direction:column; gap:10px; width:100%; max-width:220px; }
  .rg-step  { display:flex; align-items:center; gap:10px; }
  .rg-step-dot {
    width:28px; height:28px; border-radius:50%; flex-shrink:0;
    display:flex; align-items:center; justify-content:center;
    font-size:11px; font-weight:800;
  }
  .rg-step-dot.active { background:#1d4ed8; color:#fff; box-shadow:0 0 12px rgba(59,130,246,.4); }
  .rg-step-dot.done   { background:rgba(255,255,255,.15); color:rgba(255,255,255,.7); }
  .rg-step-dot.idle   { background:rgba(255,255,255,.08); color:rgba(255,255,255,.3); border:1px solid rgba(255,255,255,.12); }
  .rg-step-label { font-size:12px; color:rgba(255,255,255,.55); font-weight:500; text-align:left; }
  .rg-step-label.active { color:rgba(255,255,255,.9); font-weight:700; }

  /* ── RIGHT PANEL ── */
  .rg-right {
    flex: 1; overflow-y: auto;
    display: flex; justify-content: center;
    padding: 40px 32px;
  }

  .rg-form-card {
    background: #fff; border-radius: 20px;
    padding: 36px 40px;
    width: 100%; max-width: 480px;
    box-shadow: 0 4px 32px rgba(12,26,78,.08);
    animation: fadeUp .5s .1s ease both;
    align-self: flex-start;
  }

  .rg-form-title {
    font-family: 'Lora', Georgia, serif;
    font-size: 22px; font-weight: 700; color: #0c1a4e;
    margin-bottom: 4px;
  }
  .rg-form-sub { font-size: 13px; color: #94a3b8; margin-bottom: 24px; font-weight: 500; }

  /* section header */
  .rg-section {
    display: flex; align-items: center; gap: 8px;
    padding: 8px 0; border-bottom: 1.5px solid #f1f5f9;
    margin-bottom: 16px; margin-top: 8px;
  }
  .rg-section-dot { width: 6px; height: 6px; border-radius: 50%; background: #233897; flex-shrink:0; }
  .rg-section-title { font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: .1em; color: #233897; }

  /* field */
  .rg-field   { display:flex; flex-direction:column; gap:5px; margin-bottom:14px; }
  .rg-label   { font-size:11.5px; font-weight:700; color:#475569; text-transform:uppercase; letter-spacing:.07em; display:flex; align-items:center; gap:4px; }
  .rg-req     { color:#ef4444; }
  .rg-opt     { font-weight:400; color:#94a3b8; font-size:10.5px; text-transform:none; letter-spacing:0; }

  .rg-input-wrap { position: relative; }
  .rg-input {
    width:100%; padding:10px 14px;
    font-size:13px; font-family:'Plus Jakarta Sans',sans-serif;
    border:1.5px solid #e2e8f0; border-radius:10px;
    color:#0f172a; background:#f8fafc; outline:none;
    transition:border-color .15s,background .15s,box-shadow .15s;
  }
  .rg-input:focus    { border-color:#233897; background:#fff; box-shadow:0 0 0 3px rgba(35,56,151,.08); }
  .rg-input.has-icon { padding-right:40px; }
  .rg-select { appearance:none; background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' fill='none'%3E%3Cpath d='M1 1l5 5 5-5' stroke='%2394a3b8' stroke-width='1.5' stroke-linecap='round'/%3E%3C/svg%3E"); background-repeat:no-repeat; background-position:right 14px center; padding-right:36px; }

  .rg-eye { position:absolute; right:12px; top:50%; transform:translateY(-50%); border:none; background:none; cursor:pointer; color:#94a3b8; display:flex; align-items:center; transition:color .15s; }
  .rg-eye:hover { color:#475569; }

  /* row grid */
  .rg-row { display:grid; grid-template-columns:1fr 1fr; gap:14px; }

  /* pw rules */
  .rg-rules { display:flex; flex-direction:column; gap:3px; margin-top:6px; }
  .rg-rule  { display:flex; align-items:center; gap:5px; font-size:11.5px; color:#94a3b8; }
  .rg-rule.pass { color:#22c55e; }
  .rg-rule.fail { color:#ef4444; }

  /* alert */
  .rg-alert { padding:11px 14px; border-radius:10px; font-size:12.5px; font-weight:600; display:flex; align-items:flex-start; gap:8px; margin-bottom:16px; }
  .rg-alert-err { background:#fef2f2; color:#dc2626; border:1px solid #fecaca; }

  /* submit */
  .rg-submit {
    width:100%; padding:12px; border-radius:10px; border:none;
    background:linear-gradient(135deg,#0c1a4e 0%,#233897 60%,#1d4ed8 100%);
    color:#fff; font-size:14px; font-weight:700;
    font-family:'Plus Jakarta Sans',sans-serif;
    cursor:pointer; transition:all .15s; margin-top:8px;
    display:flex; align-items:center; justify-content:center; gap:8px;
    box-shadow:0 4px 16px rgba(35,56,151,.25);
  }
  .rg-submit:hover:not(:disabled) { transform:translateY(-1px); box-shadow:0 6px 20px rgba(35,56,151,.35); }
  .rg-submit:disabled { opacity:.6; cursor:not-allowed; transform:none; }

  .rg-login-row { text-align:center; margin-top:16px; font-size:13px; color:#94a3b8; }
  .rg-login-row a { color:#233897; font-weight:700; text-decoration:none; }
  .rg-field-err { font-size:11.5px; color:#dc2626; font-weight:600; margin-top:4px; display:flex; align-items:center; gap:4px; }
  .rg-input.err { border-color:#dc2626 !important; background:#fff5f5 !important; }
  .rg-field-err { font-size:11.5px; color:#dc2626; font-weight:600; margin-top:4px; display:flex; align-items:center; gap:4px; }
  .rg-input.err { border-color:#dc2626 !important; background:#fff5f5 !important; }

  /* modal */
  .rg-modal-backdrop { position:fixed; inset:0; background:rgba(15,23,42,.5); z-index:1100; display:flex; align-items:center; justify-content:center; padding:20px; animation:fadeIn .2s ease; }
  .rg-modal { background:#fff; border-radius:20px; width:100%; max-width:440px; overflow:hidden; box-shadow:0 24px 64px rgba(15,23,42,.2); animation:scaleIn .2s ease; }
  .rg-modal-top { background:linear-gradient(135deg,#0c1a4e,#233897); padding:28px 28px 24px; text-align:center; }
  .rg-modal-icon { width:56px; height:56px; border-radius:50%; background:rgba(255,255,255,.15); display:flex; align-items:center; justify-content:center; margin:0 auto 12px; }
  .rg-modal-title { font-family:'Lora',serif; font-size:18px; font-weight:700; color:#fff; margin-bottom:4px; }
  .rg-modal-subtitle { font-size:12px; color:rgba(255,255,255,.6); }
  .rg-modal-body { padding:24px 28px; }
  .rg-modal-text { font-size:13.5px; color:#475569; line-height:1.7; margin-bottom:20px; }
  .rg-modal-btn {
    width:100%; padding:12px; border-radius:10px; border:none;
    background:linear-gradient(135deg,#0c1a4e,#233897,#1d4ed8);
    color:#fff; font-size:14px; font-weight:700;
    font-family:'Plus Jakarta Sans',sans-serif;
    cursor:pointer; transition:all .15s;
  }
  .rg-modal-btn:hover { transform:translateY(-1px); }

  @keyframes fadeUp   { from{opacity:0;transform:translateY(16px)} to{opacity:1;transform:translateY(0)} }
  @keyframes fadeIn   { from{opacity:0} to{opacity:1} }
  @keyframes scaleIn  { from{opacity:0;transform:scale(.95)} to{opacity:1;transform:scale(1)} }

  @media(max-width:768px) {
    .rg-left { display:none; }
    .rg-right { padding:24px 16px; }
    .rg-form-card { padding:28px 20px; }
    .rg-row { grid-template-columns:1fr; }
  }
`;

const pwRules = [
  { id:"len",   label:"Minimal 8 karakter",    test: p => p.length >= 8 },
  { id:"upper", label:"Huruf besar (A–Z)",      test: p => /[A-Z]/.test(p) },
  { id:"lower", label:"Huruf kecil (a–z)",      test: p => /[a-z]/.test(p) },
  { id:"num",   label:"Mengandung angka (0–9)", test: p => /\d/.test(p) },
];

const STEPS = ["Data Pribadi", "Kontak & Akun", "Instansi & Peran"];

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name:"", email:"", password:"", confirm:"",
    role:"fkdm", jabatan:"operator",
    kodeKab:"", nip:"", nik:"", nomorHp:"",
  });
  const [kabList, setKabList]       = useState([]);
  const [kabLoading, setKabLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError]           = useState("");
  const [success, setSuccess]       = useState(false);
  const [showPw,  setShowPw]        = useState(false);
  const [showCon, setShowCon]       = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const refs = {
    name:     useRef(null),
    nik:      useRef(null),
    nip:      useRef(null),
    nomorHp:  useRef(null),
    email:    useRef(null),
    password: useRef(null),
    confirm:  useRef(null),
    kodeKab:  useRef(null),
  };
  const scrollToField = (key) => {
    refs[key]?.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    refs[key]?.current?.focus();
  };

  // Tentukan role yang dipakai untuk filter kuota
  const kuotaRole = form.role === "fkdm" ? "fkdm" : form.jabatan;

  useEffect(() => {
    setKabLoading(true);
    setKabList([]);
    set("kodeKab", "");
    api.get(`/api/wilayah/kabupaten/tersedia?role=${kuotaRole}`, { validateStatus:()=>true })
      .then(res => {
        if (res.status >= 200 && res.status < 300) {
          const list = Array.isArray(res.data?.data) ? res.data.data : [];
          setKabList(list);
        }
      })
      .catch(() => {})
      .finally(() => setKabLoading(false));
  }, [kuotaRole]);

  const set = (k, v) => { setForm(p=>({...p,[k]:v})); setError(""); setFieldErrors(p=>({...p,[k]:""})); };

  // reset nip saat ganti role ke fkdm
  const setRole = (v) => {
    setForm(p => ({ ...p, role: v, jabatan: "operator", nip: v === "fkdm" ? "" : p.nip }));
    setError("");
  };

  const allPwRules = pwRules.every(r => r.test(form.password));
  const matchOk    = form.confirm.length > 0 && form.password === form.confirm;
  const isKabkota  = form.role === "kabkota";

  const step = form.name && form.nik ? (form.email && form.password ? 2 : 1) : 0;

  const scrollTo = (key, msg) => {
    setFieldErrors(p=>({...p,[key]:msg}));
    setTimeout(()=>{ refs[key]?.current?.scrollIntoView({ behavior:'smooth', block:'center' }); refs[key]?.current?.focus(); }, 50);
  };

  const handleSubmit = async (e) => {
    e.preventDefault(); setError(""); setFieldErrors({});

    if (!form.name.trim())
      return scrollTo("name", "Nama lengkap wajib diisi.");
    if (!/^\d{16}$/.test(form.nik.trim()))
      return scrollTo("nik", "NIK harus tepat 16 digit angka.");
    if (!form.nomorHp.trim())
      return scrollTo("nomorHp", "Nomor HP wajib diisi.");
    if (!/^\d{10,15}$/.test(form.nomorHp.trim()))
      return scrollTo("nomorHp", "Nomor HP harus 10-15 digit angka.");
    if (!form.email.trim())
      return scrollTo("email", "Email wajib diisi.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()))
      return scrollTo("email", "Format email tidak valid.");
    if (!allPwRules)
      return scrollTo("password", "Password belum memenuhi semua persyaratan keamanan.");
    if (!matchOk)
      return scrollTo("confirm", "Konfirmasi password tidak cocok.");
    if (!form.kodeKab)
      return scrollTo("kodeKab", "Kabupaten/Kota wajib dipilih.");
    if (isKabkota && !/^\d{18}$/.test(form.nip.trim()))
      return scrollTo("nip", "NIP wajib diisi 18 digit angka untuk akun Kesbangpol Kabupaten/Kota.");

    try {
      setSubmitting(true);
      const rolePayload = form.role === "fkdm" ? "fkdm" : form.jabatan;
      const res = await api.post("/api/auth/register", {
        name:     form.name.trim(),
        email:    form.email.trim().toLowerCase(),
        password: form.password,
        role:     rolePayload,
        kode_kab: form.kodeKab,
        nip:    isKabkota ? form.nip.trim() : undefined,
        nik:    form.nik.trim(),
        no_hp:  form.nomorHp.trim(),
      }, { validateStatus:()=>true });
      const data = res.data || {};
      if (res.status < 200 || res.status >= 300 || data.success === false)
        throw new Error(data?.message || "Gagal mendaftar.");
      setSuccess(true);
    } catch(err) {
      const msg = err.message || "Gagal mendaftar.";
      if (msg.toLowerCase().includes("nik")) {
        scrollTo("nik", msg);
      } else if (msg.toLowerCase().includes("nip")) {
        scrollTo("nip", msg);
      } else if (msg.toLowerCase().includes("email")) {
        scrollTo("email", msg);
      } else if (msg.toLowerCase().includes("hp") || msg.toLowerCase().includes("nomor")) {
        scrollTo("nomorHp", msg);
      } else {
        scrollTo("name", msg);
      }
    } finally { setSubmitting(false); }
  };

  return (
    <>
      <style>{CSS}</style>
      <div className="rg-root">

        {/* Left */}
        <div className="rg-left">
          <div className="rg-deco-1"/><div className="rg-deco-2"/>
          <div className="rg-left-inner">
            <div className="rg-logo-ring">
              <Image src="/logo-sumbar.png" alt="Logo Sumatera Barat" width={90} height={90} priority style={{objectFit:"contain"}}/>
            </div>
            <div>
              <div className="rg-org-name">Badan Kesbangpol<br/>Provinsi Sumatera Barat</div>
              <div className="rg-org-sub">Pemerintah Provinsi</div>
            </div>
            <div className="rg-divider"/>
            <div className="rg-steps">
              {STEPS.map((s, i) => (
                <div className="rg-step" key={i}>
                  <div className={`rg-step-dot ${i === step ? "active" : i < step ? "done" : "idle"}`}>
                    {i < step ? <Check size={12}/> : i+1}
                  </div>
                  <span className={`rg-step-label ${i===step?"active":""}`}>{s}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right */}
        <div className="rg-right">
          <div className="rg-form-card">
            <div className="rg-form-title">Daftar Akun Baru</div>
            <div className="rg-form-sub">Lengkapi formulir berikut untuk mendaftarkan akun pada sistem Sistem Pelaporan Situasi Daerah dan Monitoring Potensi Konflik</div>



            <form onSubmit={handleSubmit}>

              {/* ── Data Pribadi ── */}
              <div className="rg-section">
                <div className="rg-section-dot"/>
                <div className="rg-section-title">Data Pribadi</div>
              </div>

              <div className="rg-field">
                <label className="rg-label">Nama Lengkap <span className="rg-req">*</span></label>
                <input ref={refs.name} className={"rg-input" + (fieldErrors.name?" err":"")} type="text" value={form.name} onChange={e=>set("name",e.target.value)} placeholder="Nama lengkap sesuai identitas"/>
                {fieldErrors.name && <div className="rg-field-err"><X size={11}/>{fieldErrors.name}</div>}
              </div>

              <div className="rg-row">
                <div className="rg-field">
                  <label className="rg-label">NIK <span className="rg-req">*</span></label>
                  <input ref={refs.nik} className={"rg-input" + (fieldErrors.nik?" err":"")} type="text" inputMode="numeric" value={form.nik} onChange={e=>set("nik",e.target.value.replace(/\D/g,""))} placeholder="16 digit" maxLength={16}/>
                  {fieldErrors.nik && <div className="rg-field-err"><X size={11}/>{fieldErrors.nik}</div>}
                </div>

                {/* NIP: tampil & wajib hanya untuk kabkota, tersembunyi untuk FKDM */}
                {isKabkota && (
                  <div className="rg-field">
                    <label className="rg-label">NIP <span className="rg-req">*</span></label>
                    <input
                      ref={refs.nip}
                      className={"rg-input" + (fieldErrors.nip?" err":"")}
                      type="text"
                      inputMode="numeric"
                      value={form.nip}
                      onChange={e=>set("nip",e.target.value.replace(/\D/g,""))}
                      placeholder="18 digit"
                      maxLength={18}
                    />
                    {fieldErrors.nip && <div className="rg-field-err"><X size={11}/>{fieldErrors.nip}</div>}
                  </div>
                )}
              </div>

              {/* ── Kontak & Akun ── */}
              <div className="rg-section">
                <div className="rg-section-dot"/>
                <div className="rg-section-title">Kontak &amp; Akun</div>
              </div>

              <div className="rg-row">
                <div className="rg-field">
                  <label className="rg-label">Email <span className="rg-req">*</span></label>
                  <input ref={refs.email} className={"rg-input" + (fieldErrors.email?" err":"")} type="email" value={form.email} onChange={e=>set("email",e.target.value)} placeholder="nama@email.com"/>
                  {fieldErrors.email && <div className="rg-field-err"><X size={11}/>{fieldErrors.email}</div>}
                </div>
                <div className="rg-field">
                  <label className="rg-label">No. HP <span className="rg-req">*</span></label>
                  <input ref={refs.nomorHp} className={"rg-input" + (fieldErrors.nomorHp?" err":"")} type="text" inputMode="numeric" value={form.nomorHp} onChange={e=>set("nomorHp",e.target.value.replace(/\D/g,""))} placeholder="08xx" maxLength={15}/>
                  {fieldErrors.nomorHp && <div className="rg-field-err"><X size={11}/>{fieldErrors.nomorHp}</div>}
                </div>
              </div>

              <div className="rg-field">
                <label className="rg-label">Password <span className="rg-req">*</span></label>
                <div className="rg-input-wrap">
                  <input ref={refs.password} className={"rg-input has-icon" + (fieldErrors.password?" err":"")} type={showPw?"text":"password"} value={form.password} onChange={e=>set("password",e.target.value)} placeholder="Buat password"/>
                  <button type="button" className="rg-eye" onClick={()=>setShowPw(p=>!p)}>{showPw?<EyeOff size={15}/>:<Eye size={15}/>}</button>
                </div>
                {fieldErrors.password && <div className="rg-field-err"><X size={11}/>{fieldErrors.password}</div>}

                {form.password && (
                  <div className="rg-rules">
                    {pwRules.map(r => {
                      const ok = r.test(form.password);
                      return (
                        <div key={r.id} className={`rg-rule ${ok?"pass":"fail"}`}>
                          {ok?<Check size={11}/>:<X size={11}/>} {r.label}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="rg-field">
                <label className="rg-label">Konfirmasi Password <span className="rg-req">*</span></label>
                <div className="rg-input-wrap">
                  <input ref={refs.confirm} className={"rg-input has-icon" + (fieldErrors.confirm?" err":"")} type={showCon?"text":"password"} value={form.confirm} onChange={e=>set("confirm",e.target.value)} placeholder="Ulangi password"/>
                  <button type="button" className="rg-eye" onClick={()=>setShowCon(p=>!p)}>{showCon?<EyeOff size={15}/>:<Eye size={15}/>}</button>
                </div>
                {form.confirm && (
                  <div style={{fontSize:11.5,marginTop:4,fontWeight:600,color:matchOk?"#22c55e":"#ef4444"}}>
                    {matchOk?"✓ Password cocok":"✗ Password tidak cocok"}
                  </div>
                )}
              </div>

              {/* ── Instansi & Peran ── */}
              <div className="rg-section">
                <div className="rg-section-dot"/>
                <div className="rg-section-title">Instansi &amp; Peran</div>
              </div>

              <div className="rg-row">
                <div className="rg-field">
                  <label className="rg-label">Role <span className="rg-req">*</span></label>
                  <select className="rg-input rg-select" value={form.role} onChange={e=>setRole(e.target.value)}>
                    <option value="fkdm">FKDM</option>
                    <option value="kabkota">Kesbangpol Kab/Kota</option>
                  </select>
                </div>
                {isKabkota && (
                  <div className="rg-field">
                    <label className="rg-label">Jabatan <span className="rg-req">*</span></label>
                    <select className="rg-input rg-select" value={form.jabatan} onChange={e=>set("jabatan",e.target.value)}>
                      <option value="operator">Operator</option>
                      <option value="kepala">Kepala</option>
                    </select>
                  </div>
                )}
              </div>

              <div className="rg-field">
                <label className="rg-label">Kabupaten / Kota <span className="rg-req">*</span></label>
                <select ref={refs.kodeKab}
                  className="rg-input rg-select"
                  value={form.kodeKab}
                  onChange={e=>set("kodeKab",e.target.value)}
                  required
                  disabled={kabLoading}
                >
                  <option value="">
                    {kabLoading ? "Memuat daftar kabupaten…" : "Pilih Kabupaten/Kota"}
                  </option>
                  {kabList.map(k => (
                    <option key={k.kode_kab} value={k.kode_kab}>{k.nama_kabkota}</option>
                  ))}
                </select>
                {fieldErrors.kodeKab && <div className="rg-field-err"><X size={11}/>{fieldErrors.kodeKab}</div>}

                {!kabLoading && kabList.length === 0 && (
                  <div style={{fontSize:11.5,color:"#ef4444",marginTop:4}}>
                    Tidak ada slot tersedia untuk role ini. Semua kabupaten/kota sudah memiliki akun aktif.
                  </div>
                )}
              </div>

              <button type="submit" className="rg-submit" disabled={submitting || kabLoading}>
                {submitting ? "Mendaftarkan…" : <><span>Daftar Sekarang</span><ArrowRight size={15}/></>}
              </button>
            </form>

            <div className="rg-login-row">
              Sudah punya akun? <a href="/login">Masuk di sini</a>
            </div>
          </div>
        </div>
      </div>

      {/* Success Modal */}
      {success && (
        <div className="rg-modal-backdrop" onClick={()=>setSuccess(false)}>
          <div className="rg-modal" onClick={e=>e.stopPropagation()}>
            <div className="rg-modal-top">
              <div className="rg-modal-icon">
                <CheckCircle2 size={28} color="#fff"/>
              </div>
              <div className="rg-modal-title">Pendaftaran Berhasil Dikirim</div>
              <div className="rg-modal-subtitle">Permohonan akun Anda sedang diproses</div>
            </div>
            <div className="rg-modal-body">
              <div className="rg-modal-text">
                Data pendaftaran Anda telah berhasil diterima dan sedang menunggu verifikasi oleh administrator sistem. Setelah permohonan disetujui, Anda dapat masuk menggunakan email dan password yang telah didaftarkan.
              </div>
              <button className="rg-modal-btn" onClick={()=>{ setSuccess(false); router.push("/login"); }}>
                Kembali ke Halaman Masuk
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
