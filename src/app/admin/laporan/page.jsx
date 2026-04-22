"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useAutoRefresh } from "@/lib/useSocket";
import { useRouter } from "next/navigation";
import Link from "next/link";
import api from "@/lib/axios";
import DashboardLayout from "@/app/(dashboard)/components/DashboardLayout";
import {
  Home, FileText, Users2, MapPin, UserRound, KeyRound, LogOut,
  Search, Filter, ChevronLeft, ChevronRight, ChevronDown, ChevronUp,
  CheckCircle2, XCircle, Clock, ShieldCheck, ShieldX, AlertTriangle,
  Printer, Eye, Map as MapIcon,
} from "lucide-react";

// --- Config -------------------------------------------------------------------
const KERAWANAN_CFG = {
  tinggi: { cls: "badge-ker-tinggi", label: "Tinggi" },
  sedang: { cls: "badge-ker-sedang", label: "Sedang" },
  rendah: { cls: "badge-ker-rendah", label: "Rendah" },
};
const STATUS_CFG = {
  diterima:         { cls: "badge-status-diterima",  label: "Diterima",          Icon: CheckCircle2 },
  ditolak:          { cls: "badge-status-ditolak",   label: "Ditolak",           Icon: XCircle },
  belum_divalidasi: { cls: "badge-status-pending",   label: "Belum Divalidasi",  Icon: Clock },
  ditutup_otomatis: { cls: "badge-status-ditutup",   label: "Ditutup Otomatis",  Icon: AlertTriangle },
};
const APV_CFG = {
  disetujui: { cls: "badge-apv-disetujui", label: "Disetujui Kepala", Icon: ShieldCheck },
  ditolak:   { cls: "badge-apv-ditolak",   label: "Ditolak Kepala",   Icon: ShieldX },
  menunggu:  { cls: "badge-apv-menunggu",  label: "Menunggu Kepala",  Icon: Clock },
};

const LIMIT = 10;

const getRowTypeId = (row) => {
  const type = row.jenis_laporan === "potensi_konflik" ? "PK"
    : row.jenis_laporan === "situasi_daerah" ? "SD"
    : (row.type === "PK" || row.type === "SD") ? row.type : null;
  return { type, id: row.laporan_id || row.id };
};

const formatLokasi = (r) => {
  const parts = [];
  if (r.nama_nagari)    parts.push(r.nama_nagari);
  if (r.nama_kecamatan) parts.push(`Kec. ${r.nama_kecamatan}`);
  return parts.length ? parts.join(", ") : (r.alamat_lengkap || "-");
};

// --- Main ---------------------------------------------------------------------
export default function AdminLaporanPage() {
  const router = useRouter();

  const [userName, setUserName]     = useState("Admin");
  const [userRegion, setUserRegion] = useState("Provinsi Sumatera Barat");
  const [isLoading, setIsLoading]   = useState(true);

      const [activeTab, setActiveTab] = useState("all");
  const activeFilterRef = useRef({});
  const [showFilter, setShowFilter] = useState(true);

  // Filter state
  const [fTitle, setFTitle]   = useState("");
  const [fJenis, setFJenis]   = useState("");
  const [fFrom, setFFrom]     = useState("");
  const [fTo, setFTo]         = useState("");
  const [fKab, setFKab]       = useState("");
  const [kabList, setKabList] = useState([]);

  // Unvalidated tab
  const [rowsUnval, setRowsUnval]             = useState([]);
  const [pageUnval, setPageUnval]             = useState(1);
  const [totalPagesUnval, setTotalPagesUnval] = useState(1);
  const [totalUnval, setTotalUnval]           = useState(0);
  const [loadingUnval, setLoadingUnval]       = useState(false);
  const [errorUnval, setErrorUnval]           = useState("");

  // All tab
  const [rows, setRows]           = useState([]);
  const [page, setPage]           = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal]         = useState(0);
  const [loadingAll, setLoadingAll] = useState(false);
  const [errorAll, setErrorAll]   = useState("");

  // Filter status validasi (untuk tab Semua Laporan)
  const [fStatus, setFStatus] = useState("");

  // Selesai tab
  const [rowsSelesai, setRowsSelesai]         = useState([]);
  const [pageSelesai, setPageSelesai]         = useState(1);
  const [totalPagesSelesai, setTotalPagesSelesai] = useState(1);
  const [totalSelesai, setTotalSelesai]       = useState(0);
  const [loadingSelesai, setLoadingSelesai]   = useState(false);
  const [errorSelesai, setErrorSelesai]       = useState("");

  const navItems = useMemo(() => ([
    { label: "Dashboard",          icon: Home,      href: "/dashboard-admin" },
    { label: "Persebaran Data",           icon: MapIcon,   href: "/admin/pemetaan" },
    { label: "Laporan",            icon: FileText,  active: true, href: "/admin/laporan" },
    { label: "Kelola Data Master", icon: FileText,  href: "/admin/master" },
    { label: "Kelola Pengguna",    icon: Users2,    href: "/admin/kelola-pengguna" },
    { label: "Akun",               icon: UserRound, href: "/akun" },
    { label: "Ganti Password",     icon: KeyRound,  href: "/ganti-password" },
    { label: "Keluar",             icon: LogOut,    href: "/logout-admin" },
  ]), []);

  // -- Fetch ----------------------------------------------------------------
  const buildParams = (overrides = {}) => {
    const f = {
      search:         overrides.search         === null ? undefined : (overrides.search         ?? (fTitle || undefined)),
      jenis:          overrides.jenis          === null ? undefined : (overrides.jenis          ?? (fJenis || undefined)),
      tanggal_dari:   overrides.tanggal_dari   === null ? undefined : (overrides.tanggal_dari   ?? (fFrom  || undefined)),
      tanggal_sampai: overrides.tanggal_sampai === null ? undefined : (overrides.tanggal_sampai ?? (fTo    || undefined)),
      kode_kab:        overrides.kode_kab       === null ? undefined : (overrides.kode_kab       ?? (fKab    || undefined)),
      status_validasi: overrides.status_validasi === null ? undefined : (overrides.status_validasi ?? (fStatus || undefined)),
    };
    return Object.fromEntries(Object.entries(f).filter(([, v]) => v !== undefined));
  };

  const fetchUnvalidated = async (pageNum = 1, overrides = {}) => {
    setLoadingUnval(true); setErrorUnval("");
    try {
      const resp = await api.get("/api/admin/laporan", {
        params: { page: pageNum, limit: 10, status_validasi: "belum_divalidasi", ...buildParams(overrides) },
        validateStatus: () => true,
      });
      if (resp.status === 401) { router.push("/login"); return; }
      if (resp.status >= 200 && resp.status < 300) {
        const list = Array.isArray(resp.data?.data) ? resp.data.data : [];
        const pg = resp.data?.pagination;
        setRowsUnval(list);
        setPageUnval(pg?.page || pageNum);
        setTotalPagesUnval(pg?.totalPages || 1);
        setTotalUnval(pg?.total || list.length);
      } else { setErrorUnval(resp.data?.message || "Gagal memuat data"); setRowsUnval([]); }
    } catch (e) { setErrorUnval(e.message); setRowsUnval([]); }
    finally { setLoadingUnval(false); }
  };

  const fetchAll = async (pageNum = 1, overrides = {}) => {
    setLoadingAll(true); setErrorAll("");
    try {
      const resp = await api.get("/api/admin/laporan", {
        params: { page: pageNum, limit: 10, ...buildParams(overrides) },
        validateStatus: () => true,
      });
      if (resp.status === 401) { router.push("/login"); return; }
      if (resp.status >= 200 && resp.status < 300) {
        const list = Array.isArray(resp.data?.data) ? resp.data.data : [];
        const pg = resp.data?.pagination;
        setRows(list);
        setPage(pg?.page || pageNum);
        setTotalPages(pg?.totalPages || 1);
        setTotal(pg?.total || list.length);
      } else { setErrorAll(resp.data?.message || "Gagal memuat data"); setRows([]); }
    } catch (e) { setErrorAll(e.message); setRows([]); }
    finally { setLoadingAll(false); }
  };

  const fetchSelesai = async (pageNum = 1, overrides = {}) => {
    setLoadingSelesai(true); setErrorSelesai("");
    try {
      const resp = await api.get("/api/admin/laporan", {
        params: { page: pageNum, limit: 10, selesai: "true", ...buildParams(overrides) },
        validateStatus: () => true,
      });
      if (resp.status === 401) { router.push("/login"); return; }
      if (resp.status >= 200 && resp.status < 300) {
        const list = Array.isArray(resp.data?.data) ? resp.data.data : [];
        const pg = resp.data?.pagination;
        setRowsSelesai(list);
        setPageSelesai(pg?.page || pageNum);
        setTotalPagesSelesai(pg?.totalPages || 1);
        setTotalSelesai(pg?.total || list.length);
      } else { setErrorSelesai(resp.data?.message || "Gagal memuat data"); setRowsSelesai([]); }
    } catch (e) { setErrorSelesai(e.message); setRowsSelesai([]); }
    finally { setLoadingSelesai(false); }
  };

  useEffect(() => {
    const init = async () => {
      try {
        const me = await api.get("/api/auth/me", { validateStatus: () => true });
            const u = me.data?.data || {}; if (!u || u.role !== 'admin') { router.push('/login'); return; }
        setUserName(u.name || u.nama || "Admin");
        setUserRegion(u.region || "Provinsi Sumatera Barat");
        await Promise.all([fetchUnvalidated(1), fetchAll(1), fetchSelesai(1)]);
        try {
          const kabResp = await api.get("/api/wilayah/kabupaten?kode_prov=13", { validateStatus: () => true });
          setKabList(kabResp.data?.data || kabResp.data || []);
        } catch {}
      } finally { setIsLoading(false); }
    };
    init();
  }, []); // eslint-disable-line

  // ── REALTIME: auto-refresh semua tab saat ada perubahan laporan ──
  useAutoRefresh(() => {
    const f = activeFilterRef.current;
    fetchUnvalidated(pageUnval, f);
    fetchAll(page, f);
    fetchSelesai(pageSelesai, f);
  }, ['laporan_pk_baru', 'laporan_sd_baru', 'laporan_updated', 'laporan_deleted']);
  const doSearch = async () => {
    try {
    const ov = { search: fTitle || undefined, jenis: fJenis || undefined, tanggal_dari: fFrom || undefined, tanggal_sampai: fTo || undefined, kode_kab: fKab || undefined, status_validasi: fStatus || undefined };
    activeFilterRef.current = ov;
    await fetchUnvalidated(1, ov);
    await fetchAll(1, ov);
    await fetchSelesai(1, ov);
    } catch(err) { console.error("doSearch ERROR:", err); }
  };

  const doReset = () => {
        setFTitle(""); setFJenis(""); setFFrom(""); setFTo(""); setFKab(""); setFStatus("");
    activeFilterRef.current = {};
        const empty = { search: null, jenis: null, tanggal_dari: null, tanggal_sampai: null, kode_kab: null, status_validasi: null };
    fetchUnvalidated(1, empty);
    fetchAll(1, empty);
    fetchSelesai(1, empty);
  };

  // -- Shared table renderer -------------------------------------------------
  const renderTable = ({ data, loading, error: err, curPage, totPages, total: tot, onPageChange, showStatus = true }) => (
    <>
      <div style={{ overflowX: "auto" }}>
        <table className="lp-table">
          <thead>
            <tr>
              <th style={{ width: 44 }}>No</th>
              <th style={{ width: 96 }}>Tanggal</th>
              <th>Judul Laporan</th>
              <th style={{ width: 160 }}>Kabupaten</th>
              <th style={{ width: 190 }}>Lokasi</th>
              <th style={{ width: 110 }}>Jenis</th>
              {showStatus && <th style={{ width: 160 }}>Status</th>}
              <th style={{ width: 80 }} className="text-center">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <tr key={i}>
                  {Array.from({ length: showStatus ? 8 : 7 }).map((__, j) => (
                    <td key={j}><div className="lp-skel" style={{ width: j === 2 ? "75%" : j === 3 ? "85%" : "55%" }} /></td>
                  ))}
                </tr>
              ))
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={showStatus ? 8 : 7}>
                  <div className="lp-empty">
                    <div className="lp-empty-icon"><FileText size={28} color="#d1d5db" /></div>
                    <div style={{ fontSize: 14, fontWeight: 600, color: "#6b7280" }}>
                      {err || "Tidak ada data laporan"}
                    </div>
                  </div>
                </td>
              </tr>
            ) : data.map((r, idx) => {
              const { type, id } = getRowTypeId(r);
              const lokasi  = formatLokasi(r);
              const kab     = r.nama_kabkota || "-";
              const tanggal = r.tanggal ? new Date(r.tanggal).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" }) : "-";
              const jenis   = type === "PK" ? (r.nama_potensi || "PK") : (r.nama_klasifikasi || "SD");
              const jenisLabel = type === "PK" ? "Potensi Konflik" : "Situasi Daerah";

              const sv     = r.status_validasi || "belum_divalidasi";
              const svCfg  = STATUS_CFG[sv] || STATUS_CFG.belum_divalidasi;
              const SvIcon = svCfg.Icon;

              const ker    = (r.kerawanan || "").toLowerCase();
              const kerCfg = KERAWANAN_CFG[ker] || null;

              const apv    = r.approval_status;
              const apvCfg = apv ? (APV_CFG[apv] || APV_CFG.menunggu) : null;

              return (
                <tr key={r.laporan_id || idx}>
                  <td style={{ color: "#9ca3af", fontSize: 12 }}>{(curPage - 1) * LIMIT + idx + 1}</td>
                  <td style={{ whiteSpace: "nowrap", color: "#6b7280", fontSize: 12 }}>{tanggal}</td>
                  <td>
                    <div style={{ fontWeight: 600, color: "#111827", fontSize: 13 }}>{r.judul_laporan || "-"}</div>
                    <div style={{ fontSize: 11, color: "#9ca3af", marginTop: 2 }}>{jenisLabel}</div>
                  </td>
                  <td style={{ fontSize: 12, color: "#6b7280" }}>{kab}</td>
                  <td style={{ fontSize: 12, color: "#6b7280", maxWidth: 190 }}>{lokasi}</td>
                  <td>
                    <span className="lp-badge" style={{ background: "#eff6ff", color: "#1d4ed8", border: "1px solid #bfdbfe" }}>
                      {jenis}
                    </span>
                  </td>
                  {showStatus && (
                    <td>
                      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                        <span className={`lp-badge ${svCfg.cls}`}><SvIcon size={10} /> {svCfg.label}</span>
                        {type === "PK" && apvCfg && (
                          <span className={`lp-badge ${apvCfg.cls}`}><apvCfg.Icon size={10} /> {apvCfg.label}</span>
                        )}
                        {type === "PK" && kerCfg && (
                          <span className={`lp-badge ${kerCfg.cls}`}><AlertTriangle size={10} /> {kerCfg.label}</span>
                        )}
                      </div>
                    </td>
                  )}
                  <td>
                    <div style={{ display: "flex", gap: 6, justifyContent: "center" }}>
                      <Link href={id ? `/admin/laporan/${id}?type=${type}` : "#"} className="lp-action-btn" title="Lihat Detail">
                        <Eye size={13} />
                      </Link>
                      {sv === "diterima" && (
                        <button type="button" className="lp-action-btn print" title="Cetak"
                          onClick={() => router.push(`/admin/laporan/${id}/print?type=${type}`)}>
                          <Printer size={13} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {!loading && data.length > 0 && (
        <div className="lp-pagination">
          <span style={{ fontSize: 12, color: "#6b7280" }}>
            Halaman <strong>{curPage}</strong> dari <strong>{totPages}</strong>
            {tot > 0 && <> &nbsp;·&nbsp; {tot} laporan</>}
          </span>
          <div style={{ display: "flex", gap: 8 }}>
            <button className="lp-pag-btn" disabled={curPage <= 1 || loading} onClick={() => onPageChange(curPage - 1)}>
              <ChevronLeft size={14} /> Sebelumnya
            </button>
            <button className="lp-pag-btn" disabled={curPage >= totPages || loading} onClick={() => onPageChange(curPage + 1)}>
              Selanjutnya <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}
    </>
  );

  if (isLoading) {
    return (
      <div className="min-vh-100 d-flex align-items-center justify-content-center">
        <div className="spinner-border" style={{ color: "#233897" }} />
      </div>
    );
  }

  const tabTitle = activeTab === "unval" ? "Laporan Belum Divalidasi" : activeTab === "selesai" ? "Laporan Selesai" : "Semua Laporan";







  return (
    <DashboardLayout
      title="Admin - Laporan"
      logoSrc="/logo-sumbar.png"
      logoAlt="Logo Kesbangpol Sumbar"
      organization="Badan Kesbangpol"
      subOrganization="Provinsi Sumatera Barat"
      navItems={navItems}
      userName={userName}
      userRegion={userRegion}
      headerTitle="Laporan Masuk"
    >
      <style>{`
        :root {
          --brand: #233897;
          --brand-dark: #1a2b73;
          --brand-light: #eef2ff;
          --surface: #ffffff;
          --surface-2: #f8fafc;
          --border: #e5e7eb;
          --text: #111827;
          --text-muted: #6b7280;
          --radius: 12px;
          --shadow: 0 4px 24px rgba(35,56,151,.08);
        }

        /* -- Tabs -- */
        .lp-tabs { display: flex; gap: 8px; margin-bottom: 20px; flex-wrap: wrap; }
        .lp-tab {
          display: inline-flex; align-items: center; gap: 7px;
          padding: 9px 20px; border-radius: 99px; font-size: 13px; font-weight: 600;
          border: 1.5px solid var(--border); background: var(--surface);
          color: var(--text-muted); cursor: pointer; transition: all .18s; white-space: nowrap;
        }
        .lp-tab:hover { border-color: var(--brand); color: var(--brand); background: var(--brand-light); }
        .lp-tab.active { background: var(--brand); color: #fff; border-color: var(--brand); box-shadow: 0 4px 14px rgba(35,56,151,.25); }


        .lp-tab .tab-count {
          min-width: 20px; height: 20px; border-radius: 99px; font-size: 11px;
          padding: 0 6px; font-weight: 700; display: inline-flex; align-items: center; justify-content: center;
          background: rgba(255,255,255,.25);
        }
        .lp-tab:not(.active) .tab-count { background: #e5e7eb; color: var(--text-muted); }

        /* -- Filter card -- */
        .lp-filter-card { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); box-shadow: var(--shadow); overflow: hidden; margin-bottom: 16px; }
        .lp-filter-toggle { display: flex; align-items: center; justify-content: space-between; padding: 13px 20px; cursor: pointer; user-select: none; font-size: 13px; font-weight: 600; color: var(--text); }
        .lp-filter-toggle:hover { background: var(--surface-2); }
        .lp-filter-body { padding: 16px 20px; border-top: 1px solid var(--border); }
        .lp-filter-body .form-control, .lp-filter-body .form-select { font-size: 13px; border-radius: 8px; border-color: var(--border); height: 38px; }
        .lp-filter-body .form-control:focus, .lp-filter-body .form-select:focus { border-color: var(--brand); box-shadow: 0 0 0 3px rgba(35,56,151,.1); }

        /* -- Table card -- */
        .lp-table-card { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); box-shadow: var(--shadow); overflow: hidden; }
        .lp-table-head { display: flex; align-items: center; justify-content: space-between; padding: 14px 20px; border-bottom: 1px solid var(--border); }
        .lp-table-title { display: flex; align-items: center; gap: 10px; font-size: 13px; font-weight: 700; color: var(--text); text-transform: uppercase; letter-spacing: .06em; }
        .lp-table-title-icon { width: 36px; height: 36px; border-radius: 10px; background: var(--brand-light); display: flex; align-items: center; justify-content: center; }

        /* -- Table -- */
        .lp-table { width: 100%; border-collapse: collapse; font-size: 13px; }
        .lp-table thead tr { background: #f8faff !important; border-bottom: 2px solid #eaeffb !important; }
        .lp-table th { padding: 11px 18px !important; color: #94a3b8 !important; font-weight: 700 !important; font-size: 0.69rem !important; text-transform: uppercase !important; letter-spacing: 0.08em !important; white-space: nowrap !important; border: none !important; background: transparent !important; }
        .lp-table th:first-child { padding-left: 20px; }
        .lp-table th:last-child { padding-right: 20px; }
        .lp-table td { padding: 12px 18px !important; color: #374151 !important; border-bottom: 1px solid #f1f4fb !important; border-top: none !important; vertical-align: middle !important; }
        .lp-table td:first-child { padding-left: 20px; }
        .lp-table td:last-child { padding-right: 20px; }
        .lp-table tbody tr:last-child td { border-bottom: none; }
        .lp-table tbody tr:hover { background: #f5f7ff !important; }

        /* skeleton */
        .lp-skel { height: 13px; border-radius: 6px; background: linear-gradient(90deg,#f0f0f0 25%,#e4e4e4 50%,#f0f0f0 75%); background-size: 200%; animation: skel 1.2s infinite; }
        @keyframes skel { 0%{background-position:200%} 100%{background-position:-200%} }

        /* -- Badges -- */
        .lp-badge { display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px; border-radius: 99px; font-size: 11px; font-weight: 600; white-space: nowrap; }
        .badge-ker-tinggi { background:#fef2f2; color:#dc2626; border:1px solid #fecaca; border-radius:99px; }
        .badge-ker-sedang { background:#fffbeb; color:#d97706; border:1px solid #fde68a; border-radius:99px; }
        .badge-ker-rendah { background:#f0fdf4; color:#16a34a; border:1px solid #bbf7d0; border-radius:99px; }
        .badge-status-diterima { background:#f0fdf4; color:#16a34a; border:1px solid #bbf7d0; border-radius:99px; }
        .badge-status-ditolak { background:#fef2f2; color:#dc2626; border:1px solid #fecaca; border-radius:99px; }
        .badge-status-pending { background:#fffbeb; color:#d97706; border:1px solid #fde68a; border-radius:99px; }
        .badge-status-ditutup { background:#f3f4f6; color:#6b7280; border:1px solid #d1d5db; border-radius:99px; }
        .badge-apv-disetujui   { background:#dbeafe; color:#1e40af; border:1px solid #93c5fd; }
        .badge-apv-ditolak     { background:#fee2e2; color:#b91c1c; border:1px solid #fca5a5; }
        .badge-apv-menunggu    { background:#f3f4f6; color:#6b7280; border:1px solid #d1d5db; }

        /* -- Action -- */
        .lp-action-btn { width: 30px; height: 30px; border-radius: 8px; border: 1px solid var(--border); display: inline-flex; align-items: center; justify-content: center; background: var(--surface); color: var(--text-muted); cursor: pointer; transition: all .15s; }
        .lp-action-btn:hover { background: var(--brand); color: #fff; border-color: var(--brand); }
        .lp-action-btn.print:hover { background: #1f2937; border-color: #1f2937; }

        /* -- Pagination -- */
        .lp-pagination { display: flex; align-items: center; justify-content: space-between; padding: 14px 20px; border-top: 1px solid var(--border); }
        .lp-pag-btn { display: inline-flex; align-items: center; gap: 5px; padding: 7px 14px; border-radius: 8px; font-size: 12px; font-weight: 600; border: 1.5px solid var(--border); background: var(--surface); color: var(--text); cursor: pointer; transition: all .15s; }
        .lp-pag-btn:hover:not(:disabled) { border-color: var(--brand); color: var(--brand); background: var(--brand-light); }
        .lp-pag-btn:disabled { opacity: .4; cursor: not-allowed; }

        /* -- Empty -- */
        .lp-empty { padding: 52px 20px; display: flex; flex-direction: column; align-items: center; gap: 12px; }
        .lp-empty-icon { width: 64px; height: 64px; border-radius: 16px; background: var(--surface-2); display: flex; align-items: center; justify-content: center; }
      `}</style>

      <div style={{ maxWidth: 1200, margin: "0 auto" }}>

        {/* -- Tabs -- */}
        <div className="lp-tabs">
          <button
            className={`lp-tab ${activeTab === "all" ? "active" : ""}`}
            onClick={() => setActiveTab("all")}
          >
            <FileText size={14} />
            Semua Laporan
            <span className="tab-count">{total}</span>
          </button>
          <button
            className={`lp-tab ${activeTab === "unval" ? "active" : ""}`}
            onClick={() => setActiveTab("unval")}
          >
            <Clock size={14} />
            Perlu Validasi
            <span className="tab-count">{totalUnval}</span>
          </button>
          <button
            className={`lp-tab ${activeTab === "selesai" ? "active" : ""}`}
            onClick={() => setActiveTab("selesai")}
          >
            <CheckCircle2 size={14} />
            Selesai
            <span className="tab-count">{totalSelesai}</span>
          </button>


        </div>
        {/* -- Filter -- */}
        <div className="lp-filter-card">
          <div className="lp-filter-toggle" onClick={() => setShowFilter(v => !v)}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Filter size={14} color="var(--brand)" />
              <span>Filter &amp; Pencarian</span>
            </div>
            {showFilter ? <ChevronUp size={16} color="#9ca3af" /> : <ChevronDown size={16} color="#9ca3af" />}
          </div>

          {showFilter && (
            <div className="lp-filter-body">
              <div className="row g-3 mb-3">
                <div className="col-12 col-md-6">
                  <label style={{ fontSize: 11, fontWeight: 700, color: "#9ca3af", letterSpacing: ".05em", display: "block", marginBottom: 6 }}>JUDUL LAPORAN</label>
                  <input type="text" className="form-control" placeholder="Cari judul laporan..." value={fTitle} onChange={e => setFTitle(e.target.value)}
                    onKeyDown={e => e.key === "Enter" && doSearch()} />
                </div>
                <div className="col-12 col-md-6">
                  <label style={{ fontSize: 11, fontWeight: 700, color: "#9ca3af", letterSpacing: ".05em", display: "block", marginBottom: 6 }}>JENIS LAPORAN</label>
                  <select className="form-select" value={fJenis} onChange={e => setFJenis(e.target.value)}>
                    <option value="">Semua Jenis</option>
                    <option value="PK">Potensi Konflik</option>
                    <option value="SD">Situasi Daerah</option>
                  </select>
                </div>
              </div>
              <div className="row g-3 mb-3">
                <div className="col-12 col-md-6">
                  <label style={{ fontSize: 11, fontWeight: 700, color: "#9ca3af", letterSpacing: ".05em", display: "block", marginBottom: 6 }}>TANGGAL DARI</label>
                  <input type="date" className="form-control" value={fFrom} onChange={e => setFFrom(e.target.value)} />
                </div>
                <div className="col-12 col-md-6">
                  <label style={{ fontSize: 11, fontWeight: 700, color: "#9ca3af", letterSpacing: ".05em", display: "block", marginBottom: 6 }}>TANGGAL SAMPAI</label>
                  <input type="date" className="form-control" value={fTo} onChange={e => setFTo(e.target.value)} />
                </div>
              </div>
              <div className="row g-3 mb-3">
                <div className="col-12">
                  <label style={{ fontSize: 11, fontWeight: 700, color: "#9ca3af", letterSpacing: ".05em", display: "block", marginBottom: 6 }}>KABUPATEN / KOTA</label>
                  <select className="form-select" value={fKab} onChange={e => setFKab(e.target.value)}>
                    <option value="">Semua Kabupaten/Kota</option>
                    {kabList.map(k => (
                      <option key={k.kode_kab} value={k.kode_kab}>{k.nama_kabkota}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="row g-3 mb-3">
                <div className="col-12">
                  <label style={{ fontSize: 11, fontWeight: 700, color: "#9ca3af", letterSpacing: ".05em", display: "block", marginBottom: 6 }}>STATUS VALIDASI</label>
                  <select className="form-select" value={fStatus} onChange={e => setFStatus(e.target.value)}>
                    <option value="">Semua Status</option>
                    <option value="diterima">Diterima</option>
                    <option value="ditolak">Ditolak</option>
                    <option value="ditutup_otomatis">Ditutup Otomatis</option>
                  </select>
                </div>
              </div>
              <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", paddingTop: 12, borderTop: "1px solid var(--border)" }}>
                {activeTab === "all" && (
                  <button className="btn btn-sm btn-outline-secondary fw-semibold d-inline-flex align-items-center gap-2" style={{ borderRadius: 8, fontSize: 13 }}
                    onClick={() => {
                      const qs = new URLSearchParams();
                      if (fTitle) qs.set("title", fTitle);
                      if (fFrom)  qs.set("from", fFrom);
                      if (fTo)    qs.set("to", fTo);
                      if (fJenis) qs.set("jenis", fJenis);
                      if (fKab)   qs.set("kode_kab", fKab);
                      if (fStatus) qs.set("status_validasi", fStatus);
                      router.push(`/admin/laporan/print?${qs.toString()}`);
                    }}>
                    <Printer size={14} /> Cetak
                  </button>
                )}
                <button className="btn btn-sm btn-outline-secondary fw-semibold" style={{ borderRadius: 8, fontSize: 13 }} onClick={doReset}>
                  Reset
                </button>
                <button className="btn btn-sm fw-semibold d-inline-flex align-items-center gap-2"
                  style={{ borderRadius: 8, fontSize: 13, background: "var(--brand)", color: "#fff", border: "none", minWidth: 80 }}
                  onClick={doSearch}>
                  <Search size={14} /> Cari
                </button>
              </div>
            </div>
          )}
        </div>

        {/* -- Table -- */}
        <div className="lp-table-card">
          <div className="lp-table-head">
            <div className="lp-table-title">
              <div className="lp-table-title-icon">
                <FileText size={18} color="var(--brand)" />
              </div>
              {tabTitle}
            </div>
          </div>

          {activeTab === "unval" && renderTable({
            data: rowsUnval,
            loading: loadingUnval,
            error: errorUnval,
            curPage: pageUnval,
            totPages: totalPagesUnval,
            total: totalUnval,
            onPageChange: (p) => fetchUnvalidated(p, buildParams()),
            showStatus: false,
          })}

          

          {activeTab === "all" && renderTable({
            data: rows,
            loading: loadingAll,
            error: errorAll,
            curPage: page,
            totPages: totalPages,
            total,
            onPageChange: (p) => fetchAll(p, buildParams()),
            showStatus: true,
          })}

          {activeTab === "selesai" && renderTable({
            data: rowsSelesai,
            loading: loadingSelesai,
            error: errorSelesai,
            curPage: pageSelesai,
            totPages: totalPagesSelesai,
            total: totalSelesai,
            onPageChange: (p) => fetchSelesai(p, buildParams()),
            showStatus: true,
          })}

          
        </div>
      </div>
    </DashboardLayout>
  );
}
