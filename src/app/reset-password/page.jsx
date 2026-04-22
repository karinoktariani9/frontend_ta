"use client";
import { Suspense } from "react";
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import api from "@/lib/axios";
import { Eye, EyeOff, Lock, CheckCircle, AlertCircle, ArrowRight } from "lucide-react";

const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Lora:wght@600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap');
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  .lg-root { min-height: 100vh; display: flex; font-family: 'Plus Jakarta Sans', sans-serif; background: #f0f2f7; }
  .lg-left { flex: 0 0 46%; background: #0c1a4e; position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; overflow: hidden; padding: 48px 40px; }
  .lg-left::before { content: ''; position: absolute; inset: 0; background-image: repeating-linear-gradient(60deg, rgba(255,255,255,.03) 0px, rgba(255,255,255,.03) 1px, transparent 1px, transparent 40px), repeating-linear-gradient(-60deg, rgba(255,255,255,.03) 0px, rgba(255,255,255,.03) 1px, transparent 1px, transparent 40px), repeating-linear-gradient(0deg, rgba(255,255,255,.02) 0px, rgba(255,255,255,.02) 1px, transparent 1px, transparent 40px); }
  .lg-left::after { content: ''; position: absolute; bottom: -80px; left: 50%; transform: translateX(-50%); width: 400px; height: 300px; border-radius: 50%; background: radial-gradient(ellipse, rgba(59,130,246,.18) 0%, transparent 70%); pointer-events: none; }
  .lg-deco-1 { position: absolute; top: -60px; right: -60px; width: 260px; height: 260px; border-radius: 50%; border: 1px solid rgba(255,255,255,.07); pointer-events: none; }
  .lg-deco-2 { position: absolute; top: -20px; right: -20px; width: 160px; height: 160px; border-radius: 50%; border: 1px solid rgba(255,255,255,.05); pointer-events: none; }
  .lg-deco-3 { position: absolute; bottom: 60px; left: -80px; width: 220px; height: 220px; border-radius: 50%; border: 1px solid rgba(59,130,246,.1); pointer-events: none; }
  .lg-left-inner { position: relative; z-index: 1; display: flex; flex-direction: column; align-items: center; text-align: center; gap: 20px; animation: fadeUp .6s ease both; }
  .lg-logo-ring { width: 130px; height: 130px; border-radius: 50%; background: rgba(255,255,255,.08); border: 1.5px solid rgba(255,255,255,.15); display: flex; align-items: center; justify-content: center; box-shadow: 0 0 40px rgba(59,130,246,.2); }
  .lg-org-name { font-family: 'Lora', Georgia, serif; font-size: 22px; font-weight: 700; color: #fff; letter-spacing: .5px; line-height: 1.3; }
  .lg-org-sub { font-size: 12px; color: rgba(255,255,255,.5); font-weight: 500; letter-spacing: 1.5px; text-transform: uppercase; margin-top: 4px; }
  .lg-divider { width: 40px; height: 2px; background: linear-gradient(90deg, transparent, rgba(255,255,255,.3), transparent); }
  .lg-tagline { font-size: 13px; color: rgba(255,255,255,.45); line-height: 1.7; max-width: 280px; font-style: italic; }
  .lg-right { flex: 1; display: flex; align-items: center; justify-content: center; padding: 40px 32px; background: #f0f2f7; }
  .lg-form-card { background: #fff; border-radius: 20px; padding: 40px 44px; width: 100%; max-width: 420px; box-shadow: 0 4px 32px rgba(12,26,78,.08), 0 1px 4px rgba(12,26,78,.04); animation: fadeUp .5s .1s ease both; }
  .lg-form-title { font-family: 'Lora', Georgia, serif; font-size: 24px; font-weight: 700; color: #0c1a4e; margin-bottom: 6px; }
  .lg-form-sub { font-size: 13px; color: #94a3b8; margin-bottom: 28px; font-weight: 500; }
  .lg-alert { padding: 11px 14px; border-radius: 10px; font-size: 12.5px; font-weight: 600; display: flex; align-items: flex-start; gap: 8px; margin-bottom: 20px; }
  .lg-alert-ok  { background: #f0fdf4; color: #16a34a; border: 1px solid #bbf7d0; }
  .lg-alert-err { background: #fef2f2; color: #dc2626; border: 1px solid #fecaca; }
  .lg-field { display: flex; flex-direction: column; gap: 6px; margin-bottom: 16px; }
  .lg-label { font-size: 11.5px; font-weight: 700; color: #475569; text-transform: uppercase; letter-spacing: .07em; }
  .lg-input-wrap { position: relative; }
  .lg-input { width: 100%; padding: 11px 44px 11px 42px; font-size: 13.5px; font-family: 'Plus Jakarta Sans', sans-serif; border: 1.5px solid #e2e8f0; border-radius: 10px; color: #0f172a; background: #f8fafc; outline: none; transition: border-color .15s, background .15s, box-shadow .15s; }
  .lg-input:focus { border-color: #233897; background: #fff; box-shadow: 0 0 0 3px rgba(35,56,151,.08); }
  .lg-input-icon { position: absolute; left: 13px; top: 50%; transform: translateY(-50%); color: #94a3b8; pointer-events: none; display: flex; }
  .lg-eye { position: absolute; right: 12px; top: 50%; transform: translateY(-50%); border: none; background: none; cursor: pointer; color: #94a3b8; display: flex; align-items: center; transition: color .15s; }
  .lg-eye:hover { color: #475569; }
  .lg-submit { width: 100%; padding: 12px; border-radius: 10px; border: none; background: linear-gradient(135deg, #0c1a4e 0%, #233897 60%, #1d4ed8 100%); color: #fff; font-size: 14px; font-weight: 700; font-family: 'Plus Jakarta Sans', sans-serif; cursor: pointer; transition: all .15s; display: flex; align-items: center; justify-content: center; gap: 8px; box-shadow: 0 4px 16px rgba(35,56,151,.25); margin-bottom: 16px; }
  .lg-submit:hover:not(:disabled) { background: linear-gradient(135deg, #0a1640 0%, #1a2b73 60%, #1e40af 100%); box-shadow: 0 6px 20px rgba(35,56,151,.35); transform: translateY(-1px); }
  .lg-submit:disabled { opacity: .6; cursor: not-allowed; transform: none; }
  .lg-back { display: block; text-align: center; font-size: 13px; color: #233897; font-weight: 600; text-decoration: none; transition: color .15s; }
  .lg-back:hover { color: #1a2b73; }
  .lg-success-icon { width: 64px; height: 64px; border-radius: 50%; background: #f0fdf4; border: 2px solid #bbf7d0; display: flex; align-items: center; justify-content: center; margin: 0 auto 20px; }
  @keyframes fadeUp { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: translateY(0); } }
  @media(max-width: 768px) { .lg-left { display: none; } .lg-right { padding: 24px 16px; } .lg-form-card { padding: 32px 24px; } }
`;

const LeftPanel = () => (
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
      <div className="lg-tagline">Sistem Informasi Terpadu Pemantauan<br/>dan Deteksi Umpan Balik</div>
    </div>
  </div>
);

function ResetPasswordPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [formData, setFormData] = useState({ password: "", confirmPassword: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const handleChange = (e) => { setFormData(prev => ({ ...prev, [e.target.name]: e.target.value })); setError(""); };

  const handleSubmit = async (e) => {
    e.preventDefault(); setLoading(true); setError("");
    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/.test(formData.password)) { setError("Password minimal 8 karakter, mengandung huruf besar, huruf kecil, dan angka"); setLoading(false); return; }
    if (formData.password !== formData.confirmPassword) { setError("Password dan konfirmasi password tidak cocok"); setLoading(false); return; }
    try {
      await api.post("/api/auth/reset-password", { token, password: formData.password });
      setSuccess(true);
      setTimeout(() => router.push("/login"), 2500);
    } catch (err) { setError(err.response?.data?.message || "Terjadi kesalahan. Link reset mungkin sudah kadaluarsa."); }
    finally { setLoading(false); }
  };

  if (!token) return (
    <>
      <style>{CSS}</style>
      <div className="lg-root">
        <LeftPanel/>
        <div className="lg-right">
          <div className="lg-form-card" style={{textAlign:"center"}}>
            <div style={{width:56,height:56,borderRadius:"50%",background:"#fef2f2",border:"2px solid #fecaca",display:"flex",alignItems:"center",justifyContent:"center",margin:"0 auto 20px"}}><Lock size={24} color="#dc2626"/></div>
            <div className="lg-form-title" style={{textAlign:"center",marginBottom:8}}>Link Tidak Valid</div>
            <p style={{fontSize:14,color:"#94a3b8",marginBottom:24,lineHeight:1.6}}>Link reset password tidak valid atau sudah kadaluarsa.</p>
            <Link href="/login" className="lg-submit" style={{textDecoration:"none"}}>Kembali ke Login</Link>
          </div>
        </div>
      </div>
    </>
  );

  return (
    <>
      <style>{CSS}</style>
      <div className="lg-root">
        <LeftPanel/>
        <div className="lg-right">
          <div className="lg-form-card">
            {success ? (
              <div style={{textAlign:"center"}}>
                <div className="lg-success-icon"><CheckCircle size={30} color="#16a34a"/></div>
                <div className="lg-form-title" style={{textAlign:"center",marginBottom:8}}>Password Berhasil Diubah</div>
                <p style={{fontSize:13,color:"#94a3b8",lineHeight:1.6}}>Mengarahkan ke halaman login...</p>
              </div>
            ) : (
              <>
                <div className="lg-form-title">Atur Ulang Password</div>
                <div className="lg-form-sub">Minimal 8 karakter, huruf besar, huruf kecil, dan angka.</div>
                {error && <div className="lg-alert lg-alert-err"><AlertCircle size={14} style={{flexShrink:0,marginTop:1}}/><span>{error}</span></div>}
                <form onSubmit={handleSubmit}>
                  <div className="lg-field">
                    <label className="lg-label">Password Baru</label>
                    <div className="lg-input-wrap">
                      <span className="lg-input-icon"><Lock size={16}/></span>
                      <input className="lg-input" type={showPassword?"text":"password"} name="password" value={formData.password} onChange={handleChange} placeholder="Password baru" required/>
                      <button type="button" className="lg-eye" onClick={()=>setShowPassword(s=>!s)}>{showPassword?<EyeOff size={16}/>:<Eye size={16}/>}</button>
                    </div>
                  </div>
                  <div className="lg-field">
                    <label className="lg-label">Konfirmasi Password</label>
                    <div className="lg-input-wrap">
                      <span className="lg-input-icon"><Lock size={16}/></span>
                      <input className="lg-input" type={showConfirmPassword?"text":"password"} name="confirmPassword" value={formData.confirmPassword} onChange={handleChange} placeholder="Ulangi password baru" required/>
                      <button type="button" className="lg-eye" onClick={()=>setShowConfirmPassword(s=>!s)}>{showConfirmPassword?<EyeOff size={16}/>:<Eye size={16}/>}</button>
                    </div>
                  </div>
                  <button type="submit" className="lg-submit" disabled={loading}>
                    {loading ? "Memproses..." : <><span>Simpan Password Baru</span><ArrowRight size={16}/></>}
                  </button>
                  <Link href="/login" className="lg-back">Kembali ke Login</Link>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

export default function Page(props) { return <Suspense fallback={null}><ResetPasswordPageInner {...props}/></Suspense>; }