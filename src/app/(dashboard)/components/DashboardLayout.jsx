"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import api from "@/lib/axios";
import { useAutoRefresh } from "@/lib/useSocket";
import { Bell, X, Clock, CheckCircle2, AlertTriangle, FileText, Info, ChevronRight } from "lucide-react";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

// ─── Notif helpers ────────────────────────────────────────────────────────────
function getNotifMeta(tipe = "", judul = "") {
  const t = (tipe + " " + judul).toLowerCase();
  if (t.includes("sla_warning") || t.includes("peringatan tindak lanjut"))
    return { Icon: AlertTriangle, color: "#f97316", bg: "#fff7ed", border: "#fed7aa" };
  if (t.includes("ditutup otomatis") || t.includes("force_close"))
    return { Icon: X,             color: "#7c3aed", bg: "#f5f3ff", border: "#ddd6fe" };
  if (t.includes("ditolak") || t.includes("tolak"))
    return { Icon: X,             color: "#dc2626", bg: "#fef2f2", border: "#fecaca" };
  if (t.includes("diterima") || t.includes("disetujui") || t.includes("selesai"))
    return { Icon: CheckCircle2,  color: "#16a34a", bg: "#f0fdf4", border: "#bbf7d0" };
  if (t.includes("pk") || t.includes("konflik") || t.includes("potensi"))
    return { Icon: AlertTriangle, color: "#d97706", bg: "#fffbeb", border: "#fde68a" };
  if (t.includes("sd") || t.includes("situasi"))
    return { Icon: FileText,      color: "#2563eb", bg: "#eff6ff", border: "#bfdbfe" };
  return   { Icon: Info,          color: "#6366f1", bg: "#eef2ff", border: "#c7d2fe" };
}

function formalize(text = "") {
  return text
    .replace(/\bLaporan SD\b/gi, "Laporan Situasi Daerah")
    .replace(/\bLaporan PK\b/gi, "Laporan Potensi Konflik");
}

function relTime(dateStr) {
  if (!dateStr) return null;
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1)  return "Baru saja";
  if (m < 60) return `${m} menit yang lalu`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} jam yang lalu`;
  const d = Math.floor(h / 24);
  if (d < 7)  return `${d} hari yang lalu`;
  return new Date(dateStr).toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" });
}

function initials(name) {
  if (!name) return "?";
  return name.trim().split(/\s+/).slice(0, 2).map(w => w[0]).join("").toUpperCase();
}

export default function DashboardLayout({
  logoSrc, logoAlt, organization, subOrganization,
  navItems, userName, userRegion, headerTitle, children,
  sidebarWidth = 260, rootClassName, hideNotif = false,
}) {
  const router = useRouter();

  const [displayName, setDisplayName] = useState(() => {
    if (userName) return userName;
    try {
      if (typeof window !== "undefined") {
        const raw = localStorage.getItem("user");
        if (raw) { const u = JSON.parse(raw); return u?.nama || u?.name || "Pengguna"; }
      }
    } catch {}
    return "";
  });

  const [displayRegion, setDisplayRegion] = useState(() => {
    if (userRegion) return userRegion;
    try {
      if (typeof window !== "undefined") {
        const raw = localStorage.getItem("user");
        if (raw) { const u = JSON.parse(raw); return u?.region || u?.kabupaten || u?.daerah || ""; }
      }
    } catch {}
    return "";
  });

  const [notifOpen,     setNotifOpen]     = useState(false);
  const [notifLoading,  setNotifLoading]  = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [notifError,    setNotifError]    = useState("");
  const [sidebarOpen,   setSidebarOpen]   = useState(false);
  const [ready,         setReady]         = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const notifRef = useRef(null);

  useEffect(() => { if (userName   && userName   !== displayName)   setDisplayName(userName);   }, [userName]);
  useEffect(() => { if (userRegion && userRegion !== displayRegion) setDisplayRegion(userRegion); }, [userRegion]);

  useEffect(() => {
    const onClick = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
        document.body.classList.remove("notif-open");
      }
    };
    if (notifOpen) document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [notifOpen]);

  const fetchNotif = () => {
    api.get("/api/notifications", { validateStatus: () => true }).then(resp => {
      if (resp.status >= 200 && resp.status < 300)
        setNotifications(Array.isArray(resp.data?.data) ? resp.data.data : Array.isArray(resp.data) ? resp.data : []);
    }).catch(() => {});
  };

  useEffect(() => { fetchNotif(); }, []);

  useEffect(() => {
    let sock = null;
    import('socket.io-client').then(({ io }) => {
      const token = localStorage.getItem('token');
      if (!token) return;
      sock = io(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001', {
        auth: { token },
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 1000,
      });
      sock.on('connect', () => {
        try {
          const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
          sock.emit('register', { userId: payload.nik || payload.id, role: payload.role_type || payload.role });
        } catch {}
      });
      sock.on('notification:new',      () => fetchNotif());
      sock.on('laporan_pk_baru',       () => fetchNotif());
      sock.on('laporan_sd_baru',       () => fetchNotif());
      sock.on('laporan_updated',       () => fetchNotif());
      sock.on('instruksi_baru',        () => fetchNotif());
      sock.on('notification:received', () => fetchNotif());
      sock.on('user_baru',             () => fetchNotif());
    });
    return () => { if (sock) sock.disconnect(); };
  }, []);

  useAutoRefresh(fetchNotif, ["laporan_pk_baru", "laporan_updated", "laporan_deleted", "instruksi_baru", "notification:received", "notification:new"]);

  useEffect(() => {
    const interval = setInterval(() => fetchNotif(), 30000);
    return () => clearInterval(interval);
  }, []);

  useLayoutEffect(() => { setReady(true); }, []);

  const formattedInstitution = (() => {
    let r = (displayRegion || "").toString().trim();
    if (!r) return "";
    let roleLower = "";
    try {
      if (typeof window !== "undefined") {
        const raw = localStorage.getItem("user");
        if (raw) { const u = JSON.parse(raw); roleLower = (u?.role || "").toString().toLowerCase(); }
      }
    } catch {}
    r = r.replace(/^\s*badan\s+kesbangpol\s+/i, "").trim();
    if (roleLower === "admin")   return "Provinsi Sumatera Barat";
    if (roleLower === "kabkota") return `Badan Kesbangpol ${r.replace(/^\s*(kabupaten|kota)\s+/i, "").trim() || r}`;
    if (roleLower === "fkdm")    return `FKDM ${r.replace(/^\s*(kabupaten|kota)\s+/i, "").trim() || r}`;
    return r;
  })();

  useEffect(() => {
    const handler = () => setShowLogoutModal(true);
    document.addEventListener("sitimdu:logout", handler);
    return () => document.removeEventListener("sitimdu:logout", handler);
  }, []);

  useEffect(() => {
    if (showLogoutModal) {
      document.body.style.overflow = "hidden";
      document.querySelectorAll(".leaflet-container").forEach(el => { el.style.pointerEvents = "none"; });
    } else {
      document.body.style.overflow = "";
      document.querySelectorAll(".leaflet-container").forEach(el => { el.style.pointerEvents = ""; });
    }
    return () => { document.body.style.overflow = ""; };
  }, [showLogoutModal]);

  const handleLogout = async () => {
    setShowLogoutModal(false);
    let ok = false;
    try { await api.post("/api/auth/logout"); ok = true; } catch {}
    try {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      document.cookie = "token=; Path=/; Max-Age=0";
    } finally { router.push(`/login?loggedout=${ok ? 1 : 0}`); }
  };

  const unreadCount = Array.isArray(notifications) ? notifications.filter(n => n?.is_read === false).length : 0;
  const hasUnread   = unreadCount > 0;

  const toggleNotif = async () => {
    if (!notifOpen) { document.body.classList.add("notif-open"); } else { document.body.classList.remove("notif-open"); }
    const next = !notifOpen;
    setNotifOpen(next);
    if (!next) return;
    try {
      setNotifLoading(true); setNotifError("");
      const resp = await api.get("/api/notifications", { validateStatus: () => true });
      if (resp.status >= 200 && resp.status < 300) {
        const list = Array.isArray(resp.data?.data) ? resp.data.data : Array.isArray(resp.data) ? resp.data : [];
        setNotifications(list);
        if (list.some(n => n?.is_read === false)) {
          try {
            await api.post("/api/notifications/read-all", {}, { validateStatus: () => true });
            setNotifications(prev => Array.isArray(prev) ? prev.map(n => n ? { ...n, is_read: true } : n) : prev);
          } catch {}
        }
      } else {
        setNotifications([]); setNotifError(resp.data?.message || "Gagal memuat notifikasi.");
      }
    } catch (e) { setNotifications([]); setNotifError(e?.message || "Gagal memuat notifikasi."); }
    finally { setNotifLoading(false); }
  };

  const handleNavClick = (e, href) => {
    if (href && href.includes('logout')) {
      e.preventDefault();
      setShowLogoutModal(true);
    }
  };

  if (!ready) return null;
  const sw = `${sidebarWidth}px`;

  return (
    <>
      <div className={`dl-root ${rootClassName || ""}`}>
        <style jsx global>{`
          @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
          *, *::before, *::after { box-sizing: border-box; }
          @media (max-width: 767px) { input, select, textarea { font-size: 16px !important; } }
          input, select, textarea, button { -webkit-tap-highlight-color: transparent; }
          .dl-root { display: flex; min-height: 100vh; font-family: 'Plus Jakarta Sans', sans-serif; background: #f0f2f7; }
          .dl-sidebar { width: ${sw}; min-width: ${sw}; flex: 0 0 ${sw}; height: 100vh; position: sticky; top: 0; overflow-y: auto; overflow-x: hidden; background: #ffffff; border-right: 1.5px solid #e4e9f5; box-shadow: 2px 0 20px rgba(12,26,78,.06); display: flex; flex-direction: column; scrollbar-width: none; transition: width .2s cubic-bezier(.4,0,.2,1); z-index: 200; }
          .dl-sidebar::-webkit-scrollbar { display: none; }
          .dl-sidebar-inner { display: flex; flex-direction: column; flex: 1; }
          .dl-logo-area { background: #fff; padding: 18px 16px; display: flex; align-items: center; gap: 12px; border-bottom: 1.5px solid #e4e9f5; }
          .dl-logo-ring { width: 44px; height: 44px; border-radius: 12px; background: #fff; border: 1.5px solid #e4e9f5; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
          .dl-org-wrap { min-width: 0; }
          .dl-org-name { font-size: 12px; font-weight: 800; color: #0c1a4e; letter-spacing: .4px; text-transform: uppercase; line-height: 1.3; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
          .dl-org-sub  { font-size: 9.5px; color: #94a3b8; letter-spacing: .7px; text-transform: uppercase; font-weight: 500; margin-top: 2px; }
          .dl-nav-section { padding: 16px 12px 0; }
          .dl-nav-label   { font-size: 9px; font-weight: 800; text-transform: uppercase; letter-spacing: .14em; color: #a0aec0; padding: 0 4px; margin-bottom: 4px; }
          .dl-nav         { display: flex; flex-direction: column; gap: 1px; }
          .dl-nav-item { display: flex; align-items: center; gap: 10px; padding: 10px 10px; border-radius: 9px; color: #52637a; font-size: 13px; font-weight: 500; text-decoration: none; cursor: pointer; border: none; background: none; width: 100%; text-align: left; transition: color .14s, background .14s; position: relative; min-height: 44px; }
          .dl-nav-item:hover { color: #0c1a4e; background: #f0f4ff; }
          .dl-nav-item.active { color: #1d4ed8; background: #eef2ff; font-weight: 700; }
          .dl-nav-item.active::after { content: ''; position: absolute; right: 0; top: 5px; bottom: 5px; width: 3px; border-radius: 3px 0 0 3px; background: #0c1a4e; }
          .dl-nav-icon { width: 32px; height: 32px; border-radius: 8px; flex-shrink: 0; display: flex; align-items: center; justify-content: center; color: #a0aec0; background: transparent; transition: background .14s, color .14s; }
          .dl-nav-item:hover  .dl-nav-icon { background: #e0e9ff; color: #1d4ed8; }
          .dl-nav-item.active .dl-nav-icon { background: #dbeafe; color: #0c1a4e; }
          .dl-nav-chevron { margin-left: auto; color: #c9d3e0; opacity: 0; transition: opacity .14s, transform .14s; }
          .dl-nav-item:hover  .dl-nav-chevron { opacity: 1; transform: translateX(2px); }
          .dl-nav-item.active .dl-nav-chevron { opacity: 1; color: #0c1a4e; transform: translateX(2px); }
          .dl-nav-item.logout:hover { color: #dc2626; background: #fff1f2; }
          .dl-nav-item.logout:hover .dl-nav-icon { background: #fee2e2; color: #dc2626; }
          .dl-nav-item.logout:hover .dl-nav-chevron { color: #dc2626; }
          @media(min-width: 577px) and (max-width: 900px) {
            .dl-sidebar { width: 64px !important; min-width: 64px !important; flex: 0 0 64px !important; }
            .dl-org-name,.dl-org-sub,.dl-nav-label,.dl-nav-item .dl-nav-text,.dl-nav-chevron,.dl-user-name,.dl-user-inst { display:none !important; }
            .dl-nav-item { justify-content: center; padding: 10px; }
            .dl-logo-area { justify-content: center; padding: 14px 8px; }
            .dl-org-wrap { display: none; }
          }
          @media(max-width: 576px) {
            .dl-sidebar { position: fixed !important; left: -${sw} !important; top: 0; width: ${sw} !important; min-width: ${sw} !important; flex: 0 0 ${sw} !important; height: 100vh !important; z-index: 1050; transition: left .22s cubic-bezier(.4,0,.2,1); box-shadow: 4px 0 28px rgba(0,0,0,.15); }
            .dl-sidebar.open { left: 0 !important; }
            .dl-org-name,.dl-org-sub,.dl-nav-label,.dl-nav-item .dl-nav-text,.dl-nav-chevron,.dl-user-name,.dl-user-inst { display: flex !important; }
            .dl-nav-item { justify-content: flex-start !important; padding: 10px 10px !important; }
            .dl-logo-area { justify-content: flex-start !important; padding: 20px 18px !important; }
            .dl-org-wrap { display: block !important; }
            .dl-backdrop { position: fixed; inset: 0; background: rgba(0,0,0,.4); z-index: 1040; -webkit-backdrop-filter: blur(2px); backdrop-filter: blur(2px); }
          }
          .dl-header { background: #fff; border-bottom: 1.5px solid #e4e9f5; box-shadow: 0 2px 10px rgba(12,26,78,.05); padding: 0 24px; height: 60px; display: flex; align-items: center; justify-content: space-between; flex-shrink: 0; position: sticky; top: 0; z-index: 100; }
          .dl-header-left  { display: flex; align-items: center; gap: 12px; min-width: 0; }
          .dl-header-title { font-size: 16px; font-weight: 800; color: #0c1a4e; padding-left: 12px; border-left: 3px solid #0c1a4e; letter-spacing: -.2px; line-height: 1.3; margin: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
          .dl-header-right { display: flex; align-items: center; gap: 10px; flex-shrink: 0; }
          .dl-header-user  { display: flex; align-items: center; gap: 8px; padding: 6px 12px 6px 6px; border-radius: 12px; background: #f5f7ff; border: 1.5px solid #dde5f5; transition: border-color .15s, background .15s; }
          .dl-header-user:hover { background: #eaefff; border-color: #c3d0f0; }
          .dl-header-avatar { width: 32px; height: 32px; border-radius: 9px; flex-shrink: 0; background: linear-gradient(135deg, #0c1a4e, #1d4ed8); display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 800; color: #fff; box-shadow: 0 2px 8px rgba(12,26,78,.22); }
          .dl-header-uname { font-size: 12px; font-weight: 700; color: #0c1a4e; line-height: 1.3; }
          .dl-header-uinst { font-size: 10.5px; color: #7a8fad; font-weight: 500; line-height: 1.3; max-width: 160px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
          @media(max-width: 400px) { .dl-header-uname, .dl-header-uinst { display: none !important; } .dl-header-user { padding: 6px; } }
          .dl-bell-btn { width: 44px; height: 44px; border-radius: 10px; background: #f5f7ff; border: 1.5px solid #dde5f5; display: flex; align-items: center; justify-content: center; cursor: pointer; color: #4a6da7; transition: background .15s, border-color .15s, color .15s; flex-shrink: 0; }
          .dl-bell-btn:hover { background: #eaefff; border-color: #c3d0f0; color: #0c1a4e; }
          .dl-menu-btn { width: 44px; height: 44px; border-radius: 9px; background: #f5f7ff; border: 1.5px solid #dde5f5; display: none; align-items: center; justify-content: center; cursor: pointer; flex-direction: column; gap: 4px; flex-shrink: 0; }
          .dl-menu-bar { width: 18px; height: 2px; background: #4a6da7; border-radius: 99px; transition: all .2s; }
          @media(max-width: 576px) { .dl-menu-btn { display: flex; } }
          .notif-panel { position: fixed; top: 60px; left: 0; right: 0; width: 100%; background: #fff; border-radius: 0 0 16px 16px; border: 1.5px solid #e2e8f0; border-top: none; box-shadow: 0 20px 60px rgba(12,26,78,.14); overflow: hidden; z-index: 9999; animation: notif-in .18s cubic-bezier(.4,0,.2,1) forwards; }
          @media(min-width: 480px) { .notif-panel { position: fixed; top: 64px; left: auto; right: 20px; width: 380px; border-radius: 16px; border-top: 1.5px solid #e2e8f0; } }
          @keyframes notif-in { from{opacity:0;transform:translateY(-8px) scale(.98)} to{opacity:1;transform:translateY(0) scale(1)} }
          .notif-head { display:flex; align-items:center; justify-content:space-between; padding:14px 18px 12px; background:linear-gradient(135deg,#0c1a4e 0%,#1a3a8f 60%,#1d4ed8 100%); }
          .notif-head-left { display:flex; align-items:center; gap:8px; }
          .notif-head-title { font-size:13.5px; font-weight:800; color:#fff; letter-spacing:.01em; }
          .notif-head-badge { display:inline-flex; align-items:center; justify-content:center; min-width:20px; height:20px; padding:0 6px; border-radius:99px; background:rgba(255,255,255,.25); color:#fff; font-size:10px; font-weight:800; }
          .notif-head-close { width:36px; height:36px; border-radius:7px; border:1px solid rgba(255,255,255,.25); background:rgba(255,255,255,.12); color:#fff; cursor:pointer; display:flex; align-items:center; justify-content:center; transition:background .15s; }
          .notif-head-close:hover { background:rgba(255,255,255,.25); }
          .notif-list { max-height: 60vh; overflow-y:auto; -webkit-overflow-scrolling: touch; }
          .notif-list::-webkit-scrollbar { width:4px; }
          .notif-list::-webkit-scrollbar-track { background:#f8fafc; }
          .notif-list::-webkit-scrollbar-thumb { background:#cbd5e1; border-radius:99px; }
          .notif-item { display:flex; gap:12px; padding:14px 18px; border-bottom:1px solid #f1f5f9; transition:background .15s; position:relative; }
          .notif-item:last-child { border-bottom:none; }
          .notif-item:hover { background:#f8fafc; }
          .notif-item.unread { background:#fafbff; }
          .notif-item.unread::before { content:''; position:absolute; left:0; top:0; bottom:0; width:3px; background:#0c1a4e; border-radius:0 3px 3px 0; }
          .notif-icon-wrap { width:38px; height:38px; border-radius:11px; display:flex; align-items:center; justify-content:center; flex-shrink:0; margin-top:1px; }
          .notif-text { flex:1; min-width:0; }
          .notif-title { font-size:13px; font-weight:700; color:#0f172a; margin:0 0 3px; line-height:1.4; }
          .notif-msg { font-size:12px; color:#475569; margin:0 0 6px; line-height:1.6; }
          .notif-time { display:inline-flex; align-items:center; gap:4px; font-size:11px; color:#94a3b8; font-weight:500; }
          .notif-state { padding:40px 20px; text-align:center; display:flex; flex-direction:column; align-items:center; gap:10px; }
          .notif-state-icon { width:48px; height:48px; border-radius:14px; background:#f1f5f9; display:flex; align-items:center; justify-content:center; }
          .notif-state-text { font-size:13px; color:#94a3b8; font-weight:500; }
          .notif-state-err  { font-size:13px; color:#ef4444; font-weight:500; }
          .notif-foot { padding:10px 18px; border-top:1px solid #f1f5f9; background:#fafafa; text-align:center; font-size:11.5px; color:#94a3b8; font-weight:500; }
          .dl-body  { display:flex; flex-direction:column; flex:1; overflow-x:clip; background:#f0f2f7; min-width: 0; }
          .dl-main  { flex:1; overflow-y:auto; overflow-x:hidden; padding:8px 24px 40px; max-width:1300px; width:100%; margin:0 auto; }
          @media(max-width: 900px) { .dl-header { padding:0 16px; } .dl-main { padding:16px 14px 32px; } }
          @media(max-width: 576px) { .dl-main { padding:14px 12px 28px; } }
          @media(max-width: 576px) { .Toastify__toast-container { width: 100% !important; padding: 0 12px !important; left: 0 !important; right: 0 !important; } }
          .dash-table-container{overflow-x:auto;-webkit-overflow-scrolling:touch;border-radius:.75rem;border:1px solid #e5e7eb;background:#fff;box-shadow:0 4px 16px rgba(12,26,78,.06);}
          .dash-table-header{padding:12px 18px;border-bottom:1px solid #e5e7eb;}
          .dash-table-title{font-size:.95rem;font-weight:700;color:#0c1a4e;margin:0;}
          .dash-table{width:100%;border-collapse:separate;border-spacing:0;font-size:.88rem;}
          .dash-table thead tr{background-color:#0c1a4e;color:#fff;}
          .dash-table th{padding:.85rem 1.25rem;text-transform:uppercase;letter-spacing:.08em;font-weight:700;font-size:.7rem;border-bottom:1px solid #1e3a8a;white-space:nowrap;}
          .dash-table td{padding:.8rem 1.25rem;color:#1f2933;border-bottom:1px solid #e9edf3;vertical-align:top;line-height:1.5;}
          .dash-table tbody tr:nth-child(odd){background:#fff;}
          .dash-table tbody tr:nth-child(even){background:#f8fafc;}
          .dash-table tbody tr:hover{background:#eef2ff;transition:background 150ms;}
          @media(max-width:768px){.dash-table th,.dash-table td{padding-left:.75rem;padding-right:.75rem;font-size:.8rem;}}
        `}</style>

        {/* ── SIDEBAR ── */}
        <aside className={`dl-sidebar ${sidebarOpen ? "open" : ""}`}>
          <div className="dl-sidebar-inner">
            <div className="dl-logo-area">
              <div className="dl-logo-ring">
                <img src={logoSrc} alt={logoAlt} width={32} height={32} style={{ objectFit: "contain", width: 32, height: 32 }} />
              </div>
              <div className="dl-org-wrap">
                <div className="dl-org-name">{organization}</div>
                <div className="dl-org-sub">{subOrganization}</div>
              </div>
            </div>

            <nav style={{ flex: 1 }}>
              {(() => {
                const divIdx      = Math.max(0, navItems.findIndex(i => (i?.label || "").toLowerCase() === "akun"));
                const topItems    = navItems.slice(0, divIdx);
                const bottomItems = navItems.slice(divIdx);

                const renderItem = (item) => {
                  const { label, icon: Icon, active, href, onClick } = item;
                  const isLogout = (label || "").toLowerCase() === "keluar" || !!onClick;
                  const cls = `dl-nav-item${active ? " active" : ""}${isLogout ? " logout" : ""}`;
                  const inner = (
                    <>
                      <span className="dl-nav-icon"><Icon size={16} strokeWidth={2.2} /></span>
                      <span className="dl-nav-text" style={{ flex: 1 }}>{label}</span>
                      <ChevronRight size={12} className="dl-nav-chevron" />
                    </>
                  );
                  if (isLogout) {
                    return (
                      <button key={label} type="button" className={cls} onClick={(e) => { e.stopPropagation(); setSidebarOpen(false); if (onClick) setShowLogoutModal(true); else if (href) router.push(href); }}>
                        {inner}
                      </button>
                    );
                  }
                  return (
                    <Link key={label} href={href || "#"} className={cls} onClick={(e) => { e.stopPropagation(); setSidebarOpen(false); handleNavClick(e, href); }}>
                      {inner}
                    </Link>
                  );
                };

                return (
                  <>
                    {topItems.length > 0 && (
                      <div className="dl-nav-section">
                        <div className="dl-nav-label">Menu Utama</div>
                        <div className="dl-nav">{topItems.map(renderItem)}</div>
                      </div>
                    )}
                    {bottomItems.length > 0 && (
                      <div className="dl-nav-section">
                        <div className="dl-nav-label">Pengaturan</div>
                        <div className="dl-nav">{bottomItems.map(renderItem)}</div>
                      </div>
                    )}
                  </>
                );
              })()}
            </nav>
          </div>
        </aside>

        {sidebarOpen && (
          <div className="dl-backdrop" onClick={(e) => { e.stopPropagation(); setSidebarOpen(false); }} />
        )}

        {/* ── MAIN AREA ── */}
        <div className="dl-body">
          <header className="dl-header">
            <div className="dl-header-left">
              <button type="button" className="dl-menu-btn" onClick={() => setSidebarOpen(v => !v)} aria-label="Toggle menu">
                <div className="dl-menu-bar" /><div className="dl-menu-bar" /><div className="dl-menu-bar" />
              </button>
              <h1 className="dl-header-title">{headerTitle}</h1>
            </div>

            <div className="dl-header-right">
              <div className="dl-header-user">
                <div className="dl-header-avatar">{initials(displayName)}</div>
                <div>
                  <div className="dl-header-uname">{displayName || "Pengguna"}</div>
                  <div className="dl-header-uinst">{formattedInstitution}</div>
                </div>
              </div>

              {!hideNotif && (
                <div className="position-relative" ref={notifRef} style={{ zIndex: 1050 }}>
                  <button type="button" className="dl-bell-btn" onClick={toggleNotif} aria-label="Notifikasi">
                    <Bell size={17} />
                  </button>
                  {hasUnread && (
                    <span style={{ position: "absolute", top: -3, right: -3, minWidth: 16, height: 16, borderRadius: "99px", background: "#dc2626", border: "2px solid #fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "9px", fontWeight: 800, color: "#fff", padding: "0 3px" }}>
                      {unreadCount > 9 ? "9+" : unreadCount}
                    </span>
                  )}
                  {notifOpen && (
                    <div className="notif-panel">
                      <div className="notif-head">
                        <div className="notif-head-left">
                          <Bell size={15} color="rgba(255,255,255,.9)" />
                          <span className="notif-head-title">Notifikasi</span>
                          {unreadCount > 0 && <span className="notif-head-badge">{unreadCount > 9 ? "9+" : unreadCount} baru</span>}
                        </div>
                        <button className="notif-head-close" onClick={() => setNotifOpen(false)}><X size={14} /></button>
                      </div>
                      <div className="notif-list">
                        {notifLoading ? (
                          <div className="notif-state"><div className="notif-state-icon"><Bell size={20} color="#94a3b8" /></div><div className="notif-state-text">Memuat notifikasi…</div></div>
                        ) : notifError ? (
                          <div className="notif-state"><div className="notif-state-err">⚠ {notifError}</div></div>
                        ) : notifications.length === 0 ? (
                          <div className="notif-state"><div className="notif-state-icon"><Bell size={22} color="#cbd5e1" /></div><div className="notif-state-text">Tidak ada notifikasi saat ini</div></div>
                        ) : notifications.map((n, idx) => {
                          const key = n.notification_id || n.id || idx;
                          const tipe = n.tipe || n.type || "";
                          const judul = n.judul || n.title || "Notifikasi";
                          const pesan = n.pesan || n.body || "";
                          const isUnread = n.is_read === false;
                          const time = relTime(n.created_at);
                          const { Icon, color, bg, border } = getNotifMeta(tipe, judul);
                          return (
                            <div key={key} className={`notif-item ${isUnread ? "unread" : ""}`}>
                              <div className="notif-icon-wrap" style={{ background: bg, border: `1px solid ${border}` }}>
                                <Icon size={16} color={color} strokeWidth={2.5} />
                              </div>
                              <div className="notif-text">
                                <div className="notif-title">{formalize(judul)}</div>
                                {pesan && <div className="notif-msg">{formalize(pesan)}</div>}
                                {time  && <span className="notif-time"><Clock size={10} /> {time}</span>}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                      {notifications.length > 0 && (
                        <div className="notif-foot">
                          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                            <span>Menampilkan {notifications.length} notifikasi</span>
                            <Link href="/notifikasi" style={{ color: "#0c1a4e", fontWeight: 700, textDecoration: "none", cursor: "pointer", fontSize: "11px" }} onClick={() => setNotifOpen(false)}>
                              Lihat Semua →
                            </Link>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </header>

          <main className="dl-main">
            {children}
          </main>
        </div>

        <ToastContainer position="top-right" autoClose={5000} hideProgressBar={false} newestOnTop closeOnClick rtl={false} pauseOnFocusLoss draggable pauseOnHover theme="light" />
      </div>

      {showLogoutModal && (
        <div style={{ position: "fixed", inset: 0, zIndex: 99999, background: "rgba(0,0,0,.45)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16, backdropFilter: "blur(4px)" }} onClick={() => setShowLogoutModal(false)}>
          <div style={{ background: "#fff", borderRadius: 20, padding: "36px 40px", width: "100%", maxWidth: 380, textAlign: "center", boxShadow: "0 20px 60px rgba(0,0,0,.2)" }} onClick={e => e.stopPropagation()}>
            <div style={{ width: 60, height: 60, borderRadius: "50%", background: "#fef2f2", border: "2px solid #fecaca", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}>
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#dc2626" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></svg>
            </div>
            <div style={{ fontSize: 18, fontWeight: 700, color: "#0f172a", marginBottom: 8 }}>Keluar dari Sistem?</div>
            <div style={{ fontSize: 13, color: "#94a3b8", marginBottom: 28, lineHeight: 1.6 }}>Pastikan semua pekerjaan sudah tersimpan sebelum keluar.</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <button onClick={handleLogout} style={{ width: "100%", padding: "11px", borderRadius: 10, border: "none", background: "linear-gradient(135deg,#dc2626,#b91c1c)", color: "#fff", fontSize: 14, fontWeight: 700, cursor: "pointer" }}>Ya, Keluar</button>
              <button onClick={() => setShowLogoutModal(false)} style={{ width: "100%", padding: "11px", borderRadius: 10, border: "1.5px solid #e2e8f0", background: "#fff", color: "#475569", fontSize: 14, fontWeight: 600, cursor: "pointer" }}>Batal</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}