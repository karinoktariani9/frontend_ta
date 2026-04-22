"use client";
import { Suspense } from "react";
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import api from "@/lib/axios";
import { Eye, EyeOff, ArrowRight, CheckCircle, AlertCircle } from "lucide-react";

const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Lora:wght@600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  .lg-root {
    min-height: 100vh;
    display: flex;
    font-family: 'Plus Jakarta Sans', sans-serif;
    background: #f0f2f7;
  }

  /* â”€â”€ LEFT PANEL â”€â”€ */
  .lg-left {
    flex: 0 0 46%;
    background: #0c1a4e;
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    padding: 48px 40px;
  }

  /* Geometric pattern background */
  .lg-left::before {
    content: '';
    position: absolute; inset: 0;
    background-image:
      repeating-linear-gradient(60deg, rgba(255,255,255,.03) 0px, rgba(255,255,255,.03) 1px, transparent 1px, transparent 40px),
      repeating-linear-gradient(-60deg, rgba(255,255,255,.03) 0px, rgba(255,255,255,.03) 1px, transparent 1px, transparent 40px),
      repeating-linear-gradient(0deg, rgba(255,255,255,.02) 0px, rgba(255,255,255,.02) 1px, transparent 1px, transparent 40px);
  }
  /* Bottom glow */
  .lg-left::after {
    content: '';
    position: absolute;
    bottom: -80px; left: 50%;
    transform: translateX(-50%);
    width: 400px; height: 300px;
    border-radius: 50%;
    background: radial-gradient(ellipse, rgba(59,130,246,.18) 0%, transparent 70%);
    pointer-events: none;
  }

  /* Decorative circles */
  .lg-deco-1 {
    position: absolute; top: -60px; right: -60px;
    width: 260px; height: 260px; border-radius: 50%;
    border: 1px solid rgba(255,255,255,.07);
    pointer-events: none;
  }
  .lg-deco-2 {
    position: absolute; top: -20px; right: -20px;
    width: 160px; height: 160px; border-radius: 50%;
    border: 1px solid rgba(255,255,255,.05);
    pointer-events: none;
  }
  .lg-deco-3 {
    position: absolute; bottom: 60px; left: -80px;
    width: 220px; height: 220px; border-radius: 50%;
    border: 1px solid rgba(59,130,246,.1);
    pointer-events: none;
  }

  .lg-left-inner {
    position: relative; z-index: 1;
    display: flex; flex-direction: column;
    align-items: center; text-align: center; gap: 20px;
    animation: fadeUp .6s ease both;
  }

  .lg-logo-ring {
    width: 130px; height: 130px; border-radius: 50%;
    background: rgba(255,255,255,.08);
    border: 1.5px solid rgba(255,255,255,.15);
    display: flex; align-items: center; justify-content: center;
    box-shadow: 0 0 40px rgba(59,130,246,.2);
  }

  .lg-org-name {
    font-family: 'Lora', Georgia, serif;
    font-size: 22px; font-weight: 700;
    color: #fff; letter-spacing: .5px;
    line-height: 1.3;
  }
  .lg-org-sub {
    font-size: 12px; color: rgba(255,255,255,.5);
    font-weight: 500; letter-spacing: 1.5px;
    text-transform: uppercase;
    margin-top: 4px;
  }

  .lg-divider {
    width: 40px; height: 2px;
    background: linear-gradient(90deg, transparent, rgba(255,255,255,.3), transparent);
  }

  .lg-tagline {
    font-size: 13px; color: rgba(255,255,255,.45);
    line-height: 1.7; max-width: 280px;
    font-style: italic;
  }

  /* â”€â”€ RIGHT PANEL â”€â”€ */
  .lg-right {
    flex: 1;
    display: flex; align-items: center; justify-content: center;
    padding: 40px 32px;
    background: #f0f2f7;
  }

  .lg-form-card {
    background: #fff;
    border-radius: 20px;
    padding: 40px 44px;
    width: 100%; max-width: 420px;
    box-shadow: 0 4px 32px rgba(12,26,78,.08), 0 1px 4px rgba(12,26,78,.04);
    animation: fadeUp .5s .1s ease both;
  }

  .lg-form-title {
    font-family: 'Lora', Georgia, serif;
    font-size: 24px; font-weight: 700;
    color: #0c1a4e; margin-bottom: 6px;
  }
  .lg-form-sub {
    font-size: 13px; color: #94a3b8;
    margin-bottom: 28px; font-weight: 500;
  }

  /* alert */
  .lg-alert {
    padding: 11px 14px; border-radius: 10px;
    font-size: 12.5px; font-weight: 600;
    display: flex; align-items: flex-start; gap: 8px;
    margin-bottom: 20px;
  }
  .lg-alert-ok  { background: #f0fdf4; color: #16a34a; border: 1px solid #bbf7d0; }
  .lg-alert-err { background: #fef2f2; color: #dc2626; border: 1px solid #fecaca; }
  .lg-alert-warn{ background: #fffbeb; color: #d97706; border: 1px solid #fde68a; }

  /* field */
  .lg-field { display: flex; flex-direction: column; gap: 6px; margin-bottom: 16px; }
  .lg-label { font-size: 11.5px; font-weight: 700; color: #475569; text-transform: uppercase; letter-spacing: .07em; }

  .lg-input-wrap { position: relative; }
  .lg-input {
    width: 100%; padding: 11px 14px;
    font-size: 13.5px; font-family: 'Plus Jakarta Sans', sans-serif;
    border: 1.5px solid #e2e8f0; border-radius: 10px;
    color: #0f172a; background: #f8fafc; outline: none;
    transition: border-color .15s, background .15s, box-shadow .15s;
  }
  .lg-input:focus { border-color: #233897; background: #fff; box-shadow: 0 0 0 3px rgba(35,56,151,.08); }
  .lg-input.has-suffix { padding-right: 44px; }

  .lg-eye {
    position: absolute; right: 12px; top: 50%; transform: translateY(-50%);
    border: none; background: none; cursor: pointer; color: #94a3b8;
    display: flex; align-items: center; transition: color .15s;
  }
  .lg-eye:hover { color: #475569; }

  /* forgot */
  .lg-forgot {
    display: block; text-align: right; font-size: 12px;
    color: #233897; font-weight: 600; text-decoration: none;
    margin-bottom: 24px; transition: color .15s;
  }
  .lg-forgot:hover { color: #1a2b73; }

  /* submit btn */
  .lg-submit {
    width: 100%; padding: 12px;
    border-radius: 10px; border: none;
    background: linear-gradient(135deg, #0c1a4e 0%, #233897 60%, #1d4ed8 100%);
    color: #fff; font-size: 14px; font-weight: 700;
    font-family: 'Plus Jakarta Sans', sans-serif;
    cursor: pointer; transition: all .15s;
    display: flex; align-items: center; justify-content: center; gap: 8px;
    box-shadow: 0 4px 16px rgba(35,56,151,.25);
  }
  .lg-submit:hover:not(:disabled) {
    background: linear-gradient(135deg, #0a1640 0%, #1a2b73 60%, #1e40af 100%);
    box-shadow: 0 6px 20px rgba(35,56,151,.35);
    transform: translateY(-1px);
  }
  .lg-submit:disabled { opacity: .6; cursor: not-allowed; transform: none; }

  /* register link */
  .lg-register-row {
    text-align: center; margin-top: 20px;
    font-size: 13px; color: #94a3b8;
  }
  .lg-register-row a { color: #233897; font-weight: 700; text-decoration: none; }
  .lg-register-row a:hover { color: #1a2b73; }

  @keyframes fadeUp {
    from { opacity: 0; transform: translateY(16px); }
    to   { opacity: 1; transform: translateY(0); }
  }

  @media(max-width: 768px) {
    .lg-left { display: none; }
    .lg-right { padding: 24px 16px; }
    .lg-form-card { padding: 32px 24px; }
  }
`;

function LoginPageInner() {
  const router       = useRouter();
  const searchParams = useSearchParams();
  const [showPw,   setShowPw]   = useState(false);
  const [form,     setForm]     = useState({ email: "", password: "" });
  const [error,    setError]    = useState("");
  const [loading,  setLoading]  = useState(false);

  const loggedOut  = searchParams.get("loggedout") === "1";
  const logoutFail = searchParams.get("loggedout") === "0";
  const deactivated = searchParams.get("reason") === "deactivated";
  const sessionExp  = searchParams.get("session") === "expired";

  const handleChange = (e) => {
    setForm(p => ({ ...p, [e.target.name]: e.target.value }));
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true); setError("");
    try {
      const res = await api.post("/api/auth/login", form);
      if (!res.data.success) throw new Error(res.data.message || "Login gagal");
      const payload = res.data?.data || {};
      if (payload?.token)  localStorage.setItem("token", payload.token);
      const { token: _t, ...userInfo } = payload;
      localStorage.setItem("user", JSON.stringify(userInfo));
      if (payload?.must_change_password) { router.push("/ganti-password?first=1"); return; }
      const map = { admin:"/dashboard-admin", fkdm:"/dashboard-fkdm", kabkota:"/dashboard" };
      router.push(map[(payload?.role||"").toLowerCase()] || "/dashboard");
    } catch(err) {
      setError(err.response?.data?.message || err.message || "Login gagal. Periksa kembali email/NIP dan password Anda.");
    } finally { setLoading(false); }
  };

  return (
    <>
      <style>{CSS}</style>
      <div className="lg-root">

        {/* Left */}
        <div className="lg-left">
          <div className="lg-deco-1"/><div className="lg-deco-2"/><div className="lg-deco-3"/>
          <div className="lg-left-inner">
            <div className="lg-logo-ring">
              <Image src="/logo-sumbar.png" alt="Logo Sumatera Barat" width={100} height={100} priority style={{objectFit:"contain"}}/>
            </div>
            <div>
              <div className="lg-org-name">Badan Kesbangpol<br/>Provinsi Sumatera Barat</div>
              <div className="lg-org-sub">Pemerintah Provinsi</div>
            </div>
            <div className="lg-divider"/>
            <div className="lg-tagline">
              Sistem Informasi Terpadu Pemantauan<br/>dan Deteksi Umpan Balik
            </div>
          </div>
        </div>

        {/* Right */}
        <div className="lg-right">
          <div className="lg-form-card">
            <div className="lg-form-title">Masuk ke Sistem</div>
            <div className="lg-form-sub">Gunakan email atau NIP dan password akun Anda</div>

            {loggedOut  && <div className="lg-alert lg-alert-ok"><CheckCircle size={14} style={{flexShrink:0,marginTop:1}}/><span>Anda telah berhasil keluar. Silakan masuk kembali.</span></div>}
            {logoutFail && <div className="lg-alert lg-alert-warn"><AlertCircle size={14} style={{flexShrink:0,marginTop:1}}/><span>Sesi Anda telah dibersihkan. Silakan masuk kembali.</span></div>}
            {deactivated && <div className="lg-alert lg-alert-err"><AlertCircle size={14} style={{flexShrink:0,marginTop:1}}/><span>Akun Anda telah dinonaktifkan oleh administrator. Hubungi admin untuk informasi lebih lanjut.</span></div>}
            {sessionExp  && <div className="lg-alert lg-alert-warn"><AlertCircle size={14} style={{flexShrink:0,marginTop:1}}/><span>Sesi Anda telah berakhir. Silakan masuk kembali.</span></div>}
            {error      && <div className="lg-alert lg-alert-err"><AlertCircle size={14} style={{flexShrink:0,marginTop:1}}/><span>{error}</span></div>}

            <form onSubmit={handleSubmit}>
              <div className="lg-field">
                <label className="lg-label">Email / NIP</label>
                <div className="lg-input-wrap">
                  <input className="lg-input" type="text" name="email" value={form.email} onChange={handleChange} placeholder="Masukkan email atau NIP" required autoComplete="username"/>
                </div>
              </div>

              <div className="lg-field">
                <label className="lg-label">Password</label>
                <div className="lg-input-wrap">
                  <input className={`lg-input has-suffix`} type={showPw?"text":"password"} name="password" value={form.password} onChange={handleChange} placeholder="Masukkan password" required autoComplete="current-password"/>
                  <button type="button" className="lg-eye" onClick={()=>setShowPw(p=>!p)} aria-label="Toggle password">
                    {showPw ? <EyeOff size={16}/> : <Eye size={16}/>}
                  </button>
                </div>
              </div>

              <Link href="/lupa-password" className="lg-forgot">Lupa Password?</Link>

              <button type="submit" className="lg-submit" disabled={loading}>
                {loading ? "Memproses..." : <><span>Masuk</span><ArrowRight size={16}/></>}
              </button>
            </form>

            <div className="lg-register-row">
              Belum punya akun? <Link href="/register">Daftar di sini</Link>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default function Page(props) { return <Suspense fallback={null}><LoginPageInner {...props} /></Suspense>; }
