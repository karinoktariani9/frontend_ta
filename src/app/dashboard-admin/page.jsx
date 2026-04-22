"use client";
import { useEffect, useState } from "react";
import { useAutoRefresh } from "@/lib/useSocket";
import { useRouter } from "next/navigation";
import api from "@/lib/axios";
import {
  Home, FileText, Users2, Settings, KeyRound, LogOut, XCircle,
  MapPin, UserRound, Send, AlertTriangle, CheckCircle, Search, ArrowRight
} from "lucide-react";
import DashboardLayout from "@/app/(dashboard)/components/DashboardLayout";

const statusLabel = { belum_divalidasi: "Belum Validasi", diterima: "Diterima", ditolak: "Ditolak" };

function StatCard({ title, value, icon, bg, color, border }) {
  return (
    <div style={{
      background: bg, border: `1.5px solid ${border}`, borderRadius: 16,
      padding: "22px 24px", display: "flex", alignItems: "center", gap: 18,
      boxSizing: "border-box", width: "100%",
      boxShadow: "0 2px 12px rgba(0,0,0,0.06)",
      transition: "transform 0.15s, box-shadow 0.15s",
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

export default function DashboardAdminPage() {
  const router = useRouter();
  const [userName, setUserName] = useState("Admin");
  const [userRegion, setUserRegion] = useState("Provinsi Sumatera Barat");
  const [isLoading, setIsLoading] = useState(true);
  const [stats, setStats] = useState({ total_laporan: 0, laporan_aktif: 0, laporan_selesai: 0, laporan_ditutup_otomatis: 0 });
  const [rowsUnval, setRowsUnval] = useState([]);
  const [loadingUnval, setLoadingUnval] = useState(true);
  const [errorUnval, setErrorUnval] = useState("");
  const [rowsHighRisk, setRowsHighRisk] = useState([]);
  const [loadingHighRisk, setLoadingHighRisk] = useState(true);

  const fetchHighRisk = async () => {
    setLoadingHighRisk(true);
    try {
      const resp = await api.get("/api/admin/laporan", { params: { kerawanan: "tinggi", jenis_laporan: "potensi_konflik", page: 1, limit: 5 }, validateStatus: () => true });
      if (resp.status >= 200 && resp.status < 300) {
        const data = Array.isArray(resp.data?.data) ? resp.data.data : [];
        console.log("[HighRisk] data:", data.length, data);
        setRowsHighRisk(data);
      } else { console.warn("[HighRisk] gagal:", resp.status, resp.data); }
    } catch(e) {} finally { setLoadingHighRisk(false); }
  };

  const fetchUnvalidated = async () => {
    setLoadingUnval(true); setErrorUnval("");
    try {
      const resp = await api.get("/api/admin/laporan", { params: { status_validasi: "belum_divalidasi", page: 1, limit: 5 }, validateStatus: () => true });
      if (resp.status === 401) { router.push("/login"); return; }
      if (resp.status >= 200 && resp.status < 300) { setRowsUnval(Array.isArray(resp.data?.data) ? resp.data.data : []); }
      else { setErrorUnval(resp.data?.message || "Gagal memuat data"); setRowsUnval([]); }
    } catch (e) { setErrorUnval(e?.message || "Terjadi kesalahan"); setRowsUnval([]); }
    finally { setLoadingUnval(false); }
  };

  useEffect(() => {
    const bootstrap = async () => {
      try {
        setIsLoading(true);
        const me = await api.get("/api/auth/me", { validateStatus: () => true });
        if (me.status === 401) { router.push("/login"); return; }
        const u = me.data?.data || {};
        const role = (u?.role_type || u?.role || "").toLowerCase();
        if (role === "fkdm") { router.push("/dashboard-fkdm"); return; }
        if (role !== "admin") { router.push("/dashboard"); return; }
        setUserName(u.nama || u.name || "Admin");
        setUserRegion(u.region || "Provinsi Sumatera Barat");
        const res = await api.get("/api/admin/dashboard/statistik", { validateStatus: () => true });
        if (res.status >= 200 && res.status < 300) {
          const d = res.data?.data || {};
          const totalPK = parseInt(d.total_laporan_pk) || 0;
          const totalSD = parseInt(d.total_laporan_sd) || 0;
          let selesai = parseInt(d.laporan_selesai) || 0;
          const diterima = parseInt(d.diterima) || 0;
          if (selesai === 0) {
            try {
              const laporanRes = await api.get("/api/admin/laporan", { params: { status_validasi: "diterima", limit: 1000 }, validateStatus: () => true });
              if (laporanRes.status >= 200 && laporanRes.status < 300) {
                selesai = (laporanRes.data?.data || []).filter(r => r.selesai_at !== null && r.selesai_at !== undefined).length;
              }
            } catch {}
          }
          const ditutupOtomatis = parseInt(d.laporan_ditutup_otomatis) || 0;
          setStats({ total_laporan: totalPK + totalSD, laporan_aktif: totalPK - selesai - ditutupOtomatis, laporan_selesai: selesai, laporan_ditutup_otomatis: ditutupOtomatis });
        }
        fetchUnvalidated();
        fetchHighRisk();
      } catch {} finally { setIsLoading(false); }
    };
    bootstrap();
  }, [router]);

  useAutoRefresh(() => { fetchUnvalidated(); fetchHighRisk(); }, ['laporan_pk_baru', 'laporan_updated', 'laporan_deleted']);

  const navItems = [
    { label: "Dashboard", icon: Home, active: true, href: "/dashboard-admin" },
    { label: "Persebaran Data", icon: MapPin, href: "/admin/pemetaan" },
    { label: "Laporan", icon: FileText, href: "/admin/laporan" },
    { label: "Kelola Data Master", icon: Settings, href: "/admin/master" },
    { label: "Kelola Pengguna", icon: Users2, href: "/admin/kelola-pengguna" },
    { label: "Akun", icon: UserRound, href: "/akun" },
    { label: "Ganti Password", icon: KeyRound, href: "/ganti-password" },
    { label: "Keluar", icon: LogOut, onClick: () => { document.dispatchEvent(new CustomEvent("sitimdu:logout")); } },
  ];

  const formatLokasi = (r) => {
    const parts = [];
    if (r.nama_nagari) parts.push(r.nama_nagari);
    if (r.nama_kecamatan) parts.push(`Kec. ${r.nama_kecamatan}`);
    return parts.length > 0 ? parts.join(", ") : (r.alamat_lengkap || r.nama_kabkota || "-");
  };

  if (isLoading) return (
    <div className="min-vh-100 d-flex align-items-center justify-content-center" style={{ backgroundColor: "#f0f2f7" }}>
      <div className="spinner-border text-primary" />
    </div>
  );

  return (
    <DashboardLayout
      logoSrc="/logo-sumbar.png" logoAlt="Logo Kesbangpol Sumbar"
      organization="Badan Kesbangpol" subOrganization="Provinsi Sumatera Barat"
      navItems={navItems} userName={userName} userRegion={userRegion} headerTitle="Dashboard"
    >
      <style>{`
        .dash-stats-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 18px;
          margin-bottom: 28px;
        }
        @media (max-width: 1024px) { .dash-stats-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
        @media (max-width: 480px) { .dash-stats-grid { grid-template-columns: 1fr; } }
        @media (max-width: 480px) { .dash-stats-grid { grid-template-columns: 1fr; } }

        .dt-card { background: #fff; border-radius: 18px; border: 1px solid #e8ecf4; box-shadow: 0 4px 24px rgba(12,26,78,0.08); overflow: hidden; }
        .dt-card-header { padding: 18px 24px; display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid #f1f4fb; }
        .dt-card-title { font-size: 0.95rem; font-weight: 700; color: #0f1d5e; margin: 0; display: flex; align-items: center; gap: 10px; }
        .dt-card-title-bar { width: 4px; height: 18px; background: linear-gradient(180deg, #2346d6, #60a5fa); border-radius: 99px; flex-shrink: 0; }
        .dt-btn-all { display: inline-flex; align-items: center; gap: 5px; font-size: 12px; font-weight: 600; color: #2346d6; background: #eef2ff; border: 1.5px solid #c7d2fe; border-radius: 99px; padding: 5px 14px; cursor: pointer; transition: all 0.15s; white-space: nowrap; }
        .dt-btn-all:hover { background: #e0e7ff; border-color: #818cf8; color: #1e3a8a; }

        .dt-wrap { overflow-x: auto; -webkit-overflow-scrolling: touch; }

        table.dt-tbl { width: 100% !important; border-collapse: collapse !important; margin: 0 !important; }
        table.dt-tbl thead tr { background: #f8faff !important; border-bottom: 2px solid #eaeffb !important; }
        table.dt-tbl thead th { padding: 11px 20px !important; font-size: 0.69rem !important; font-weight: 700 !important; text-transform: uppercase !important; letter-spacing: 0.08em !important; color: #94a3b8 !important; white-space: nowrap !important; border: none !important; background: transparent !important; vertical-align: middle !important; }
        table.dt-tbl tbody tr { border-bottom: 1px solid #f1f4fb !important; transition: background 0.1s !important; background: #fff !important; cursor: pointer; }
        table.dt-tbl tbody tr:last-child { border-bottom: none !important; }
        table.dt-tbl tbody tr:hover { background: #f5f7ff !important; }
        table.dt-tbl tbody td { padding: 14px 20px !important; border: none !important; vertical-align: middle !important; background: transparent !important; color: #374151 !important; font-size: 0.875rem !important; }

        .dt-date { font-size: 0.8rem; color: #94a3b8; white-space: nowrap; font-weight: 500; }
        .dt-title-main { font-weight: 600; color: #0f172a; font-size: 0.875rem; line-height: 1.4; }
        .dt-lokasi { font-size: 0.8rem; color: #94a3b8; margin-top: 2px; }

        .dt-pill { display: inline-flex; align-items: center; gap: 5px; font-size: 11px; font-weight: 600; border-radius: 99px; padding: 4px 10px; white-space: nowrap; border-width: 1px; border-style: solid; line-height: 1.4; }
        .dt-pill-dot { width: 6px; height: 6px; border-radius: 50%; flex-shrink: 0; }

        .dt-badge-pk { display: inline-block; font-size: 10px; font-weight: 700; border-radius: 6px; padding: 3px 8px; background: #fef2f2; color: #dc2626; border: 1px solid #fecaca; white-space: nowrap; }
        .dt-badge-sd { display: inline-block; font-size: 10px; font-weight: 700; border-radius: 6px; padding: 3px 8px; background: #eff6ff; color: #2563eb; border: 1px solid #bfdbfe; white-space: nowrap; }

        .dt-action { width: 34px; height: 34px; border-radius: 10px; border: 1.5px solid #e5e7eb; background: #f9fafb; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; color: #6b7280; transition: all 0.15s; padding: 0; }
        .dt-action:hover { background: #eef2ff; border-color: #818cf8; color: #4338ca; transform: scale(1.08); }

        .dt-empty { text-align: center !important; padding: 48px 20px !important; color: #94a3b8 !important; font-size: 0.875rem !important; }

        @media (max-width: 575px) {
          table.dt-tbl thead th { padding: 10px 14px !important; }
          table.dt-tbl tbody td { padding: 12px 14px !important; }
        }
      `}</style>

      <div className="dash-stats-grid">
        <StatCard title="TOTAL LAPORAN"        value={stats.total_laporan}            icon={<FileText size={22} />}      bg="#f0f9ff" color="#0369a1" border="#bae6fd" />
        <StatCard title="LAPORAN AKTIF"        value={stats.laporan_aktif}            icon={<AlertTriangle size={22} />} bg="#fffbeb" color="#b45309" border="#fde68a" />
        <StatCard title="LAPORAN SELESAI"      value={stats.laporan_selesai}          icon={<CheckCircle size={22} />}  bg="#f0fdf4" color="#15803d" border="#bbf7d0" />
        <StatCard title="DITUTUP OTOMATIS"     value={stats.laporan_ditutup_otomatis} icon={<XCircle size={22} />}      bg="#fef2f2" color="#dc2626" border="#fecaca" />
      </div>

          {rowsHighRisk.length > 0 && (
            <div className="dt-card" style={{ borderColor:"#fecaca", marginBottom:16 }}>
              <div className="dt-card-header" style={{ background:"#fff5f5", borderBottomColor:"#fecaca" }}>
                <h3 className="dt-card-title">
                  <span className="dt-card-title-bar" style={{ background:"linear-gradient(180deg,#dc2626,#f87171)" }} />
                  <AlertTriangle size={15} color="#dc2626" /> Laporan Kerawanan Tinggi
                </h3>
              </div>
              <div className="dt-wrap">
                <table className="dt-tbl">
                  <thead><tr>
                    <th style={{ width:100 }}>Tanggal</th>
                    <th>Judul Laporan</th>
                    <th style={{ width:160 }}>Kabupaten</th>
                    <th style={{ width:60, textAlign:"center" }}>Aksi</th>
                  </tr></thead>
                  <tbody>
                    {rowsHighRisk.map(r => (
                      <tr key={r.laporan_id} onClick={() => router.push(`/admin/laporan/${r.laporan_id}`)} style={{ cursor:"pointer" }}>
                        <td><span className="dt-date">{r.tanggal ? new Date(r.tanggal).toLocaleDateString("id-ID",{day:"2-digit",month:"short",year:"numeric"}) : "-"}</span></td>
                        <td>
                          <div className="dt-title-main" style={{ color:"#dc2626" }}>{r.judul_laporan || "-"}</div>
                          <div className="dt-lokasi">{r.nama_nagari ? `${r.nama_nagari}, Kec. ${r.nama_kecamatan}` : r.nama_kecamatan || "-"}</div>
                        </td>
                        <td style={{ fontSize:12, color:"#6b7280" }}>{r.nama_kabkota || "-"}</td>
                        <td style={{ textAlign:"center" }}>
                          <button type="button" className="dt-action" onClick={e => { e.stopPropagation(); router.push(`/admin/laporan/${r.laporan_id}`); }}><Search size={14} /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="dt-card">
            <div className="dt-card-header">
              <h3 className="dt-card-title">
                <span className="dt-card-title-bar" />
                Laporan Belum Divalidasi
              </h3>
              <button className="dt-btn-all" onClick={() => router.push("/admin/laporan?status_validasi=belum_divalidasi")}>
                Lihat Semua <ArrowRight size={12} />
              </button>
            </div>
            <div className="dt-wrap">
              <table className="dt-tbl">
                <thead>
                  <tr>
                    <th style={{ width: 100 }}>Tanggal</th>
                    <th>Judul Laporan</th>
                    <th style={{ width: 120 }}>Jenis</th>
                    <th style={{ width: 120 }}>Kerawanan</th>
                    <th style={{ width: 60, textAlign: "center" }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {loadingUnval ? (
                    <tr><td colSpan={5} className="dt-empty">Memuat...</td></tr>
                  ) : rowsUnval.length === 0 ? (
                    <tr><td colSpan={5} className="dt-empty">{errorUnval || "Tidak ada laporan yang menunggu validasi"}</td></tr>
                  ) : rowsUnval.map((r) => {
                    const ker = getKerawananStyle(r.kerawanan);
                    const sts = getStatusStyle(r.status_validasi);
                    const jenis = r.jenis_laporan === "potensi_konflik" ? "PK" : "SD";
                    const tgl = r.tanggal ? new Date(r.tanggal).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" }) : "-";
                    return (
                      <tr key={r.laporan_id} onClick={() => r.laporan_id && router.push(`/admin/laporan/${r.laporan_id}`)}>
                        <td><span className="dt-date">{tgl}</span></td>
                        <td>
                          <div className="dt-title-main">{r.judul_laporan || "-"}</div>
                          <div className="dt-lokasi">{formatLokasi(r)}</div>
                        </td>
                        <td>
                          <span className={jenis === "PK" ? "dt-badge-pk" : "dt-badge-sd"}>
                            {jenis === "PK" ? "Potensi Konflik" : "Situasi Daerah"}
                          </span>
                        </td>
                        <td>
                          {r.kerawanan
                            ? <span className="dt-pill" style={{ background: ker.bg, color: ker.color, borderColor: ker.border }}>
                                <span className="dt-pill-dot" style={{ background: ker.dot }} />
                                {r.kerawanan.charAt(0).toUpperCase() + r.kerawanan.slice(1)}
                              </span>
                            : <span style={{ color: "#cbd5e1", fontSize: 12 }}>�</span>}
                        </td>
                        <td style={{ textAlign: "center" }}>
                          <button type="button" className="dt-action"
                            onClick={(e) => { e.stopPropagation(); r.laporan_id && router.push(`/admin/laporan/${r.laporan_id}`); }}>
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
