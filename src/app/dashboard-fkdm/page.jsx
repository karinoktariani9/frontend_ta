"use client";
import { useEffect, useState } from "react";
import { useAutoRefresh } from "@/lib/useSocket";
import { useRouter } from "next/navigation";
import api from "@/lib/axios";
import DashboardLayout from "@/app/(dashboard)/components/DashboardLayout";
import { Home, UserRound, KeyRound, LogOut, FileText, Send, CheckCircle, Search, ArrowRight } from "lucide-react";

function StatCard({ title, value, icon, bg, color, border }) {
  return (
    <div style={{
      background: bg, border: `1.5px solid ${border}`, borderRadius: 16,
      padding: "22px 24px", display: "flex", alignItems: "center", gap: 18,
      boxSizing: "border-box", width: "100%",
      boxShadow: "0 2px 12px rgba(0,0,0,0.06)",
    }}>
      <div style={{
        width: 52, height: 52, borderRadius: 14, background: "#fff",
        border: `1.5px solid ${border}`, display: "flex", alignItems: "center",
        justifyContent: "center", color: color, flexShrink: 0,
        boxShadow: `0 2px 8px ${border}88`,
      }}>
        {icon}
      </div>
      <div>
        <div style={{ fontSize: 10.5, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".09em", color: color, opacity: .75, marginBottom: 5 }}>{title}</div>
        <div style={{ fontSize: 32, fontWeight: 800, color: color, lineHeight: 1 }}>{value ?? 0}</div>
      </div>
    </div>
  );
}

const getKerawananStyle = (ker) => {
  const v = (ker || "").toLowerCase();
  if (v === "tinggi") return { bg: "#fef2f2", color: "#dc2626", border: "#fecaca", dot: "#ef4444" };
  if (v === "sedang") return { bg: "#fffbeb", color: "#d97706", border: "#fde68a", dot: "#f59e0b" };
  if (v === "rendah") return { bg: "#f0fdf4", color: "#16a34a", border: "#bbf7d0", dot: "#22c55e" };
  return { bg: "#f9fafb", color: "#6b7280", border: "#e5e7eb", dot: "#9ca3af" };
};

const getStatusStyle = (val) => {
  const v = (val || "").toLowerCase();
  if (v === "diterima") return { bg: "#f0fdf4", color: "#16a34a", border: "#bbf7d0", label: "Diterima" };
  if (v === "ditolak") return { bg: "#fef2f2", color: "#dc2626", border: "#fecaca", label: "Ditolak" };
  return { bg: "#f8fafc", color: "#64748b", border: "#e2e8f0", label: "Belum Validasi" };
};

const formatLokasi = (item) => {
  const parts = [];
  if (item.nama_nagari) parts.push(item.nama_nagari);
  if (item.nama_kecamatan) parts.push(`Kec. ${item.nama_kecamatan}`);
  return parts.join(", ");
};

const getKlasifikasiStyle = (nama) => {
  const n = (nama || "").toLowerCase();
  if (n.includes("politik")) return { bg: "#faf5ff", color: "#7c3aed", border: "#ddd6fe" };
  if (n.includes("ekonomi")) return { bg: "#fff7ed", color: "#c2410c", border: "#fed7aa" };
  if (n.includes("sosbud") || n.includes("sosial")) return { bg: "#f0f9ff", color: "#0369a1", border: "#bae6fd" };
  if (n.includes("keamanan")) return { bg: "#fef2f2", color: "#dc2626", border: "#fecaca" };
  if (n.includes("lingkungan")) return { bg: "#f0fdf4", color: "#16a34a", border: "#bbf7d0" };
  if (n.includes("pemda") || n.includes("penyelenggaraan")) return { bg: "#f0f4ff", color: "#3730a3", border: "#c7d2fe" };
  if (n.includes("pelayanan")) return { bg: "#f0fdfa", color: "#0f766e", border: "#99f6e4" };
  return { bg: "#f8fafc", color: "#475569", border: "#e2e8f0" };
};

export default function DashboardFkdmPage() {
  const router = useRouter();
  const [userName, setUserName] = useState("");
  const [userRegion, setUserRegion] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [summary, setSummary] = useState({ total: 0, diterima: 0 });
  const [recentRows, setRecentRows] = useState([]);

  useEffect(() => {
    const bootstrap = async () => {
      try {
        const me = await api.get("/api/auth/me", { validateStatus: () => true });
        if (me.status === 401) { router.push("/login"); return; }
        const u = me.data?.data || {};
        const role = (u?.role_type || u?.role || "").toLowerCase();
        if (role === "admin") { router.push("/dashboard-admin"); return; }
        if (role !== "fkdm") { router.push("/dashboard"); return; }
        setUserName(u.nama || u.name || "-");
        setUserRegion(u.region || "");
        const sumRes = await api.get("/api/laporan-sd/summary", { validateStatus: () => true });
        if (sumRes.status >= 200 && sumRes.status < 300) {
          const d = sumRes.data?.data || {};
          setSummary({ total: d.total ?? 0, diterima: d.diterima ?? 0 });
        }
        const listRes = await api.get("/api/laporan-sd", { params: { page: 1, limit: 5 }, validateStatus: () => true });
        if (listRes.status >= 200 && listRes.status < 300) {
          setRecentRows(Array.isArray(listRes.data?.data) ? listRes.data.data : []);
        }
      } catch {} finally { setIsLoading(false); }
    };
    bootstrap();
  }, [router]);
  
  // ── REALTIME ──
  useAutoRefresh(() => {
    api.get("/api/laporan-sd/summary", { validateStatus: () => true })
      .then(r => {
        if (r.status >= 200 && r.status < 300) {
          const d = r.data?.data || {};
          setSummary({ total: d.total ?? 0, diterima: d.diterima ?? 0 });
        }
      });
    api.get("/api/laporan-sd", { params: { page: 1, limit: 5 }, validateStatus: () => true })
      .then(r => {
        if (r.status >= 200 && r.status < 300)
          setRecentRows(Array.isArray(r.data?.data) ? r.data.data : []);
      });
  }, ['laporan_sd_baru', 'laporan_updated', 'laporan_deleted']);

  const navItems = [
    { label: "Dashboard", icon: Home, active: true, href: "/dashboard-fkdm" },
    { label: "Situasi Daerah", icon: FileText, href: "/situasi-daerah" },
    { label: "Akun", icon: UserRound, href: "/akun" },
    { label: "Ganti Password", icon: KeyRound, href: "/ganti-password" },
    {
      label: "Keluar", icon: LogOut,
      onClick: async () => {
        try { await api.post("/api/auth/logout", {}, { validateStatus: () => true }); } catch {}
        localStorage.removeItem("token"); localStorage.removeItem("user");
        document.cookie = "token=; Path=/; Max-Age=0";
        router.push("/login?loggedout=1");
      },
    },
  ];

  if (isLoading) return (
    <div className="min-vh-100 d-flex align-items-center justify-content-center" style={{ backgroundColor: "#f0f2f7" }}>
      <div className="spinner-border text-primary" />
    </div>
  );

  return (
    <DashboardLayout
      logoSrc="/logo-sumbar.png" logoAlt="Logo Sumatera Barat"
      organization="Badan Kesbangpol" subOrganization="Provinsi Sumatera Barat"
      navItems={navItems} userName={userName} userRegion={userRegion} headerTitle="Dashboard"
    >
      <style>{`
        .dash-stats-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0,1fr));
          gap: 18px;
          margin-bottom: 28px;
        }
        @media (max-width: 768px) { .dash-stats-grid { grid-template-columns: repeat(2, minmax(0,1fr)); } }
        @media (max-width: 480px) { .dash-stats-grid { grid-template-columns: 1fr; } }

        .dt-card {
          background: #fff;
          border-radius: 18px;
          border: 1px solid #e8ecf4;
          box-shadow: 0 4px 24px rgba(12,26,78,0.08);
          overflow: hidden;
        }
        .dt-card-header {
          padding: 18px 24px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          border-bottom: 1px solid #f1f4fb;
        }
        .dt-card-title {
          font-size: 0.95rem;
          font-weight: 700;
          color: #0f1d5e;
          margin: 0;
          display: flex;
          align-items: center;
          gap: 10px;
        }
        .dt-card-title-bar {
          width: 4px; height: 18px;
          background: linear-gradient(180deg, #2346d6, #60a5fa);
          border-radius: 99px;
          flex-shrink: 0;
        }
        .dt-btn-all {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          font-size: 12px;
          font-weight: 600;
          color: #2346d6;
          background: #eef2ff;
          border: 1.5px solid #c7d2fe;
          border-radius: 99px;
          padding: 5px 14px;
          cursor: pointer;
          transition: all 0.15s;
          white-space: nowrap;
        }
        .dt-btn-all:hover { background: #e0e7ff; border-color: #818cf8; color: #1e3a8a; }

        .dt-wrap { overflow-x: auto; -webkit-overflow-scrolling: touch; }

        table.dt-tbl {
          width: 100% !important;
          border-collapse: collapse !important;
          margin: 0 !important;
        }
        table.dt-tbl thead tr {
          background: #f8faff !important;
          border-bottom: 2px solid #eaeffb !important;
        }
        table.dt-tbl thead th {
          padding: 11px 20px !important;
          font-size: 0.69rem !important;
          font-weight: 700 !important;
          text-transform: uppercase !important;
          letter-spacing: 0.08em !important;
          color: #94a3b8 !important;
          white-space: nowrap !important;
          border: none !important;
          background: transparent !important;
          vertical-align: middle !important;
        }
        table.dt-tbl tbody tr {
          border-bottom: 1px solid #f1f4fb !important;
          transition: background 0.1s !important;
          background: #fff !important;
          cursor: pointer;
        }
        table.dt-tbl tbody tr:last-child { border-bottom: none !important; }
        table.dt-tbl tbody tr:hover { background: #f5f7ff !important; }
        table.dt-tbl tbody td {
          padding: 14px 20px !important;
          border: none !important;
          vertical-align: middle !important;
          background: transparent !important;
          color: #374151 !important;
          font-size: 0.875rem !important;
        }

        .dt-date {
          font-size: 0.8rem;
          color: #94a3b8;
          white-space: nowrap;
          font-weight: 500;
        }
        .dt-lokasi { font-size: 0.8rem; color: #94a3b8; margin-top: 2px; }
        .dt-title-main {
          font-weight: 600;
          color: #0f172a;
          font-size: 0.875rem;
          line-height: 1.4;
        }
        .dt-pill {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          font-size: 11px;
          font-weight: 600;
          border-radius: 99px;
          padding: 4px 10px;
          white-space: nowrap;
          border-width: 1px;
          border-style: solid;
          line-height: 1.4;
        }
        .dt-pill-dot {
          width: 6px; height: 6px;
          border-radius: 50%;
          flex-shrink: 0;
        }
        .dt-tag {
          display: inline-block;
          font-size: 11px;
          font-weight: 600;
          border-radius: 6px;
          padding: 3px 10px;
          border-width: 1px;
          border-style: solid;
          white-space: nowrap;
        }
        .dt-action {
          width: 34px; height: 34px;
          border-radius: 10px;
          border: 1.5px solid #e5e7eb;
          background: #f9fafb;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          color: #6b7280;
          transition: all 0.15s;
          padding: 0;
        }
        .dt-action:hover {
          background: #eef2ff;
          border-color: #818cf8;
          color: #4338ca;
          transform: scale(1.08);
        }
        .dt-empty {
          text-align: center !important;
          padding: 48px 20px !important;
          color: #94a3b8 !important;
          font-size: 0.875rem !important;
        }
        @media (max-width: 575px) {
          table.dt-tbl thead th { padding: 10px 14px !important; }
          table.dt-tbl tbody td { padding: 12px 14px !important; }
        }
      `}</style>

      <div className="dash-stats-grid">
        <StatCard title="TOTAL LAPORAN SD"  value={summary.total}      icon={<Send size={22} />}      bg="#f0f9ff" color="#0369a1" border="#bae6fd" />
      </div>

      <div className="dt-card">
        <div className="dt-card-header">
          <h3 className="dt-card-title">
            <span className="dt-card-title-bar" />
            Laporan yang Baru Dikirim
          </h3>
          <button className="dt-btn-all" onClick={() => router.push("/situasi-daerah")}>
            Lihat Semua <ArrowRight size={12} />
          </button>
        </div>
        <div className="dt-wrap">
          <table className="dt-tbl">
            <thead>
              <tr>
                <th style={{ width: 110 }}>Tanggal</th>
                <th>Judul Laporan</th>
                <th style={{ width: 120 }}>Kerawanan</th>

                <th style={{ width: 60, textAlign: "center" }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {recentRows.length === 0 ? (
                <tr><td colSpan={4} className="dt-empty">Belum ada laporan situasi daerah</td></tr>
              ) : recentRows.map((item) => {
                const ker = getKerawananStyle(item.kerawanan);
                const kls = getKlasifikasiStyle(item.nama_klasifikasi);
                const tgl = item.tanggal
                  ? new Date(item.tanggal).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" })
                  : "-";
                return (
                  <tr key={item.laporan_id} onClick={() => item.laporan_id && router.push(`/situasi-daerah/${item.laporan_id}`)}>
                    <td><span className="dt-date">{tgl}</span></td>
                    <td>
                      <div className="dt-title-main">{item.judul_laporan || "-"}</div>
                      <div className="dt-lokasi">{formatLokasi(item)}</div>
                    </td>
                    <td>
                      {item.kerawanan
                        ? <span className="dt-pill" style={{ background: ker.bg, color: ker.color, borderColor: ker.border }}>
                            <span className="dt-pill-dot" style={{ background: ker.dot }} />
                            {item.kerawanan.charAt(0).toUpperCase() + item.kerawanan.slice(1)}
                          </span>
                        : <span style={{ color: "#cbd5e1", fontSize: 12 }}>—</span>}
                    </td>

                    <td style={{ textAlign: "center" }}>
                      <button type="button" className="dt-action"
                        onClick={(e) => { e.stopPropagation(); item.laporan_id && router.push(`/situasi-daerah/${item.laporan_id}`); }}>
                        <Search size={14} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardLayout>
  );
}