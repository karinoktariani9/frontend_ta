"use client";
import { useEffect, useState, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import api from "@/lib/axios";
import { useAutoRefresh } from "@/lib/useSocket";
import DashboardLayout from "@/app/(dashboard)/components/DashboardLayout";
import {
  Home, Users2, Plus, Search, Eye, EyeOff, KeyRound,
  Trash2, Edit2, FileText, Map as MapIcon, UserRound, LogOut, Settings,
  Clock, CheckCircle2, X, ShieldCheck, ShieldOff, MapPin,
  BadgeCheck, Building2, CalendarDays, Phone, Hash, AlertTriangle,
  Filter, ChevronUp, ChevronDown, MessageCircle, SlidersHorizontal,
} from "lucide-react";

function initials(name) {
  if (!name) return "?";
  return name.trim().split(/\s+/).slice(0, 2).map(w => w[0]).join("").toUpperCase();
}

function bukaWAaktivasi(noHp, nama) {
  if (!noHp) { alert("Nomor HP tidak tersedia"); return; }
  let nomor = noHp.replace(/\D/g, "");
  if (nomor.startsWith("0")) nomor = "62" + nomor.slice(1);
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const pesan = `Halo ${nama || "Bapak/Ibu"},\n\nAkun Anda di sistem *SITIMDU* (Sistem Informasi Terpadu Pelaporan Situasi Daerah & Monitoring Potensi Konflik) Kesbangpol Provinsi Sumatera Barat telah *diverifikasi dan diaktifkan*\n\nSilakan login menggunakan NIK dan password yang Anda daftarkan di:\n${origin}/login\n\nJika ada kendala, hubungi Admin Kesbangpol Prov. Sumbar.\n\nTerima kasih.`;
  window.open(`https://wa.me/${nomor}?text=${encodeURIComponent(pesan)}`, "_blank");
}

const inp = {
  width: "100%", padding: "10px 11px", fontSize: 16,
  borderRadius: 8, border: "1px solid #e2e8f0", outline: "none",
  color: "#0f172a", fontFamily: "inherit", boxSizing: "border-box",
  background: "#fafafa", minHeight: 44,
};
const inpRO = { ...inp, background: "#f1f5f9", color: "#64748b", cursor: "not-allowed" };
const sel   = { ...inp, appearance: "auto" };

// --- DETAIL MODAL --------------------------------------------------------------
function DetailModal({ detail, loading, onClose, onRefresh, kabupatenList }) {
  const [mode, setMode]               = useState("view");
  const [successMsg, setSuccessMsg] = useState("");
  const [editForm, setEditForm]       = useState({ nama: "", email: "", no_hp: "", nip: "", jabatan: "", kode_kab: "" });
  const [editSaving, setEditSaving]   = useState(false);
  const [resetPw, setResetPw]         = useState("");
  const [resetSaving, setResetSaving] = useState(false);
  const [showResetPw, setShowResetPw] = useState(false);
  const [editKabList, setEditKabList] = useState(null);
  const [editKabLoading, setEditKabLoading] = useState(false);

  const fetchEditKab = async (role, jabatan, currentKodeKab) => {
    if (role === "admin") { setEditKabList([]); return; }
    setEditKabLoading(true);
    try {
      const kuotaRole = role === "fkdm" ? "fkdm" : (jabatan || "operator");
      const res = await api.get(`/api/wilayah/kabupaten/tersedia?role=${kuotaRole}`, { validateStatus:()=>true });
      let list = res.status >= 200 && res.status < 300 && Array.isArray(res.data?.data) ? res.data.data : [];
      // Selalu sertakan kabupaten user saat ini supaya bisa simpan tanpa ganti
      if (currentKodeKab && !list.find(k => k.kode_kab === currentKodeKab)) {
        const allRes = await api.get("/api/wilayah/kabupaten", { validateStatus:()=>true });
        const allList = Array.isArray(allRes.data?.data) ? allRes.data.data : [];
        const current = allList.find(k => k.kode_kab === currentKodeKab);
        if (current) list = [current, ...list];
      }
      setEditKabList(list);
    } catch { setEditKabList([]); } finally { setEditKabLoading(false); }
  };
  const [mounted, setMounted]         = useState(false);

  useEffect(() => { setMounted(true); }, []);
  useEffect(() => {
    if (detail) {
      setEditForm({
        nama: detail.nama || "", email: detail.email || "",
        no_hp: detail.no_hp || "", nip: detail.kbu_nip || detail.admin_nip || "",
        jabatan: detail.kbu_jabatan || "", kode_kab: detail.kbu_kode_kab || detail.fkdm_kode_kab || "",
      });
      fetchEditKab(detail.role_type, detail.kbu_jabatan || "operator", detail.kbu_kode_kab || detail.fkdm_kode_kab || "");
    }
    setMode("view");
  }, [detail]);

  const wilayah  = () => detail?.role_type === "admin" ? "Provinsi Sumatera Barat" : detail?.kbu_nama_kab || detail?.fkdm_nama_kab || detail?.region || "-";
  const nipVal   = () => detail?.kbu_nip || detail?.admin_nip || "-";
  const isAktif  = detail?.status_akun !== false && detail?.status_akun !== 0;
  const tanggal  = () => detail?.tanggal_terdaftar ? new Date(detail.tanggal_terdaftar).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }) : "-";

  const roleChip = () => {
    const role = detail?.role_type || ""; const jab = detail?.kbu_jabatan || "";
    const s = (bg, c, lbl) => <span style={{ display:"inline-flex", alignItems:"center", padding:"3px 10px", borderRadius:6, fontSize:11.5, fontWeight:600, background:bg, color:c }}>{lbl}</span>;
    if (role === "admin")   return s("#eff6ff","#1d4ed8","Administrator");
    if (role === "fkdm")    return s("#f0fdf4","#15803d","FKDM");
    if (role === "kabkota") return s("#faf5ff","#7c3aed",`Kesbangpol${jab ? ` - ${jab.charAt(0).toUpperCase()+jab.slice(1)}` : ""}`);
    return s("#f9fafb","#374151", role||"-");
  };

  const saveEdit = async () => {
    if (!editForm.nama.trim()||!editForm.email.trim()) { alert("Nama dan email wajib diisi"); return; }
    if (!editForm.no_hp.trim()) { alert("No. HP wajib diisi"); return; }
    setEditSaving(true);
    try {
      const payload = { nama:editForm.nama.trim(), email:editForm.email.trim().toLowerCase(), no_hp:editForm.no_hp.trim() };
      const role = detail?.role_type;
      if (role==="kabkota") { payload.nip=editForm.nip.trim()||null; payload.jabatan=editForm.jabatan||"operator"; payload.kode_kab=editForm.kode_kab||undefined; if(!payload.kode_kab){alert("Kabupaten/Kota wajib dipilih");setEditSaving(false);return;} }
      else if (role==="fkdm") { payload.kode_kab=editForm.kode_kab||undefined; if(!payload.kode_kab){alert("Kabupaten/Kota wajib dipilih");setEditSaving(false);return;} }
      else if (role==="admin") { payload.nip=editForm.nip.trim()||null; }
      const resp = await api.put(`/api/admin/users/${detail.nik}`, payload, { validateStatus:()=>true });
      if (resp.status>=200&&resp.status<300) { onRefresh(); setMode("view"); }
      else alert(resp.data?.message||"Gagal menyimpan");
    } catch(e) { alert(e.message); } finally { setEditSaving(false); }
  };

  const saveReset = async () => {
    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/.test(resetPw)) { alert("Password min. 8 karakter, huruf besar, kecil & angka"); return; }
    setResetSaving(true);
    try {
      const resp = await api.post(`/api/admin/users/${detail.nik}/reset-password`, { new_password:resetPw }, { validateStatus:()=>true });
      if (resp.status>=200&&resp.status<300) { setSuccessMsg("Password berhasil direset."); setMode("view"); setResetPw(""); onRefresh(); }
      else alert(resp.data?.message||"Gagal mereset password");
    } catch(e) { alert(e.message); } finally { setResetSaving(false); }
  };

  const toggleAktif = async () => {
    try {
      const resp = await api.patch(`/api/admin/users/${detail.nik}/toggle-active`, {}, { validateStatus:()=>true });
      if (resp.status>=200&&resp.status<300) onRefresh();
      else alert(resp.data?.message||"Gagal mengubah status");
    } catch(e) { alert(e.message); }
  };

  const role = detail?.role_type;
  const showKabupaten = role==="kabkota"||role==="fkdm";
  const showJabatan   = role==="kabkota";
  const showNip       = role==="kabkota"||role==="admin";

  if (!mounted) return null;
  return createPortal(
    <div style={{ position:"fixed",inset:0,zIndex:999999,background:"rgba(15,23,42,.4)",backdropFilter:"blur(6px)",WebkitBackdropFilter:"blur(6px)",display:"flex",alignItems:"center",justifyContent:"center",padding:16 }} onClick={onClose}>
      <div style={{ background:"#fff",borderRadius:16,width:"100%",maxWidth:520,maxHeight:"90vh",overflowY:"auto",WebkitOverflowScrolling:"touch",boxShadow:"0 20px 60px rgba(15,23,42,.18)" }} onClick={e=>e.stopPropagation()}>
        <div style={{ padding:"20px 20px 16px",borderBottom:"1px solid #f1f5f9",display:"flex",alignItems:"center",justifyContent:"space-between" }}>
          <div>
            <div style={{ fontSize:11,fontWeight:600,textTransform:"uppercase",letterSpacing:".08em",color:"#94a3b8",marginBottom:3 }}>
              {mode==="view"?"Detail Pengguna":mode==="edit"?"Edit Data Pengguna":"Reset Password"}
            </div>
            <div style={{ fontSize:16,fontWeight:700,color:"#0f172a" }}>{loading?"Memuat...":detail?.nama||"-"}</div>
          </div>
          <button onClick={onClose} style={{ width:36,height:36,borderRadius:8,background:"#f1f5f9",border:"none",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",color:"#64748b",flexShrink:0 }}><X size={13}/></button>
        </div>
        {loading
          ? <div style={{ padding:"48px 20px",textAlign:"center",color:"#94a3b8",fontSize:13 }}>Memuat data...</div>
          : !detail
            ? <div style={{ padding:"48px 20px",textAlign:"center",color:"#94a3b8",fontSize:13 }}>Data tidak tersedia</div>
            : (<>
              <div style={{ padding:"16px 20px",display:"flex",alignItems:"center",gap:14,borderBottom:"1px solid #f1f5f9",flexWrap:"wrap" }}>
                <div style={{ width:48,height:48,borderRadius:12,flexShrink:0,background:"linear-gradient(135deg,#1e3a8a,#2563eb)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:16,fontWeight:800,color:"#fff" }}>{initials(detail.nama)}</div>
                <div style={{ flex:1,minWidth:0 }}>
                  <div style={{ fontSize:15,fontWeight:700,color:"#0f172a",marginBottom:2 }}>{detail.nama||"-"}</div>
                  <div style={{ fontSize:12,color:"#64748b",wordBreak:"break-all" }}>{detail.email||"-"}</div>
                </div>
                <div style={{ flexShrink:0 }}>
                  {isAktif
                    ? <span style={{ display:"inline-flex",alignItems:"center",gap:4,padding:"4px 10px",borderRadius:20,fontSize:11,fontWeight:600,background:"#f0fdf4",color:"#15803d",border:"1px solid #bbf7d0" }}><ShieldCheck size={10}/> Aktif</span>
                    : <span style={{ display:"inline-flex",alignItems:"center",gap:4,padding:"4px 10px",borderRadius:20,fontSize:11,fontWeight:600,background:"#fef2f2",color:"#dc2626",border:"1px solid #fecaca" }}><ShieldOff size={10}/> Nonaktif</span>}
                </div>
              </div>
              {mode==="view" && <div style={{ padding:"20px 20px" }}>
                <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:16,marginBottom:16 }}>
                  {[["NIK",detail.nik||"-",Hash,true],["NIP",nipVal(),BadgeCheck,true],["No. HP",detail.no_hp||null,Phone,false],["Terdaftar",tanggal(),CalendarDays,false]].map(([k,v,Icon,mono])=>(
                    <div key={k}>
                      <div style={{ fontSize:10.5,fontWeight:600,textTransform:"uppercase",letterSpacing:".07em",color:"#94a3b8",marginBottom:5,display:"flex",alignItems:"center",gap:4 }}><Icon size={9}/> {k}</div>
                      {v ? <div style={{ fontSize:12.5,fontWeight:500,color:"#334155",fontFamily:mono?"monospace":"inherit" }}>{v}</div>
                         : <div style={{ fontSize:12.5,color:"#94a3b8",fontStyle:"italic" }}>Belum diisi</div>}
                    </div>
                  ))}
                </div>
                <div style={{ height:1,background:"#f1f5f9",marginBottom:16 }}/>
                <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:16 }}>
                  <div><div style={{ fontSize:10.5,fontWeight:600,textTransform:"uppercase",letterSpacing:".07em",color:"#94a3b8",marginBottom:6 }}>Role</div>{roleChip()}</div>
                  <div><div style={{ fontSize:10.5,fontWeight:600,textTransform:"uppercase",letterSpacing:".07em",color:"#94a3b8",marginBottom:5,display:"flex",alignItems:"center",gap:4 }}><MapPin size={9}/> Wilayah</div><div style={{ fontSize:13,color:"#0f172a" }}>{wilayah()}</div></div>
                  <div style={{ gridColumn:"1/-1" }}><div style={{ fontSize:10.5,fontWeight:600,textTransform:"uppercase",letterSpacing:".07em",color:"#94a3b8",marginBottom:5,display:"flex",alignItems:"center",gap:4 }}><Building2 size={9}/> Instansi</div><div style={{ fontSize:13,color:"#0f172a" }}>{role==="admin"?"Badan Kesbangpol Prov. Sumbar":`Badan Kesbangpol ${wilayah().replace(/^(Kabupaten|Kota)\s+/i,"")}`}</div></div>
                </div>
              </div>}
              {mode==="edit" && <div style={{ padding:"20px 20px" }}>
                <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:14 }}>
                  <div style={{ gridColumn:"1/-1" }}><label style={{ fontSize:11,fontWeight:600,color:"#64748b",display:"block",marginBottom:5 }}>Nama Lengkap <span style={{ color:"#ef4444" }}>*</span></label><input style={inp} value={editForm.nama} onChange={e=>setEditForm({...editForm,nama:e.target.value})} placeholder="Nama lengkap"/></div>
                  <div style={{ gridColumn:"1/-1" }}><label style={{ fontSize:11,fontWeight:600,color:"#64748b",display:"block",marginBottom:5 }}>Email <span style={{ color:"#ef4444" }}>*</span></label><input type="email" style={inp} value={editForm.email} onChange={e=>setEditForm({...editForm,email:e.target.value})} placeholder="alamat@email.com"/></div>
                  <div style={{ gridColumn:"1/-1" }}><label style={{ fontSize:11,fontWeight:600,color:"#64748b",display:"block",marginBottom:5 }}>No. HP <span style={{ color:"#ef4444" }}>*</span></label><input style={inp} inputMode="numeric" value={editForm.no_hp} onChange={e=>setEditForm({...editForm,no_hp:e.target.value.replace(/\D/g,"")})} placeholder="08xxxxxxxxxx"/></div>
                  {showNip && <div style={{ gridColumn:showJabatan?"1/2":"1/-1" }}><label style={{ fontSize:11,fontWeight:600,color:"#64748b",display:"block",marginBottom:5 }}>NIP <span style={{color:"#ef4444"}}>*</span></label><input style={inp} inputMode="numeric" value={editForm.nip} maxLength={18} onChange={e=>setEditForm({...editForm,nip:e.target.value.replace(/\D/g,"")})} placeholder="18 digit"/></div>}
                  {showJabatan && <div><label style={{ fontSize:11,fontWeight:600,color:"#64748b",display:"block",marginBottom:5 }}>Jabatan <span style={{color:"#ef4444"}}>*</span></label><select style={sel} value={editForm.jabatan} onChange={e=>{ const nj=e.target.value; setEditForm({...editForm,jabatan:nj,kode_kab:""}); fetchEditKab(detail?.role_type, nj, ""); }}><option value="operator">Operator</option><option value="kepala">Kepala</option></select></div>}
                  {showKabupaten && <div style={{ gridColumn:"1/-1" }}><label style={{ fontSize:11,fontWeight:600,color:"#64748b",display:"block",marginBottom:5 }}>Kabupaten/Kota <span style={{color:"#ef4444"}}>*</span></label><select style={sel} value={editForm.kode_kab} onChange={e=>{ setEditForm({...editForm,kode_kab:e.target.value}); }} disabled={editKabLoading}><option value="">{editKabLoading?"Memuat...":"Pilih Kabupaten/Kota"}</option>{(editKabList||[]).map(kab=><option key={kab.kode_kab} value={kab.kode_kab}>{kab.nama_kabkota}</option>)}</select>{!editKabLoading&&editKabList!==null&&editKabList.length===0&&<div style={{fontSize:11.5,color:"#ef4444",marginTop:4,fontWeight:600}}>Tidak ada slot tersedia untuk role ini.</div>}</div>}
                </div>
                <div style={{ marginTop:14,padding:"8px 12px",background:"#f0f9ff",border:"1px solid #bae6fd",borderRadius:8,fontSize:11.5,color:"#0369a1",display:"flex",alignItems:"flex-start",gap:7 }}>
                  <AlertTriangle size={13} style={{marginTop:1,flexShrink:0}}/><span>Perubahan kabupaten/jabatan akan langsung mempengaruhi akses laporan pengguna ini.</span>
                </div>
              </div>}
              {mode==="reset" && <div style={{ padding:"20px 20px" }}>
                <div style={{ background:"#fffbeb",border:"1px solid #fde68a",color:"#92400e",padding:"8px 12px",borderRadius:8,fontSize:12,marginBottom:14,display:"flex",alignItems:"center",gap:7 }}><AlertTriangle size={13}/> Password baru langsung berlaku.</div>
                <label style={{ fontSize:11,fontWeight:600,color:"#64748b",display:"block",marginBottom:5 }}>Password Baru</label>
                <div style={{position:"relative",display:"flex",alignItems:"center"}}><input type={showResetPw?"text":"password"} style={{...inp,paddingRight:36,width:"100%",boxSizing:"border-box"}} value={resetPw} onChange={e=>setResetPw(e.target.value)} placeholder="Min. 8 karakter, huruf besar, kecil & angka"/><button type="button" onClick={()=>setShowResetPw(v=>!v)} style={{position:"absolute",right:8,background:"none",border:"none",cursor:"pointer",padding:0,display:"flex",alignItems:"center",color:"#64748b"}}>{showResetPw?<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>:<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>}</button></div>
              </div>}
              <div style={{ padding:"14px 20px 20px",borderTop:"1px solid #f1f5f9",display:"flex",gap:8,justifyContent:mode==="view"?"space-between":"flex-end",flexWrap:"wrap" }}>
                {mode==="view" && <>
                  <div style={{ display:"flex",gap:6,flexWrap:"wrap" }}>
                    <button onClick={toggleAktif} style={{ display:"inline-flex",alignItems:"center",gap:5,padding:"8px 12px",borderRadius:8,fontSize:12,fontWeight:600,border:`1px solid ${isAktif?"#fed7aa":"#bbf7d0"}`,background:isAktif?"#fff7ed":"#f0fdf4",color:isAktif?"#c2410c":"#15803d",cursor:"pointer",fontFamily:"inherit",minHeight:44 }}>
                      {isAktif?<><ShieldOff size={12}/> Nonaktifkan</>:<><ShieldCheck size={12}/> Aktifkan</>}
                    </button>
                    <button onClick={()=>setMode("reset")} style={{ display:"inline-flex",alignItems:"center",gap:5,padding:"8px 12px",borderRadius:8,fontSize:12,fontWeight:600,border:"1px solid #e2e8f0",background:"#f8fafc",color:"#475569",cursor:"pointer",fontFamily:"inherit",minHeight:44 }}><KeyRound size={12}/> Reset PW</button>
                    <button onClick={()=>setMode("edit")} style={{ display:"inline-flex",alignItems:"center",gap:5,padding:"8px 14px",borderRadius:8,fontSize:12,fontWeight:600,border:"none",background:"#1e3a8a",color:"#fff",cursor:"pointer",fontFamily:"inherit",minHeight:44 }}><Edit2 size={12}/> Edit</button>
                  </div>
                </>}
                {mode==="edit" && <><button onClick={()=>setMode("view")} style={{ padding:"8px 16px",borderRadius:8,fontSize:13,fontWeight:600,border:"1px solid #e2e8f0",background:"#fff",color:"#64748b",cursor:"pointer",fontFamily:"inherit",minHeight:44 }}>Batal</button><button onClick={saveEdit} disabled={editSaving} style={{ padding:"8px 20px",borderRadius:8,fontSize:13,fontWeight:600,border:"none",background:editSaving?"#93c5fd":"#1e3a8a",color:"#fff",cursor:editSaving?"not-allowed":"pointer",fontFamily:"inherit",minHeight:44 }}>{editSaving?"Menyimpan-":"Simpan Perubahan"}</button></>}
                {mode==="reset" && <><button onClick={()=>setMode("view")} style={{ padding:"8px 16px",borderRadius:8,fontSize:13,fontWeight:600,border:"1px solid #e2e8f0",background:"#fff",color:"#64748b",cursor:"pointer",fontFamily:"inherit",minHeight:44 }}>Batal</button><button onClick={saveReset} disabled={resetSaving} style={{ padding:"8px 20px",borderRadius:8,fontSize:13,fontWeight:600,border:"none",background:resetSaving?"#fcd34d":"#b45309",color:"#fff",cursor:resetSaving?"not-allowed":"pointer",fontFamily:"inherit",minHeight:44 }}>{resetSaving?"Menyimpan-":"Reset Password"}</button></>}
              </div>
      {successMsg && <div style={{position:"fixed",inset:0,zIndex:9999,display:"flex",alignItems:"center",justifyContent:"center",background:"rgba(0,0,0,0.4)"}} onClick={()=>setSuccessMsg("")}><div style={{background:"#fff",borderRadius:12,padding:"32px 40px",textAlign:"center",boxShadow:"0 8px 32px rgba(0,0,0,0.18)",minWidth:280}} onClick={e=>e.stopPropagation()}><div style={{fontSize:48,marginBottom:8}}>✅</div><div style={{fontWeight:700,fontSize:16,marginBottom:8,color:"#000"}}>Berhasil!</div><div style={{color:"#64748b",marginBottom:20}}>{successMsg}</div><button onClick={()=>setSuccessMsg("")} style={{padding:"8px 28px",borderRadius:8,background:"#1e3a8a",color:"#fff",border:"none",fontWeight:600,cursor:"pointer"}}>OK</button></div></div>}
            </>)}
      </div>
    </div>, document.body
  );
}

// --- VERIFIKASI MODAL ----------------------------------------------------------
function VerifikasiModal({ user, onClose, onRefreshOnly, kabupatenList }) {
  const [form, setForm]             = useState({ jabatan:user?.kbu_jabatan||"operator", kode_kab:user?.kbu_kode_kab||user?.fkdm_kode_kab||"" });
  const [saving, setSaving]         = useState(false);
  const [sudahAktif, setSudahAktif] = useState(false);
  const [mounted, setMounted]       = useState(false);
  const [vKuota, setVKuota]         = useState({ operator: false, kepala: false });
  useEffect(() => { setMounted(true); }, []);

  const fetchVKuota = async (kode_kab) => {
    if (!kode_kab) { setVKuota({ operator: false, kepala: false }); return; }
    try {
      const res = await api.get(`/api/admin/users/checkKuota?kode_kab=${kode_kab}`, { validateStatus: () => true });
      if (res.status >= 200 && res.status < 300) {
        const d = res.data?.data;
        setVKuota({
          operator: d?.operator?.tersedia === 0,
          kepala:   d?.kepala?.tersedia === 0,
        });
      }
    } catch {}
  };

  if (!mounted||!user) return null;

  const role = user.role_type, isKabkota=role==="kabkota", isFkdm=role==="fkdm", needsKab=isKabkota||isFkdm;
  const nip     = user?.kbu_nip||user?.admin_nip||null;
  const tanggal = user?.tanggal_terdaftar ? new Date(user.tanggal_terdaftar).toLocaleDateString("id-ID",{day:"numeric",month:"long",year:"numeric"}) : "-";

  const handleAktifkan = async () => {
    if (needsKab&&!form.kode_kab) { alert("Pilih Kabupaten/Kota terlebih dahulu"); return; }
    setSaving(true);
    try {
      const payload = {};
      if (isKabkota) { payload.jabatan=form.jabatan; payload.kode_kab=form.kode_kab; }
      if (isFkdm)    { payload.kode_kab=form.kode_kab; }
      if (Object.keys(payload).length>0) {
        const upd = await api.put(`/api/admin/users/${user.nik}`, payload, { validateStatus:()=>true });
        if (upd.status<200||upd.status>=300) { alert(upd.data?.message||'Gagal memperbarui data user'); setSaving(false); return; }
      }
      const tog = await api.patch(`/api/admin/users/${user.nik}/toggle-active`, {}, { validateStatus:()=>true });
      if (tog.status>=200&&tog.status<300) { setSudahAktif(true); onRefreshOnly(); }
      else alert(tog.data?.message||'Gagal mengaktifkan akun');
    } catch(e) { alert(e.message); } finally { setSaving(false); }
  };
  const handleTolak = async () => {
    if (!confirm(`Tolak & hapus pendaftaran ${user.nama}? Akun akan dihapus permanen.`)) return;
    setSaving(true);
    try {
      const resp = await api.delete(`/api/admin/users/${user.nik}`, { validateStatus:()=>true });
      if (resp.status>=200&&resp.status<300) { onClose(); onRefreshOnly(); }
      else alert(resp.data?.message||"Gagal menghapus");
    } catch(e) { alert(e.message); } finally { setSaving(false); }
  };

  const previewPesan = `Halo ${user.nama},\n\nAkun Anda di sistem *SITIMDU* Kesbangpol Prov. Sumatera Barat telah *diverifikasi dan diaktifkan* ?\n\nSilakan login menggunakan NIK dan password yang Anda daftarkan.\n\nJika ada kendala, hubungi Admin Kesbangpol Prov. Sumbar.`;
  const lbl = { fontSize:10.5,fontWeight:600,textTransform:"uppercase",letterSpacing:".07em",color:"#94a3b8",marginBottom:5,display:"flex",alignItems:"center",gap:4 };
  const val = { fontSize:13,fontWeight:500,color:"#0f172a" };

  return createPortal(
    <div style={{ position:"fixed",inset:0,zIndex:999999,background:"rgba(15,23,42,.45)",backdropFilter:"blur(6px)",WebkitBackdropFilter:"blur(6px)",display:"flex",alignItems:"center",justifyContent:"center",padding:16 }} onClick={sudahAktif?undefined:onClose}>
      <div style={{ background:"#fff",borderRadius:16,width:"100%",maxWidth:480,maxHeight:"92vh",overflowY:"auto",WebkitOverflowScrolling:"touch",boxShadow:"0 20px 60px rgba(15,23,42,.2)" }} onClick={e=>e.stopPropagation()}>
        <div style={{ padding:"18px 20px 14px",borderBottom:"1px solid #f1f5f9",display:"flex",alignItems:"center",justifyContent:"space-between" }}>
          <div>
            <div style={{ fontSize:11,fontWeight:600,textTransform:"uppercase",letterSpacing:".08em",color:sudahAktif?"#15803d":"#b45309",marginBottom:2 }}>{sudahAktif?"Verifikasi Selesai":"Verifikasi Pendaftaran"}</div>
            <div style={{ fontSize:15,fontWeight:700,color:"#0f172a" }}>{sudahAktif?"Akun Berhasil Diaktifkan ?":"Aktivasi Akun Pengguna"}</div>
          </div>
          <button onClick={onClose} style={{ width:36,height:36,borderRadius:8,background:"#f1f5f9",border:"none",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",color:"#64748b",flexShrink:0 }}><X size={13}/></button>
        </div>
        {sudahAktif ? (
          <div style={{ padding:"24px 20px" }}>
            <div style={{ textAlign:"center",marginBottom:20 }}>
              <div style={{ width:52,height:52,borderRadius:14,background:"#f0fdf4",border:"2px solid #bbf7d0",display:"flex",alignItems:"center",justifyContent:"center",margin:"0 auto 10px" }}><CheckCircle2 size={26} color="#15803d"/></div>
              <div style={{ fontSize:14.5,fontWeight:700,color:"#0f172a",marginBottom:4 }}>Akun {user.nama} sudah aktif</div>
              <div style={{ fontSize:12.5,color:"#64748b",lineHeight:1.5 }}>Pengguna dapat login ke SITIMDU sekarang.</div>
            </div>
            {user.no_hp ? (<>
              <div style={{ background:"#f0fdf4",border:"1px solid #bbf7d0",borderRadius:10,padding:"14px 16px",marginBottom:16 }}>
                <div style={{ fontSize:10.5,fontWeight:700,textTransform:"uppercase",letterSpacing:".07em",color:"#15803d",marginBottom:10,display:"flex",alignItems:"center",gap:5 }}><MessageCircle size={11}/> Preview Pesan</div>
                <div style={{ fontSize:12,color:"#166534",lineHeight:1.65,whiteSpace:"pre-line",background:"#fff",border:"1px solid #dcfce7",borderRadius:8,padding:"10px 12px" }}>{previewPesan}</div>
                <div style={{ marginTop:8,fontSize:11.5,color:"#15803d",display:"flex",alignItems:"center",gap:4 }}><Phone size={10}/> Dikirim ke: <strong>{user.no_hp}</strong></div>
              </div>
              <button onClick={()=>bukaWAaktivasi(user.no_hp,user.nama)} style={{ width:"100%",display:"flex",alignItems:"center",justifyContent:"center",gap:8,padding:"12px 20px",borderRadius:9,fontSize:14,fontWeight:700,border:"none",background:"#15803d",color:"#fff",cursor:"pointer",fontFamily:"inherit",marginBottom:8,minHeight:48 }}><MessageCircle size={15}/> Buka WhatsApp &amp; Kirim Pesan</button>
            </>) : (
              <div style={{ background:"#fefce8",border:"1px solid #fde68a",borderRadius:10,padding:"12px 14px",marginBottom:16,fontSize:12.5,color:"#92400e",display:"flex",alignItems:"flex-start",gap:8,lineHeight:1.5 }}><AlertTriangle size={14} style={{flexShrink:0,marginTop:1}}/> Pengguna tidak mengisi No. HP - notifikasi WhatsApp tidak tersedia.</div>
            )}
            <button onClick={onClose} style={{ width:"100%",padding:"10px",borderRadius:8,fontSize:13,fontWeight:600,border:"1px solid #e2e8f0",background:"#fff",color:"#64748b",cursor:"pointer",fontFamily:"inherit",minHeight:44 }}>Tutup</button>
          </div>
        ) : (
          <>
            <div style={{ padding:"12px 20px",background:"#fffbeb",borderBottom:"1px solid #fde68a",display:"flex",alignItems:"center",gap:12,flexWrap:"wrap" }}>
              <div style={{ width:40,height:40,borderRadius:10,background:"linear-gradient(135deg,#92400e,#b45309)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:14,fontWeight:800,color:"#fff",flexShrink:0 }}>{initials(user.nama)}</div>
              <div style={{ flex:1,minWidth:0 }}>
                <div style={{ fontSize:14,fontWeight:700,color:"#0f172a" }}>{user.nama}</div>
                <div style={{ fontSize:12,color:"#78350f",wordBreak:"break-all" }}>{user.email}</div>
              </div>
              <span style={{ fontSize:10.5,fontWeight:600,padding:"3px 8px",borderRadius:6,background:"#fef3c7",color:"#92400e",border:"1px solid #fde68a",whiteSpace:"nowrap" }}>{role==="kabkota"?"Kesbangpol Kab/Kota":role==="fkdm"?"FKDM":role}</span>
            </div>
            <div style={{ padding:"18px 20px 0" }}>
              <div style={{ fontSize:11,fontWeight:700,textTransform:"uppercase",letterSpacing:".08em",color:"#64748b",marginBottom:12 }}>Data Pendaftar</div>
              <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:"12px 16px",marginBottom:16 }}>
                <div><div style={lbl}><Hash size={9}/> NIK</div><div style={{...val,fontFamily:"monospace",fontSize:12.5}}>{user.nik||"-"}</div></div>
                {isKabkota && <div><div style={lbl}><BadgeCheck size={9}/> NIP</div><div style={nip?{...val,fontFamily:"monospace",fontSize:12.5}:{...val,color:"#94a3b8",fontStyle:"italic",fontWeight:400}}>{nip||"Belum diisi"}</div></div>}
                <div><div style={lbl}><Phone size={9}/> No. HP</div>{user.no_hp?<div style={val}>{user.no_hp}</div>:<div style={{...val,color:"#94a3b8",fontStyle:"italic",fontWeight:400}}>Tidak diisi</div>}</div>
                <div><div style={lbl}><CalendarDays size={9}/> Tanggal Daftar</div><div style={val}>{tanggal}</div></div>
                {needsKab&&(user.kbu_nama_kab||user.fkdm_nama_kab)&&<div style={{ gridColumn:"1/-1" }}><div style={lbl}><MapPin size={9}/> Kabupaten/Kota</div><div style={val}>{user.kbu_nama_kab||user.fkdm_nama_kab}</div></div>}
              </div>
              <div style={{ height:1,background:"#f1f5f9",marginBottom:16 }}/>
              <div style={{ fontSize:11,fontWeight:700,textTransform:"uppercase",letterSpacing:".08em",color:"#64748b",marginBottom:12 }}>Konfirmasi Verifikasi</div>
              <div style={{ display:"flex",flexDirection:"column",gap:12,paddingBottom:4 }}>
                {needsKab && <div><label style={{ fontSize:11,fontWeight:600,color:"#475569",display:"block",marginBottom:5 }}>Kabupaten/Kota <span style={{color:"#ef4444"}}>*</span></label><select style={sel} value={form.kode_kab} onChange={e=>{ setForm({...form,kode_kab:e.target.value}); if(isKabkota) fetchVKuota(e.target.value); }}><option value="">Pilih Kabupaten/Kota</option>{kabupatenList.map(kab=><option key={kab.kode_kab} value={kab.kode_kab}>{kab.nama_kabkota}</option>)}</select></div>}
                {isKabkota && <div><label style={{ fontSize:11,fontWeight:600,color:"#475569",display:"block",marginBottom:5 }}>Jabatan <span style={{color:"#ef4444"}}>*</span></label><select style={sel} value={form.jabatan} onChange={e=>setForm({...form,jabatan:e.target.value})}><option value="operator" disabled={vKuota.operator}>{vKuota.operator?"Operator (slot penuh)":"Operator"}</option><option value="kepala" disabled={vKuota.kepala}>{vKuota.kepala?"Kepala (slot penuh)":"Kepala"}</option></select>{form.kode_kab&&vKuota.operator&&vKuota.kepala&&<div style={{marginTop:6,fontSize:11.5,color:"#ef4444",fontWeight:600}}>? Kabupaten/kota ini sudah memiliki operator dan kepala.</div>}</div>}
              </div>
            </div>
            <div style={{ padding:"16px 20px 20px",borderTop:"1px solid #f1f5f9",marginTop:20,display:"flex",gap:8,justifyContent:"space-between",flexWrap:"wrap" }}>
              <button onClick={handleTolak} disabled={saving} style={{ display:"inline-flex",alignItems:"center",gap:5,padding:"10px 14px",borderRadius:8,fontSize:13,fontWeight:600,border:"1px solid #fecaca",background:"#fef2f2",color:"#dc2626",cursor:"pointer",fontFamily:"inherit",minHeight:44 }}><Trash2 size={12}/> Tolak &amp; Hapus</button>
              <div style={{ display:"flex",gap:8 }}>
                <button onClick={onClose} style={{ padding:"10px 16px",borderRadius:8,fontSize:13,fontWeight:600,border:"1px solid #e2e8f0",background:"#fff",color:"#64748b",cursor:"pointer",fontFamily:"inherit",minHeight:44 }}>Batal</button>
                <button onClick={handleAktifkan} disabled={saving} style={{ padding:"10px 20px",borderRadius:8,fontSize:13,fontWeight:600,border:"none",background:saving?"#86efac":"#15803d",color:"#fff",cursor:saving?"not-allowed":"pointer",fontFamily:"inherit",display:"inline-flex",alignItems:"center",gap:6,minHeight:44 }}>
                  {saving?"Menyimpan...":<><ShieldCheck size={13}/> Aktifkan Akun</>}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>, document.body
  );
}

// --- MAIN PAGE -----------------------------------------------------------------
export default function KelolaPenggunaPage() {
  const router = useRouter();
  const [userName, setUserName]           = useState("");
  const [userRegion, setUserRegion]       = useState("");
  const [loading, setLoading]             = useState(true);
  const [error, setError]                 = useState("");
  const [activeTab, setActiveTab]         = useState("semua");
  const [allRows, setAllRows]             = useState([]);
  const [page, setPage]                   = useState(1);
  const [totalPages, setTotalPages]       = useState(1);
  const [tableLoading, setTableLoading]   = useState(false);
  const [searchText, setSearchText]       = useState("");
  const [roleFilter, setRoleFilter]       = useState("");
  const [kabFilter, setKabFilter]         = useState("");   // ? TAMBAHAN
  const [statusFilter, setStatusFilter]   = useState("");
  const [filterOpen, setFilterOpen]       = useState(true);
  const [detailOpen, setDetailOpen]       = useState(false);
  const [detail, setDetail]               = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [currentNik, setCurrentNik]       = useState(null);
  const [addOpen, setAddOpen]             = useState(false);
  const [addSaving, setAddSaving] = useState(false);
  const [showAddPw, setShowAddPw] = useState(false);
  const [addForm, setAddForm]             = useState({ name:"",email:"",nik:"",nip:"",role:"fkdm",jabatan:"operator",kode_kab:"",password:"" });
  const [kabupatenList, setKabupatenList] = useState([]);
  const [totalAll, setTotalAll] = useState(0);
  const [totalPending, setTotalPending] = useState(0);
  const [kabKuota, setKabKuota] = useState({ operator: false, kepala: false, fkdm: false });
  const [kabListFiltered, setKabListFiltered] = useState(null);
  const [kabListLoading, setKabListLoading]   = useState(false);
  const [verifikasiUser, setVerifikasiUser] = useState(null);

  const navItems = useMemo(() => ([
    { label:"Dashboard",          icon:Home,      href:"/dashboard-admin" },
    { label:"Persebaran Data",    icon:MapIcon,   href:"/admin/pemetaan" },
    { label:"Laporan",            icon:FileText,  href:"/admin/laporan" },
    { label:"Kelola Data Master", icon:Settings,  href:"/admin/master" },
    { label:"Kelola Pengguna",    icon:Users2,    active:true, href:"/admin/kelola-pengguna" },
    { label:"Akun",               icon:UserRound, href:"/akun" },
    { label:"Ganti Password",     icon:KeyRound,  href:"/ganti-password" },
    { label:"Keluar",             icon:LogOut,    href:"/logout-admin" },
  ]), []);

  useEffect(() => {
    api.get("/api/auth/me",{validateStatus:()=>true}).then(me=>{
      if(me.status===401){router.push("/login");return;}
      const u=me.data?.data||{}; setUserName(u.name||u.nama||"Admin"); setUserRegion(u.region||"Provinsi Sumatera Barat");
    }).catch(()=>{});
    api.get("/api/wilayah/kabupaten",{validateStatus:()=>true}).then(res=>{
      if(res.status>=200&&res.status<300) setKabupatenList(Array.isArray(res.data?.data)?res.data.data:[]);
    }).catch(()=>{});
        fetchList(1).finally(()=>setLoading(false));
    api.get("/api/admin/users",{params:{limit:1,status_akun:"false"},validateStatus:()=>true}).then(res=>{ if(res.data?.pagination) setTotalPending(res.data.pagination.total||0); }).catch(()=>{});
      }, [router]);



      const fetchList = async (pageNum=1, overrides={}) => {
        setTableLoading(true);
    try {
      const s = "search" in overrides ? overrides.search : searchText.trim();
      const r = "role" in overrides ? overrides.role : roleFilter;
      const k = "kab" in overrides ? overrides.kab : kabFilter;
      const st = "status" in overrides ? overrides.status : statusFilter;
      const params={page:pageNum,limit:10};
      if(s) params.search=s;
      if(r) params.role_type=r;
      if(k) params.kode_kab=k;
      if(st) params.status_akun=st==="aktif"?"true":"false";
      const resp=await api.get("/api/admin/users",{params,validateStatus:()=>true});
      if(resp.status===401){router.push("/login");return;}
      if(resp.status>=200&&resp.status<300){
        setAllRows(Array.isArray(resp.data?.data)?resp.data.data:[]);
        const pg=resp.data?.pagination; setPage(pg?.page||pageNum); setTotalPages(pg?.totalPages||1); if(!params.status_akun) setTotalAll(pg?.total||0); if(params.status_akun==="false") setTotalPending(pg?.total||0); setError("");
      } else { setAllRows([]); setError(resp.data?.message||`Gagal memuat data (${resp.status})`); }
    } catch(e) { setAllRows([]); setError(e.message||"Terjadi kesalahan"); } finally { setTableLoading(false); }
  };

      useAutoRefresh(() => fetchList(1, {search:"", role:"", kab:"", status:""}), ["user_baru", "user_updated"]);

  const openDetail = useCallback((nik)=>{
    if(!nik) return; setCurrentNik(nik); setDetail(null); setDetailLoading(true); setDetailOpen(true);
    api.get(`/api/admin/users/${nik}`,{validateStatus:()=>true}).then(resp=>{
      if(resp.status>=200&&resp.status<300) setDetail(resp.data?.data||null);
    }).catch(()=>{}).finally(()=>setDetailLoading(false));
  },[]);

  const closeDetail = useCallback(()=>{ setDetailOpen(false); setDetail(null); setCurrentNik(null); },[]);

  // ? PERBAIKAN: reset kabFilter juga + include kabFilter di hasFilter
  const handleReset = () => { setSearchText(""); setRoleFilter(""); setKabFilter(""); setStatusFilter(""); fetchList(1, {search:"", role:"", kab:"", status:""}); };
  const hasFilter   = searchText.trim() || roleFilter || kabFilter || statusFilter;

  const fetchKuota = async (kode_kab) => {
    if (!kode_kab) { setKabKuota({ operator: false, kepala: false, fkdm: false }); return; }
    try {
      const res = await api.get(`/api/admin/users/checkKuota?kode_kab=${kode_kab}`, { validateStatus: () => true });
      if (res.status >= 200 && res.status < 300) {
        const d = res.data?.data;
        setKabKuota({ operator: d?.operator?.tersedia === 0, kepala: d?.kepala?.tersedia === 0, fkdm: d?.fkdm?.tersedia === 0 });
      }
    } catch {}
  };

  const fetchKabFiltered = async (role, jabatan) => {
    if (role === "admin") { setKabListFiltered([]); return; }
    setKabListLoading(true);
    try {
      const kuotaRole = role === "fkdm" ? "fkdm" : jabatan;
      const res = await api.get(`/api/wilayah/kabupaten/tersedia?role=${kuotaRole}`, { validateStatus:()=>true });
      if (res.status >= 200 && res.status < 300) setKabListFiltered(Array.isArray(res.data?.data) ? res.data.data : []);
      else setKabListFiltered([]);
    } catch { setKabListFiltered([]); } finally { setKabListLoading(false); }
  };

  const createUser = async () => {
    const {name,email,nik,nip,role,jabatan,kode_kab,password}=addForm;
    const noHp=addForm.no_hp.trim();
    if(!name.trim()||!email.trim()||!nik.trim()){alert("Nama, email, dan NIK wajib diisi");return;}
    if(!noHp){alert("No. HP wajib diisi");return;}
    if(noHp.length>15){alert("No. HP maksimal 15 karakter");return;}
    if(!/^\d{16}$/.test(nik.trim())){alert("NIK harus tepat 16 digit angka");return;}
    if(role==="kabkota"&&!/^\d{18}$/.test((nip||"").trim())){alert("NIP wajib 18 digit untuk Kesbangpol Kab/Kota");return;}
    if(role!=="admin"&&!kode_kab){alert("Kabupaten/Kota wajib dipilih");return;}
    if(!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/.test(password)){alert("Password min. 8 karakter, huruf besar, kecil & angka");return;}
    setAddSaving(true);
    try {
      const resp=await api.post("/api/admin/users",{nama:name.trim(),email:email.trim().toLowerCase(),password,role_type:role,nik:nik.trim(),kode_prov:role==="admin"?"13":undefined,no_hp:noHp,kode_kab:role!=="admin"?kode_kab:undefined,jabatan:role==="kabkota"?jabatan:undefined,nip:role!=="fkdm"?nip.trim()||undefined:undefined},{validateStatus:()=>true});
      if(resp.status>=200&&resp.status<300){
        setAddOpen(false); setAddForm({name:"",email:"",nik:"",nip:"",no_hp:"",role:"fkdm",jabatan:"operator",kode_kab:"",password:""}); setSearchText(""); setRoleFilter(""); setKabFilter(""); setStatusFilter(""); fetchList(1, {search:"", role:"", kab:"", status:""});
      } else alert(resp.data?.message||"Gagal membuat pengguna");
    } catch(e) { alert(e.message||"Terjadi kesalahan"); } finally { setAddSaving(false); }
  };

  const getRoleInfo = (r) => {
    const role=r.role_type||r.role||""; const j=r.kbu_jabatan||r.jabatan||"";
    if(role==="admin")   return {label:"Admin",                                                               bg:"#eff6ff",color:"#1d4ed8"};
    if(role==="fkdm")    return {label:"FKDM",                                                                bg:"#f0fdf4",color:"#15803d"};
    if(role==="kabkota") return {label:`Kesbangpol${j?` - ${j.charAt(0).toUpperCase()+j.slice(1)}`:""}`,     bg:"#faf5ff",color:"#7c3aed"};
    return {label:role||"-",bg:"#f9fafb",color:"#374151"};
  };
  const getWilayah  = (r) => { if(r.role_type==="admin"||r.role==="admin") return "Prov. Sumatera Barat"; return r.kbu_nama_kab||r.fkdm_nama_kab||r.nama_kabkota||r.region||"-"; };
  const isRowAktif  = (r) => r.status_akun!==false&&r.status_akun!==0;
  const pendingRows = allRows.filter(r=>!isRowAktif(r));
  const aktifRows   = allRows.filter(r=>isRowAktif(r));
  const filteredRows = activeTab==="pending"?pendingRows:
    statusFilter===""?allRows:
    statusFilter==="aktif"?allRows.filter(r=>isRowAktif(r)):
    allRows.filter(r=>!isRowAktif(r));
  const displayRows = filteredRows;

  if (loading) return <div className="min-vh-100 d-flex align-items-center justify-content-center"><div className="spinner-border text-primary"/></div>;

  return (
    <DashboardLayout logoSrc="/logo-sumbar.png" logoAlt="Logo Kesbangpol Sumbar" organization="Badan Kesbangpol" subOrganization="Provinsi Sumatera Barat" navItems={navItems} userName={userName} userRegion={userRegion} headerTitle="Kelola Pengguna">

      <style jsx global>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
        * { box-sizing: border-box; }
        .kp-tabs { display:flex; gap:6px; overflow-x:auto; -webkit-overflow-scrolling:touch; scrollbar-width:none; padding-bottom:2px; }
        .kp-tabs::-webkit-scrollbar { display:none; }
        .kp-tab { display:inline-flex; align-items:center; gap:6px; padding:9px 16px; border-radius:10px; font-size:13px; font-weight:600; border:1.5px solid #e2e8f0; cursor:pointer; white-space:nowrap; font-family:inherit; background:#fff; color:#64748b; min-height:44px; flex-shrink:0; transition:all .15s; }
        .kp-tab:hover { border-color:#94a3b8; color:#334155; }
        .kp-tab.act-semua   { background:#1e3a8a; color:#fff; border-color:#1e3a8a; box-shadow:0 2px 8px rgba(30,58,138,.25); }
        .kp-tab.act-pending { background:#b45309; color:#fff; border-color:#b45309; box-shadow:0 2px 8px rgba(180,83,9,.25); }
        .kp-badge { padding:1px 7px; border-radius:99px; font-size:10.5px; font-weight:700; line-height:1.4; }
        .kp-filter-card { background:#fff; border:1.5px solid #e2e8f0; border-radius:14px; box-shadow:0 2px 12px rgba(15,23,42,.06); overflow:hidden; margin-bottom:16px; }
        .kp-filter-toggle { width:100%; padding:14px 18px; display:flex; align-items:center; justify-content:space-between; background:none; border:none; cursor:pointer; font-family:inherit; min-height:52px; transition:background .15s; }
        .kp-filter-toggle:hover { background:#f8fafc; }
        .kp-filter-body { padding:16px 18px 20px; border-top:1.5px solid #f1f5f9; }
        .kp-filter-row { display:grid; grid-template-columns:1fr 1fr; gap:14px; }
        @media(max-width:768px) { .kp-filter-row { grid-template-columns:1fr 1fr; } }
        @media(max-width:500px) { .kp-filter-row { grid-template-columns:1fr; gap:10px; } }
        .kp-search-wrap { position:relative; }
        .kp-search-wrap svg { position:absolute; left:12px; top:50%; transform:translateY(-50%); color:#94a3b8; pointer-events:none; }
        .kp-search-inp { width:100%; padding:10px 12px 10px 36px; border-radius:10px; border:1.5px solid #e2e8f0; font-size:16px; outline:none; background:#f8fafc; font-family:inherit; color:#0f172a; min-height:46px; transition:border-color .15s, box-shadow .15s, background .15s; }
        .kp-search-inp:focus { border-color:#1e3a8a; background:#fff; box-shadow:0 0 0 3px rgba(30,58,138,.08); }
        .kp-search-inp::placeholder { color:#94a3b8; }
        .kp-sel { width:100%; padding:10px 12px; border-radius:10px; border:1.5px solid #e2e8f0; font-size:16px; outline:none; background:#f8fafc; font-family:inherit; color:#0f172a; min-height:46px; appearance:auto; cursor:pointer; transition:border-color .15s, background .15s; }
        .kp-sel:focus { border-color:#1e3a8a; background:#fff; box-shadow:0 0 0 3px rgba(30,58,138,.08); }
        .kp-flbl { font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:.09em; color:#64748b; margin-bottom:7px; display:flex; align-items:center; gap:5px; }
        .kp-filter-actions { display:flex; align-items:center; justify-content:space-between; margin-top:18px; padding-top:16px; border-top:1.5px solid #f1f5f9; gap:10px; flex-wrap:wrap; }
        .kp-filter-hint { font-size:11.5px; color:#94a3b8; display:flex; align-items:center; gap:5px; }
        .kp-btn { display:inline-flex; align-items:center; gap:6px; padding:10px 18px; border-radius:10px; font-size:13px; font-weight:600; font-family:inherit; cursor:pointer; border:1.5px solid #e2e8f0; background:#fff; color:#475569; min-height:44px; transition:all .15s; white-space:nowrap; }
        .kp-btn:hover { border-color:#94a3b8; color:#0f172a; }
        .kp-btn-primary { background:#1e3a8a; color:#fff; border-color:#1e3a8a; box-shadow:0 2px 6px rgba(30,58,138,.2); }
        .kp-btn-primary:hover { background:#1e40af; border-color:#1e40af; }
        .kp-btn-danger  { background:#fef2f2; color:#dc2626; border-color:#fecaca; }
        .kp-btn-danger:hover  { background:#fee2e2; }
        .kp-active-chip { display:inline-flex; align-items:center; gap:5px; padding:3px 10px; border-radius:99px; font-size:11px; font-weight:700; background:#1e3a8a; color:#fff; }
        .kp-table-wrap { background:#fff; border-radius:14px; border:1.5px solid #e2e8f0; box-shadow:0 2px 10px rgba(15,23,42,.06); overflow:hidden; }
        .kp-table { width:100%; border-collapse:collapse; font-size:13px; min-width:560px; }
        .kp-table th { padding:11px 14px; text-align:left; font-size:10.5px; font-weight:700; text-transform:uppercase; letter-spacing:.07em; color:#64748b; background:#f8fafc; border-bottom:1.5px solid #e2e8f0; white-space:nowrap; }
        .kp-table td { padding:13px 14px; border-bottom:1px solid #f1f5f9; vertical-align:middle; }
        .kp-table tbody tr:last-child td { border-bottom:none; }
        .kp-table tbody tr { transition:background .12s; }
        .kp-table tbody tr:hover td { background:#f8fafc; }
        .eye-cell { text-align:center; cursor:pointer; }
        .eye-wrap { display:inline-flex; align-items:center; justify-content:center; width:36px; height:36px; border-radius:8px; border:1.5px solid #e2e8f0; background:#fff; transition:all .15s; }
        .eye-cell:hover .eye-wrap { background:#eff6ff; border-color:#93c5fd; }
        .kp-tbl-footer { display:flex; justify-content:space-between; align-items:center; padding:11px 16px; border-top:1.5px solid #f1f5f9; background:#fafafa; flex-wrap:wrap; gap:8px; }
        .pg-btn { padding:9px 14px; border-radius:8px; font-size:12.5px; font-weight:600; border:1.5px solid #e2e8f0; background:#fff; color:#475569; cursor:pointer; font-family:inherit; min-height:40px; transition:all .15s; }
        .pg-btn:hover:not(:disabled) { border-color:#1e3a8a; color:#1e3a8a; background:#eff6ff; }
        .pg-btn:disabled { opacity:.35; cursor:not-allowed; }
        @media(max-width:480px) {
          .kp-page-header { flex-direction:column; align-items:flex-start !important; }
          .kp-page-header-right { width:100%; }
          .kp-page-header-right .kp-btn-primary { width:100%; justify-content:center; }
          .kp-tabs { gap:4px; }
          .kp-tab { padding:8px 12px; font-size:12px; }
        }
        .form-control, .form-select { font-size:16px !important; min-height:46px; border-radius:8px; }
      `}</style>

      <div style={{ padding:"16px 4px 40px" }}>

        {/* -- PAGE HEADER -- */}
        <div className="kp-page-header" style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:18, gap:12, flexWrap:"wrap" }}>
          <div className="kp-tabs">
            <button className={`kp-tab ${activeTab==="semua"?"act-semua":""}`} onClick={()=>{ setActiveTab("semua"); fetchList(1, {status:""}); }}>
              <CheckCircle2 size={13}/> Semua
              <span className="kp-badge" style={{ background:activeTab==="semua"?"rgba(255,255,255,.25)":"#e2e8f0", color:activeTab==="semua"?"#fff":"#475569" }}>{totalAll}</span>
            </button>
            <button className={`kp-tab ${activeTab==="pending"?"act-pending":""}`} onClick={()=>{ setActiveTab("pending"); fetchList(1, {status:"nonaktif"}); }}>
              <Clock size={13}/> Menunggu Aktivasi
              {totalPending>0 && <span className="kp-badge" style={{ background:activeTab==="pending"?"rgba(255,255,255,.25)":"#fef3c7", color:activeTab==="pending"?"#fff":"#92400e" }}>{totalPending}</span>}
            </button>
          </div>
          <div className="kp-page-header-right">
            <button className="kp-btn kp-btn-primary" onClick={()=>{ setAddForm({name:"",email:"",nik:"",nip:"",no_hp:"",role:"fkdm",jabatan:"operator",kode_kab:"",password:""}); setKabKuota({operator:false,kepala:false,fkdm:false}); setKabListFiltered([]); setKabListLoading(true); setAddOpen(true); fetchKabFiltered("fkdm","operator"); }}>
              <Plus size={14}/> Tambah Pengguna
            </button>
          </div>
        </div>

        {/* -- FILTER CARD -- */}
        <div className="kp-filter-card">
          <button className="kp-filter-toggle" onClick={()=>setFilterOpen(p=>!p)}>
            <div style={{ display:"flex", alignItems:"center", gap:10 }}>
              <div style={{ width:32, height:32, borderRadius:8, background:"#eff6ff", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
                <SlidersHorizontal size={14} color="#1e3a8a"/>
              </div>
              <div style={{ textAlign:"left" }}>
                <div style={{ fontSize:13.5, fontWeight:700, color:"#0f172a", lineHeight:1 }}>Filter &amp; Pencarian</div>
                {!filterOpen && hasFilter && <div style={{ fontSize:11, color:"#1e3a8a", marginTop:3, fontWeight:600 }}>Filter aktif · klik untuk lihat</div>}
                {!filterOpen && !hasFilter && <div style={{ fontSize:11, color:"#94a3b8", marginTop:3 }}>Klik untuk buka filter</div>}
              </div>
              {hasFilter && filterOpen && <span className="kp-active-chip"><SlidersHorizontal size={9}/> Aktif</span>}
            </div>
            <div style={{ display:"flex", alignItems:"center", gap:8 }}>
              {hasFilter && !filterOpen && <span className="kp-active-chip"><SlidersHorizontal size={9}/> Aktif</span>}
              <div style={{ width:28, height:28, borderRadius:7, background:"#f1f5f9", display:"flex", alignItems:"center", justifyContent:"center" }}>
                {filterOpen ? <ChevronUp size={14} color="#64748b"/> : <ChevronDown size={14} color="#64748b"/>}
              </div>
            </div>
          </button>

          {filterOpen && (
            <div className="kp-filter-body">
              {/* ? 3 kolom sekarang */}
              <div className="kp-filter-row">
                {/* search */}
                <div>
                  <label className="kp-flbl"><Search size={10}/> Nama / Email / NIK</label>
                  <div className="kp-search-wrap">
                    <input className="kp-search-inp" placeholder="Cari nama, email, atau NIK..."
                      value={searchText} onChange={e=>setSearchText(e.target.value)} autoComplete="off" name="search_dummy_ef0695e4" onAnimationStart={e=>{ if(e.animationName==="onAutoFillStart") setSearchText(""); }}
                      onKeyDown={e=>e.key==="Enter"&&fetchList(1)}/>
                  </div>
                </div>
                {/* role filter */}
                <div>
                  <label className="kp-flbl"><Users2 size={10}/> Role Pengguna</label>
                  <select className="kp-sel" value={roleFilter} onChange={e=>setRoleFilter(e.target.value)}>
                    <option value="">Semua Role</option>
                    <option value="fkdm">FKDM</option>
                    <option value="kabkota">Kesbangpol Kab/Kota</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
                {/* status filter */}
                {activeTab!=="pending" && <div>
                  <label className="kp-flbl"><ShieldCheck size={10}/> Status Akun</label>
                  <select className="kp-sel" value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}>
                    <option value="">Semua Status</option>
                    <option value="aktif">Aktif</option>
                    <option value="nonaktif">Nonaktif</option>
                  </select>
                </div>}
                {/* ? TAMBAHAN: kabupaten filter */}
                <div>
                  <label className="kp-flbl"><MapPin size={10}/> Kabupaten/Kota</label>
                  <select className="kp-sel" value={kabFilter} onChange={e=>setKabFilter(e.target.value)}>
                    <option value="">Semua Kabupaten</option>
                    {kabupatenList.map(kab=>(
                      <option key={kab.kode_kab} value={kab.kode_kab}>{kab.nama_kabkota}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="kp-filter-actions">
                <span className="kp-filter-hint">
                  <Hash size={11}/>
                  {tableLoading ? "Memuat..." : `${displayRows.length} pengguna ditemukan`}
                </span>
                <div style={{ display:"flex", gap:8 }}>
                  {hasFilter && (
                    <button className="kp-btn kp-btn-danger" onClick={handleReset}>
                      <X size={12}/> Reset
                    </button>
                  )}
                  <button className="kp-btn kp-btn-primary" onClick={()=>fetchList(1)}>
                    <Search size={13}/> Cari
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {error && <div className="alert alert-danger py-2 mb-3" style={{ borderRadius:8,fontSize:13 }}>{error}</div>}

        {/* -- TABLE -- */}
        <div className="kp-table-wrap">
          {tableLoading
            ? <div style={{ padding:"52px 0",textAlign:"center",color:"#94a3b8",fontSize:13 }}><div className="spinner-border spinner-border-sm me-2"/>Memuat data...</div>
            : displayRows.length===0
              ? <div style={{ padding:"52px 0",textAlign:"center" }}>
                  {activeTab==="pending"
                    ? <><CheckCircle2 size={34} color="#86efac" style={{marginBottom:10}}/><div style={{color:"#64748b",fontSize:13,fontWeight:600}}>Tidak ada pendaftaran yang menunggu aktivasi.</div><div style={{color:"#94a3b8",fontSize:12,marginTop:4}}>Semua pengguna sudah diverifikasi.</div></>
                    : <><Users2 size={34} color="#cbd5e1" style={{marginBottom:10}}/><div style={{color:"#64748b",fontSize:13,fontWeight:600}}>Belum ada pengguna aktif.</div></>}
                </div>
              : <div style={{ overflowX:"auto",WebkitOverflowScrolling:"touch" }}>
                  <table className="kp-table">
                    <thead>
                      <tr>
                        <th>Pengguna</th>
                        <th>NIK</th>
                        <th>Role</th>
                        <th>Wilayah</th>
                        {activeTab==="semua" && <th style={{textAlign:"center"}}>Status</th>}
                        <th style={{textAlign:"center"}}>Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {displayRows.map((r,idx)=>{
                        const nik=r.nik||r.NIK||"";
                        const {label,bg,color}=getRoleInfo(r);
                        const aktif=isRowAktif(r);
                        return (
                          <tr key={nik||idx}>
                            <td style={{minWidth:170}}>
                              <div style={{display:"flex",alignItems:"center",gap:10}}>
                                <div style={{width:34,height:34,borderRadius:9,background:"linear-gradient(135deg,#1e3a8a,#2563eb)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:12,fontWeight:800,color:"#fff",flexShrink:0}}>{initials(r.nama||r.name)}</div>
                                <div style={{minWidth:0}}>
                                  <div style={{fontWeight:700,color:"#0f172a",fontSize:13,lineHeight:1.3,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis",maxWidth:160}}>{r.nama||r.name||"-"}</div>
                                  <div style={{color:"#94a3b8",fontSize:11,marginTop:1,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis",maxWidth:160}}>{r.email||""}</div>
                                </div>
                              </div>
                            </td>
                            <td style={{minWidth:140}}><span style={{fontFamily:"monospace",fontSize:12,color:"#475569"}}>{nik||"-"}</span></td>
                            <td style={{minWidth:120}}><span style={{display:"inline-block",padding:"3px 9px",borderRadius:6,fontSize:11.5,fontWeight:600,background:bg,color,whiteSpace:"nowrap"}}>{label}</span></td>
                            <td style={{fontSize:12.5,color:"#475569",minWidth:130}}>{getWilayah(r)}</td>
                            {activeTab==="semua" && (
                              <td style={{textAlign:"center",minWidth:80}}>
                                <span style={{display:"inline-flex",alignItems:"center",gap:4,padding:"3px 9px",borderRadius:6,fontSize:11,fontWeight:600,whiteSpace:"nowrap",background:aktif?"#f0fdf4":"#f1f5f9",color:aktif?"#15803d":"#64748b",border:`1px solid ${aktif?"#bbf7d0":"#e2e8f0"}`}}>
                                  {aktif?<><ShieldCheck size={9}/> Aktif</>:<><ShieldOff size={9}/> Nonaktif</>}
                                </span>
                              </td>
                            )}
                            <td style={{textAlign:"center",minWidth:activeTab==="pending"?130:52}}>
                              {activeTab==="pending"
                                ? <button onClick={()=>setVerifikasiUser(r)} style={{display:"inline-flex",alignItems:"center",gap:5,padding:"8px 12px",borderRadius:8,fontSize:12,fontWeight:600,border:"1.5px solid #bbf7d0",background:"#f0fdf4",color:"#15803d",cursor:"pointer",fontFamily:"inherit",whiteSpace:"nowrap",minHeight:40,transition:"all .15s"}}
                                    onMouseEnter={e=>{e.currentTarget.style.background="#dcfce7";e.currentTarget.style.borderColor="#86efac";}}
                                    onMouseLeave={e=>{e.currentTarget.style.background="#f0fdf4";e.currentTarget.style.borderColor="#bbf7d0";}}>
                                    <ShieldCheck size={12}/> Verifikasi
                                  </button>
                                : <span className="eye-cell" onClick={()=>openDetail(nik)}>
                                    <span className="eye-wrap"><Eye size={14} color="#3b82f6"/></span>
                                  </span>}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
          }
          {!tableLoading && displayRows.length>0 && (
            <div className="kp-tbl-footer">
              <span style={{fontSize:12,color:"#94a3b8"}}>
                {activeTab==="pending"
                  ? `${pendingRows.length} menunggu aktivasi`
                  : <>Hal. <strong style={{color:"#1e3a8a"}}>{page}</strong> / <strong style={{color:"#1e3a8a"}}>{totalPages}</strong> &nbsp;◆&nbsp; {aktifRows.length} pengguna</>}
              </span>
              {activeTab==="semua" && (
                <div style={{display:"flex",gap:6}}>
                  <button className="pg-btn" disabled={page<=1||tableLoading} onClick={()=>fetchList(page-1)}>← Sebelumnya</button>
                  <button className="pg-btn" disabled={page>=totalPages||tableLoading} onClick={()=>fetchList(page+1)}>Selanjutnya →</button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* -- MODALS -- */}
      {detailOpen && (
        <DetailModal detail={detail} loading={detailLoading} onClose={closeDetail} kabupatenList={kabupatenList}
          onRefresh={()=>{ fetchList(page); if(currentNik) openDetail(currentNik); }}/>
      )}
      {verifikasiUser && (
        <VerifikasiModal user={verifikasiUser} kabupatenList={kabupatenList}
          onClose={()=>setVerifikasiUser(null)} onRefreshOnly={()=>fetchList(1,{search:"",role:"",kab:"",status:""})}/>
      )}

      {/* -- ADD USER MODAL -- */}
      {addOpen && typeof window!=="undefined" && createPortal(
        <div style={{position:"fixed",inset:0,zIndex:999999,background:"rgba(15,23,42,.4)",backdropFilter:"blur(6px)",WebkitBackdropFilter:"blur(6px)",display:"flex",alignItems:"center",justifyContent:"center",padding:16}} onClick={()=>setAddOpen(false)}>
          <div style={{width:560,maxWidth:"95vw",maxHeight:"92vh",overflowY:"auto",WebkitOverflowScrolling:"touch",background:"#fff",borderRadius:16,boxShadow:"0 20px 60px rgba(15,23,42,.18)"}} onClick={e=>e.stopPropagation()}>
            <div style={{padding:"18px 20px",borderBottom:"1px solid #f1f5f9",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
              <div>
                <div style={{fontSize:11,fontWeight:600,textTransform:"uppercase",letterSpacing:".08em",color:"#94a3b8",marginBottom:2}}>Manajemen Pengguna</div>
                <div style={{fontSize:16,fontWeight:700,color:"#0f172a"}}>Tambah Pengguna Baru</div>
              </div>
              <button onClick={()=>setAddOpen(false)} style={{width:36,height:36,borderRadius:8,background:"#f1f5f9",border:"none",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",color:"#64748b"}}><X size={13}/></button>
            </div>
            <div style={{padding:20}}>
              <div className="row g-3">
                <div className="col-12 col-md-6"><label style={{fontSize:11.5,fontWeight:600,color:"#475569",marginBottom:4,display:"block"}}>Nama Lengkap <span style={{color:"#ef4444"}}>*</span></label><input className="form-control" value={addForm.name} onChange={e=>setAddForm({...addForm,name:e.target.value})} placeholder="Nama lengkap"/></div>
                <div className="col-12 col-md-6"><label style={{fontSize:11.5,fontWeight:600,color:"#475569",marginBottom:4,display:"block"}}>Email <span style={{color:"#ef4444"}}>*</span></label><input type="email" className="form-control" value={addForm.email} onChange={e=>setAddForm({...addForm,email:e.target.value})} placeholder="alamat@email.com"/></div>
                <div className="col-12 col-md-6"><label style={{fontSize:11.5,fontWeight:600,color:"#475569",marginBottom:4,display:"block"}}>NIK <span style={{color:"#ef4444"}}>*</span></label><input className="form-control" value={addForm.nik} maxLength={16} inputMode="numeric" onChange={e=>setAddForm({...addForm,nik:e.target.value.replace(/\D/g,"")})} placeholder="16 digit angka"/></div>
                {addForm.role!=="fkdm" && <div className="col-12 col-md-6"><label style={{fontSize:11.5,fontWeight:600,color:"#475569",marginBottom:4,display:"block"}}>NIP <span style={{color:"#ef4444"}}>*</span></label><input className="form-control" value={addForm.nip} maxLength={18} inputMode="numeric" onChange={e=>setAddForm({...addForm,nip:e.target.value.replace(/\D/g,"")})} placeholder="18 digit angka"/></div>}
                <div className="col-12 col-md-6"><label style={{fontSize:11.5,fontWeight:600,color:"#475569",marginBottom:4,display:"block"}}>No. HP</label><input className="form-control" value={addForm.no_hp} onChange={e=>setAddForm({...addForm,no_hp:e.target.value.replace(/\D/g,"")})} placeholder="Maks. 15 digit angka" maxLength={15} inputMode="numeric" required/></div><div className="col-12 col-md-6"><label style={{fontSize:11.5,fontWeight:600,color:"#475569",marginBottom:4,display:"block"}}>Peran <span style={{color:"#ef4444"}}>*</span></label><select className="form-select" value={addForm.role} onChange={e=>{ const nr=e.target.value; setAddForm({...addForm,role:nr,jabatan:"operator",kode_kab:""}); setKabKuota({operator:false,kepala:false,fkdm:false}); fetchKabFiltered(nr,"operator"); }}><option value="fkdm">FKDM</option><option value="kabkota">Kesbangpol Kab/Kota</option><option value="admin">Admin</option></select></div>
                {addForm.role==="kabkota" && <div className="col-12 col-md-6"><label style={{fontSize:11.5,fontWeight:600,color:"#475569",marginBottom:4,display:"block"}}>Jabatan <span style={{color:"#ef4444"}}>*</span></label><select className="form-select" value={addForm.jabatan} onChange={e=>{ setAddForm({...addForm,jabatan:e.target.value,kode_kab:""}); fetchKabFiltered("kabkota",e.target.value); }}><option value="operator" disabled={kabKuota.operator}>{kabKuota.operator?"Operator (slot penuh)":"Operator"}</option><option value="kepala" disabled={kabKuota.kepala}>{kabKuota.kepala?"Kepala (slot penuh)":"Kepala"}</option></select>{addForm.kode_kab&&kabKuota.operator&&kabKuota.kepala&&<div style={{marginTop:6,fontSize:11.5,color:"#ef4444",fontWeight:600}}>? Kabupaten/kota ini sudah memiliki operator dan kepala.</div>}</div>}
                {addForm.role!=="admin" && <div className="col-12"><label style={{fontSize:11.5,fontWeight:600,color:"#475569",marginBottom:4,display:"block"}}>Kabupaten/Kota <span style={{color:"#ef4444"}}>*</span></label><select className="form-select" value={addForm.kode_kab} onChange={e=>{ setAddForm({...addForm,kode_kab:e.target.value}); if(addForm.role==="kabkota"||addForm.role==="fkdm") fetchKuota(e.target.value); }} disabled={kabListLoading}><option value="">{kabListLoading?"Memuat...":"Pilih Kabupaten/Kota"}</option>{(kabListFiltered||[]).map(kab=><option key={kab.kode_kab} value={kab.kode_kab}>{kab.nama_kabkota}</option>)}</select>{!kabListLoading&&kabListFiltered!==null&&kabListFiltered.length===0&&addForm.role!=="admin"&&<div style={{fontSize:11.5,color:"#ef4444",marginTop:4,fontWeight:600}}>Tidak ada slot tersedia. Semua kabupaten/kota sudah penuh untuk role ini.</div>}</div>}
                <div className="col-12"><label style={{fontSize:11.5,fontWeight:600,color:"#475569",marginBottom:4,display:"block"}}>Password <span style={{color:"#ef4444"}}>*</span></label><div style={{position:"relative"}}><input type={showAddPw?"text":"password"} className="form-control" value={addForm.password} onChange={e=>setAddForm({...addForm,password:e.target.value})} placeholder="Min. 8 karakter, huruf besar, kecil & angka" style={{paddingRight:44}}/><button type="button" onClick={()=>setShowAddPw(p=>!p)} style={{position:"absolute",right:10,top:"50%",transform:"translateY(-50%)",background:"none",border:"none",cursor:"pointer",color:"#94a3b8",padding:0,display:"flex",alignItems:"center"}}>{showAddPw?<EyeOff size={16}/>:<Eye size={16}/>}</button></div></div>
              </div>
              <div style={{display:"flex",gap:8,justifyContent:"flex-end",marginTop:20,paddingTop:16,borderTop:"1px solid #f1f5f9",flexWrap:"wrap"}}>
                <button onClick={()=>setAddOpen(false)} style={{padding:"10px 18px",borderRadius:8,fontSize:13,fontWeight:600,border:"1px solid #e2e8f0",background:"#fff",color:"#64748b",cursor:"pointer",fontFamily:"inherit",minHeight:44}}>Batal</button>
                <button onClick={createUser} disabled={addSaving} style={{padding:"10px 22px",borderRadius:8,fontSize:13,fontWeight:600,border:"none",background:addSaving?"#93c5fd":"#1e3a8a",color:"#fff",cursor:addSaving?"not-allowed":"pointer",fontFamily:"inherit",display:"inline-flex",alignItems:"center",gap:7,minHeight:44}}>
                  {addSaving?<><div className="spinner-border spinner-border-sm" style={{width:13,height:13,borderWidth:2}}/>Menyimpan...</>:"Simpan Pengguna"}
                </button>
              </div>
            </div>
          </div>
        </div>, document.body
      )}
    </DashboardLayout>
  );
}
