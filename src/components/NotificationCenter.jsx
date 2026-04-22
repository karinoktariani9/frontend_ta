"use client";

import { useState, useEffect, useRef } from "react";
import { Bell, X, Clock, CheckCircle2, AlertTriangle, FileText, Info } from "lucide-react";

export default function NotificationCenter() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const socketRef = useRef(null);
  const dropdownRef = useRef(null);

  useEffect(() => {
    fetchNotifications();
    connectSocket();

    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, []);

  async function fetchNotifications() {
    try {
      const token = localStorage.getItem("token");
      if (!token) return;

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/notifikasi`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data = await res.json();
      const list = data.data || [];
      setNotifications(list);
      setUnreadCount(list.filter((n) => !n.is_read).length);
    } catch (err) {}
  }

  function connectSocket() {
    try {
      const token = localStorage.getItem("token");
      if (!token) return;

      import("socket.io-client").then(({ io }) => {
        const socket = io(process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001", {
          auth: { token },
          transports: ["websocket"],
          reconnection: true,
        });

        socket.on("connect", () => {
          setIsConnected(true);
          // Register ke room user & role supaya bisa terima event
          try {
            const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));
            socket.emit('register', { userId: payload.nik || payload.id, role: payload.role_type || payload.role });
          } catch {}
        });
        socket.on("disconnect", () => setIsConnected(false));

        socket.on("notification:new", (notif) => {
          setNotifications((prev) => [notif, ...prev]);
          setUnreadCount((prev) => prev + 1);
        });
        // Re-fetch saat ada laporan baru masuk (untuk admin)
        socket.on("notification:received", () => fetchNotifications());
        socket.on("laporan_pk_baru", () => fetchNotifications());
        socket.on("user_baru", () => fetchNotifications());
        socket.on("laporan_sd_baru", () => fetchNotifications());

        socketRef.current = socket;
      });
    } catch (err) {}
  }

  async function markAllRead() {
    try {
      const token = localStorage.getItem("token");
      if (!token) return;
      await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/notifikasi/read-all`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
      });
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch (err) {}
  }

  async function markOneRead(id) {
    try {
      const token = localStorage.getItem("token");
      if (!token) return;
      await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/notifikasi/${id}/read`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
      });
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (err) {}
  }

  function getIcon(type) {
    switch (type) {
      case "approval":              return <CheckCircle2 size={16} className="text-success" />;
      case "validation_needed":     return <AlertTriangle size={16} className="text-warning" />;
      case "follow_up_instruction": return <FileText size={16} className="text-primary" />;
      case "status_change":         return <Clock size={16} className="text-secondary" />;
      default:                      return <Info size={16} className="text-info" />;
    }
  }

  // ✅ FIX: Pastikan timestamp selalu diparsing sebagai UTC
  // PostgreSQL menyimpan waktu tanpa 'Z', jadi JS salah mengartikan sebagai local time.
  // Solusi: tambahkan 'Z' di belakang kalau belum ada, agar Date() tahu itu UTC.
  function parseUTC(dateStr) {
    if (!dateStr) return new Date();
    // Kalau sudah ada timezone info (Z atau +xx:xx), langsung parse
    if (/Z$|[+-]\d{2}:\d{2}$/.test(dateStr)) return new Date(dateStr);
    // Kalau belum ada, tambahkan Z supaya diperlakukan sebagai UTC
    return new Date(dateStr + "Z");
  }

  function timeAgo(dateStr) {
    const diff = Date.now() - parseUTC(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1)  return "Baru saja";
    if (mins < 60) return `${mins} menit lalu`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours} jam lalu`;
    return `${Math.floor(hours / 24)} hari lalu`;
  }

  return (
    <div className="position-relative" ref={dropdownRef}>
      {/* Bell Button */}
      <button
        className="btn btn-link p-1 position-relative text-dark"
        onClick={() => setIsOpen((v) => !v)}
        title="Notifikasi"
      >
        <Bell size={22} />
        {unreadCount > 0 && (
          <span
            className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger"
            style={{ fontSize: "0.65rem" }}
          >
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown */}
      {isOpen && (
        <div
          className="position-absolute end-0 mt-2 bg-white border rounded shadow"
          style={{ width: 360, maxHeight: 480, overflowY: "auto", zIndex: 9999 }}
        >
          {/* Header */}
          <div className="d-flex justify-content-between align-items-center px-3 py-2 border-bottom">
            <span className="fw-semibold">
              Notifikasi
              <span
                className={`ms-2 badge rounded-pill ${isConnected ? "bg-success" : "bg-secondary"}`}
                style={{ fontSize: "0.6rem" }}
              >
                {isConnected ? "Live" : "Offline"}
              </span>
            </span>
            <div className="d-flex gap-2 align-items-center">
              {unreadCount > 0 && (
                <button className="btn btn-link btn-sm p-0 text-primary" onClick={markAllRead}>
                  Tandai semua dibaca
                </button>
              )}
              <button className="btn btn-link btn-sm p-0 text-secondary" onClick={() => setIsOpen(false)}>
                <X size={16} />
              </button>
            </div>
          </div>

          {/* List */}
          {notifications.length === 0 ? (
            <div className="text-center text-muted py-4">
              <Bell size={32} className="mb-2 opacity-25" />
              <p className="mb-0 small">Tidak ada notifikasi</p>
            </div>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                className={`px-3 py-2 border-bottom d-flex gap-2 align-items-start ${!n.is_read ? "bg-light" : ""}`}
                style={{ cursor: "pointer" }}
                onClick={() => !n.is_read && markOneRead(n.id)}
              >
                <div className="mt-1">{getIcon(n.type)}</div>
                <div className="flex-grow-1">
                  <div className="small fw-semibold">{n.judul || n.title}</div>
                  <div className="small text-muted">{n.pesan || n.message}</div>
                  <div className="small text-muted mt-1">{timeAgo(n.created_at || n.createdAt)}</div>
                </div>
                {!n.is_read && (
                  <span
                    className="rounded-circle bg-primary mt-2"
                    style={{ width: 8, height: 8, display: "block", flexShrink: 0 }}
                  />
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}