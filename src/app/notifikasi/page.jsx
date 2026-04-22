"use client";
import ConfirmModal from '../(dashboard)/components/ConfirmModal';
import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/app/(dashboard)/components/DashboardLayout";
import {
  Home, FileText, UserRound, KeyRound, LogOut, ArrowLeft, Bell,
  CheckCircle, AlertTriangle, Info, Trash2, Clock, CheckCheck, Inbox, MapPin, Settings, Users2,
} from "lucide-react";
import api from "@/lib/axios";

export default function NotificationsPage() {
  const router = useRouter();
  const [confirmModal, setConfirmModal] = useState({ open: false, title: "", message: "", onConfirm: null, confirmText: "Ya, Lanjutkan", confirmColor: "#dc2626" });
  const [user, setUser] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState({});

  const [userRole, setUserRole] = useState("");
  const navItems = useMemo(() => {
    if (userRole === "admin") return [
      { label: "Dashboard",          icon: Home,      href: "/dashboard-admin" },
      { label: "Persebaran Data",    icon: MapPin,    href: "/admin/pemetaan" },
      { label: "Laporan",            icon: FileText,  href: "/admin/laporan" },
      { label: "Kelola Data Master", icon: Settings,  href: "/admin/master" },
      { label: "Kelola Pengguna",    icon: Users2,    href: "/admin/kelola-pengguna" },
      { label: "Akun",               icon: UserRound, href: "/akun" },
      { label: "Ganti Password",     icon: KeyRound,  href: "/ganti-password" },
      { label: "Keluar",             icon: LogOut,    onClick: () => { document.dispatchEvent(new CustomEvent("sitimdu:logout")); } },
    ];
    if (userRole === "fkdm") return [
      { label: "Dashboard",          icon: Home,      href: "/dashboard-fkdm" },
      { label: "Situasi Daerah",     icon: FileText,  href: "/situasi-daerah" },
      { label: "Akun",               icon: UserRound, href: "/akun" },
      { label: "Ganti Password",     icon: KeyRound,  href: "/ganti-password" },
      { label: "Keluar",             icon: LogOut,    href: "/logout-fkdm" },
    ];
    return [
      { label: "Dashboard",       icon: Home,      href: "/dashboard" },
      { label: "Potensi Konflik",  icon: FileText,  href: "/potensi-konflik" },
      { label: "Akun",             icon: UserRound, href: "/akun" },
      { label: "Ganti Password",   icon: KeyRound,  href: "/ganti-password" },
      { label: "Keluar",           icon: LogOut,    onClick: () => { document.dispatchEvent(new CustomEvent("sitimdu:logout")); } },
    ];
  }, [userRole]);

  useEffect(() => {
    api.get("/api/auth/me", { validateStatus: () => true }).then((res) => {
      const role = res.data?.data?.role || res.data?.data?.role_type || "";
      setUserRole(role);
      if (res.status === 200) setUser(res.data?.data || null);
    });
  }, []);

  const fetchNotifications = async () => {
    try {
      setError("");
      const resp = await api.get("/api/notifications", { validateStatus: () => true });
      if (resp.status >= 200 && resp.status < 300) {
        setNotifications(Array.isArray(resp.data?.data) ? resp.data.data : []);
      } else {
        setError(resp.data?.message || "Gagal memuat notifikasi");
      }
    } catch (e) {
      setError(e.message || "Terjadi kesalahan");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleMarkAsRead = async (notifId) => {
    try {
      await api.patch(`/api/notifications/${notifId}/read`, {}, { validateStatus: () => true });
      await fetchNotifications();
    } catch (e) { console.error(e); }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.post("/api/notifications/read-all", {}, { validateStatus: () => true });
      await fetchNotifications();
    } catch (e) { console.error(e); }
  };

  const showConfirm = ({ title, message, onConfirm, confirmText = "Ya, Lanjutkan", confirmColor = "#dc2626" }) => {
    setConfirmModal({ open: true, title, message, onConfirm: () => { setConfirmModal(m => ({...m, open: false})); onConfirm(); }, confirmColor, confirmText });
  };

  const handleDelete = async (notifId) => {
    showConfirm({
      title: "Hapus Notifikasi",
      message: "Yakin ingin menghapus notifikasi ini?",
      confirmText: "Ya, Hapus",
      onConfirm: async () => {
        setDeleting(prev => ({ ...prev, [notifId]: true }));
    try {
      await api.delete(`/api/notifications/${notifId}`, { validateStatus: () => true });
        await fetchNotifications();
      } catch (e) { console.error(e); }
      finally { setDeleting(prev => ({ ...prev, [notifId]: false })); }
      }
    });
  };

  const getNotifStyle = (tipe) => {
    switch (tipe?.toLowerCase()) {
      case "approval":  return { icon: CheckCircle,   color: "#1d4ed8", bg: "#dbeafe", border: "#bfdbfe", badge: "#1d4ed8", badgeBg: "#eff6ff" };
      case "validasi":  return { icon: Info,          color: "#059669", bg: "#d1fae5", border: "#a7f3d0", badge: "#059669", badgeBg: "#ecfdf5" };
      case "instruksi": return { icon: AlertTriangle, color: "#d97706", bg: "#fef3c7", border: "#fde68a", badge: "#d97706", badgeBg: "#fffbeb" };
      default:          return { icon: Bell,          color: "#6b7280", bg: "#f3f4f6", border: "#e5e7eb", badge: "#6b7280", badgeBg: "#f9fafb" };
    }
  };

  const formatTime = (tanggal) => {
    if (!tanggal) return "-";
    const now = new Date(); const t = new Date(tanggal);
    const m = Math.floor((now-t)/60000), h = Math.floor((now-t)/3600000), d = Math.floor((now-t)/86400000);
    if (m < 1) return "Baru saja";
    if (m < 60) return `${m} menit lalu`;
    if (h < 24) return `${h} jam lalu`;
    if (d < 7)  return `${d} hari lalu`;
    return t.toLocaleDateString("id-ID", { day:"2-digit", month:"short", year:"numeric" });
  };

  const unreadCount = notifications.filter(n => !n.is_read).length;




  return (
    <DashboardLayout
      logoSrc="/logo-sumbar.png" logoAlt="Logo Sumatera Barat"
      organization="Badan Kesbangpol" subOrganization="Provinsi Sumatera Barat"
      navItems={navItems}
      userName={user?.nama || user?.name || "Pengguna"}
      userRegion={user?.kabupaten?.nama_kabkota || user?.nama_kabkota || ""}
      headerTitle="Notifikasi"
    >
      <style>{`
        .np-wrap {
          max-width: 720px;
          margin: 0 auto;
          padding-top: 4px;
        }

        /* Header */
        .np-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 20px;
          gap: 12px;
        }
        .np-header-left {
          display: flex;
          align-items: center;
          gap: 12px;
        }
        .np-back-btn {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 8px 14px;
          background: #fff;
          border: 1.5px solid #e4e9f5;
          border-radius: 10px;
          font-size: 13px;
          font-weight: 600;
          color: #52637a;
          cursor: pointer;
          transition: all 140ms;
          flex-shrink: 0;
          line-height: 1;
        }
        .np-back-btn:hover {
          background: #eef2ff;
          border-color: #0c1a4e;
          color: #0c1a4e;
        }
        .np-title {
          font-size: 18px;
          font-weight: 800;
          color: #0c1a4e;
          margin: 0;
          letter-spacing: -0.2px;
          line-height: 1;
        }
        .np-unread-pill {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-width: 22px;
          height: 22px;
          padding: 0 7px;
          background: #dc2626;
          color: #fff;
          border-radius: 99px;
          font-size: 11px;
          font-weight: 800;
          line-height: 1;
        }
        .np-markall-btn {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 7px 13px;
          background: #fff;
          border: 1.5px solid #e4e9f5;
          border-radius: 9px;
          font-size: 12px;
          font-weight: 600;
          color: #52637a;
          cursor: pointer;
          transition: all 140ms;
          white-space: nowrap;
          flex-shrink: 0;
        }
        .np-markall-btn:hover {
          border-color: #059669;
          color: #059669;
          background: #f0fdf4;
        }

        /* Divider */
        .np-divider {
          height: 1px;
          background: #e4e9f5;
          margin-bottom: 16px;
        }

        /* Card */
        .np-card {
          background: #fff;
          border: 1.5px solid #e8edf6;
          border-radius: 12px;
          padding: 16px 18px;
          margin-bottom: 8px;
          display: flex;
          gap: 14px;
          cursor: pointer;
          transition: box-shadow 140ms, border-color 140ms, transform 140ms;
          position: relative;
          overflow: hidden;
        }
        .np-card:hover {
          border-color: #a5b4fc;
          box-shadow: 0 2px 12px rgba(12,26,78,0.07);
          transform: translateY(-1px);
        }
        .np-card.unread {
          background: #fafbff;
          border-color: #c7d2fe;
        }
        .np-card.unread::before {
          content: '';
          position: absolute;
          left: 0; top: 0; bottom: 0;
          width: 3px;
          background: linear-gradient(180deg, #0c1a4e 0%, #3b82f6 100%);
          border-radius: 3px 0 0 3px;
        }
        .np-icon-wrap {
          flex-shrink: 0;
          width: 42px;
          height: 42px;
          border-radius: 11px;
          display: flex;
          align-items: center;
          justify-content: center;
          border: 1.5px solid;
          margin-top: 1px;
        }
        .np-body { flex: 1; min-width: 0; }
        .np-card-top {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 4px;
          flex-wrap: wrap;
        }
        .np-card-title {
          font-size: 13.5px;
          font-weight: 700;
          color: #0f172a;
          flex: 1;
          line-height: 1.4;
          min-width: 0;
        }
        .np-badge {
          font-size: 10px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          padding: 2px 7px;
          border-radius: 4px;
          flex-shrink: 0;
        }
        .np-msg {
          font-size: 13px;
          color: #4b5563;
          line-height: 1.6;
          margin-bottom: 10px;
        }
        .np-card-foot {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }
        .np-time {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          font-size: 11px;
          color: #9ca3af;
          font-weight: 500;
        }
        .np-btns { display: flex; gap: 6px; }
        .np-btn {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          padding: 4px 9px;
          border-radius: 6px;
          border: 1.5px solid #e8edf6;
          background: #fff;
          font-size: 11px;
          font-weight: 600;
          color: #64748b;
          cursor: pointer;
          transition: all 140ms;
        }
        .np-btn:hover { border-color: #818cf8; color: #3730a3; background: #eef2ff; }
        .np-btn.del:hover { border-color: #fca5a5; color: #b91c1c; background: #fef2f2; }
        .np-btn:disabled { opacity: 0.45; cursor: not-allowed; }

        /* States */
        .np-state {
          text-align: center;
          padding: 56px 24px;
          background: #fff;
          border: 1.5px solid #e8edf6;
          border-radius: 14px;
        }
        .np-state-icon {
          width: 56px; height: 56px;
          border-radius: 16px;
          background: #f0f4ff;
          display: flex; align-items: center; justify-content: center;
          margin: 0 auto 14px;
        }
        .np-state-title { font-size: 14px; font-weight: 700; color: #0f172a; margin-bottom: 5px; }
        .np-state-sub { font-size: 13px; color: #9ca3af; }

        .np-err {
          background: #fef2f2; border: 1.5px solid #fecaca;
          border-radius: 11px; padding: 14px 16px;
          font-size: 13px; color: #b91c1c;
          display: flex; align-items: center; gap: 8px;
        }

        @media(max-width: 576px) {
          .np-card { padding: 13px 14px; }
          .np-card-foot { flex-direction: column; align-items: flex-start; }
          .np-header { flex-wrap: wrap; }
        }
      `}</style>

      <div className="np-wrap">

        {/* -- Header -- */}
        <div className="np-header">
          <div className="np-header-left">
            <button className="np-back-btn" type="button" onClick={() => {
              const role = user?.role;
              if (role === 'admin') router.push('/dashboard-admin');
              else if (role === 'fkdm') router.push('/dashboard-fkdm');
              else router.push('/dashboard');
            }}>
              <ArrowLeft size={13} strokeWidth={2.5} />
              Kembali
            </button>
            <h1 className="np-title">Notifikasi</h1>
            {unreadCount > 0 && (
              <span className="np-unread-pill">{unreadCount > 99 ? "99+" : unreadCount}</span>
            )}
          </div>
          {unreadCount > 0 && (
            <button type="button" className="np-markall-btn" onClick={handleMarkAllRead}>
              <CheckCheck size={13} strokeWidth={2.5} />
              Tandai Semua Dibaca
            </button>
          )}
        </div>

        <div className="np-divider" />

        {/* -- Loading -- */}
        {isLoading && (
          <div style={{ textAlign:"center", padding:"56px 0" }}>
            <div className="spinner-border" style={{ width:26, height:26, color:"#0c1a4e", borderWidth:2.5 }} />
            <div style={{ marginTop:10, fontSize:13, color:"#9ca3af", fontWeight:500 }}>Memuat notifikasi...</div>
          </div>
        )}

        {/* -- Error -- */}
        {error && !isLoading && (
          <div className="np-err"><AlertTriangle size={15} />{error}</div>
        )}

        {/* -- Empty -- */}
        {!isLoading && !error && notifications.length === 0 && (
          <div className="np-state">
            <div className="np-state-icon"><Inbox size={26} color="#0c1a4e" strokeWidth={1.8} /></div>
            <div className="np-state-title">Belum ada notifikasi</div>
            <div className="np-state-sub">Notifikasi akan muncul di sini ketika ada aktivitas baru.</div>
          </div>
        )}

        {/* -- List -- */}
        {!isLoading && !error && notifications.length > 0 && (
          <div>
            {notifications.map((notif) => {
              const s = getNotifStyle(notif.tipe);
              const IconComp = s.icon;
              return (
                <div
                  key={notif.notif_id}
                  className={`np-card ${!notif.is_read ? "unread" : ""}`}
                  onClick={() => { if (notif.link_target) router.push(notif.link_target); }}
                >
                  <div className="np-icon-wrap" style={{ background: s.bg, borderColor: s.border }}>
                    <IconComp size={19} color={s.color} strokeWidth={2.2} />
                  </div>
                  <div className="np-body">
                    <div className="np-card-top">
                      <span className="np-card-title">{notif.judul || "Notifikasi"}</span>
                      {notif.tipe && (
                        <span className="np-badge" style={{ color: s.badge, background: s.badgeBg }}>
                          {notif.tipe}
                        </span>
                      )}
                    </div>
                    <div className="np-msg">{notif.pesan}</div>
                    <div className="np-card-foot">
                      <span className="np-time">
                        <Clock size={11} />{formatTime(notif.created_at)}
                      </span>
                      <div className="np-btns" onClick={e => e.stopPropagation()}>
                        {!notif.is_read && (
                          <button type="button" className="np-btn" onClick={() => handleMarkAsRead(notif.notif_id)}>
                            <CheckCircle size={11} />Tandai Baca
                          </button>
                        )}
                        <button
                          type="button"
                          className="np-btn del"
                          disabled={deleting[notif.notif_id]}
                          onClick={() => handleDelete(notif.notif_id)}
                        >
                          <Trash2 size={11} />{deleting[notif.notif_id] ? "Menghapus..." : "Hapus"}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    <ConfirmModal
        open={confirmModal.open}
        title={confirmModal.title}
        message={confirmModal.message}
        onConfirm={confirmModal.onConfirm}
        onCancel={() => setConfirmModal(m => ({...m, open: false}))}
        confirmText={confirmModal.confirmText}
        confirmColor={confirmModal.confirmColor}
      />
    </DashboardLayout>
  );
}