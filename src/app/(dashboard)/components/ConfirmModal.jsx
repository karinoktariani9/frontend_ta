import { useEffect } from "react";

export default function ConfirmModal({ open, title, message, onConfirm, onCancel, confirmText = "Ya, Lanjutkan", confirmColor = "#dc2626" }) {
  useEffect(() => {
    if (open) document.body.style.overflow = "hidden";
    else document.body.style.overflow = "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  if (!open) return null;
  return (
    <div style={{ position:"fixed",inset:0,zIndex:99999,background:"rgba(0,0,0,.45)",display:"flex",alignItems:"center",justifyContent:"center",padding:16,backdropFilter:"blur(4px)" }}
      onClick={onCancel}>
      <div style={{ background:"#fff",borderRadius:20,padding:"32px 36px",width:"100%",maxWidth:380,textAlign:"center",boxShadow:"0 20px 60px rgba(0,0,0,.2)" }}
        onClick={e=>e.stopPropagation()}>
        <div style={{ width:56,height:56,borderRadius:"50%",background:"#fef2f2",border:"2px solid #fecaca",display:"flex",alignItems:"center",justifyContent:"center",margin:"0 auto 14px" }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#dc2626" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
            <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
          </svg>
        </div>
        <div style={{ fontSize:17,fontWeight:700,color:"#0f172a",marginBottom:8 }}>{title || "Konfirmasi"}</div>
        {message && <div style={{ fontSize:13,color:"#64748b",marginBottom:24,lineHeight:1.6 }}>{message}</div>}
        <div style={{ display:"flex",flexDirection:"column",gap:10 }}>
          <button onClick={onConfirm} style={{ width:"100%",padding:"11px",borderRadius:10,border:"none",background:`linear-gradient(135deg,${confirmColor},${confirmColor}cc)`,color:"#fff",fontSize:14,fontWeight:700,cursor:"pointer" }}>
            {confirmText}
          </button>
          <button onClick={onCancel} style={{ width:"100%",padding:"11px",borderRadius:10,border:"1.5px solid #e2e8f0",background:"#fff",color:"#475569",fontSize:14,fontWeight:600,cursor:"pointer" }}>
            Batal
          </button>
        </div>
      </div>
    </div>
  );
}
