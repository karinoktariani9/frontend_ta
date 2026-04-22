"use client";
import Link from "next/link";
import DashboardLayout from "@/app/(dashboard)/components/DashboardLayout";
import { Home, FileText, UserRound, KeyRound, LogOut, Plus, Printer, Search, Filter, ChevronLeft, ChevronRight, AlertTriangle, ShieldAlert, CheckCircle2, Clock, XCircle, Bell } from "lucide-react";
import { useEffect, useState } from "react";
import { useAutoRefresh } from "@/lib/useSocket";
import { useRouter, useSearchParams } from "next/navigation";
import api from "@/lib/axios";

const kerawananConfig = {
  tinggi:  { cls: "badge-ker-tinggi",  label: "Tinggi" },
  sedang:  { cls: "badge-ker-sedang",  label: "Sedang" },
  rendah:  { cls: "badge-ker-rendah",  label: "Rendah" },
};

const statusConfig = {
  diterima:        { cls: "badge-status-diterima", label: "Diterima",        icon: CheckCircle2 },
  ditolak:         { cls: "badge-status-ditolak",  label: "Ditolak",         icon: XCircle },
  belum_divalidasi:{ cls: "badge-status-pending",  label: "Belum Divalidasi",icon: Clock },
};

const approvalConfig = {
  disetujui: { cls: "badge-apv-disetujui", label: "Disetujui Kepala" },
  ditolak:   { cls: "badge-apv-ditolak",   label: "Ditolak Kepala" },
  menunggu:  { cls: "badge-apv-menunggu",  label: "Menunggu Kepala" },
};

const formatLokasi = (r) => {
  const parts = [];
  if (r.nama_nagari)    parts.push(r.nama_nagari);
  if (r.nama_kecamatan) parts.push(`Kec. ${r.nama_kecamatan}`);
  return parts.length ? parts.join(", ") : (r.alamat_lengkap || r.nama_kabkota || "-");
};

export default function PotensiKonflikPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [user, setUser]           = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [rows, setRows]           = useState([]);
  const [page, setPage]           = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal]         = useState(0);
  const [filters, setFilters]     = useState({ title: "", status: "", kerawanan: "", jenis_potensi_id: "", from: "", to: "" });
  const [activeTab, setActiveTab] = useState(() => {
    if (typeof window !== "undefined") {
      const p = new URLSearchParams(window.location.search).get("tab");
      if (p === "all" || p === "pending" || p === "diterima") return p;
    }
    return "all";
  });
  const [error, setError]         = useState("");
  const [showFilter, setShowFilter] = useState(false);
  const [jenisList, setJenisList] = useState([]);
  const [rowsDiterima, setRowsDiterima]         = useState([]);
  const [pageDiterima, setPageDiterima]         = useState(1);
  const [totalPagesDiterima, setTotalPagesDiterima] = useState(1);
  const [totalDiterima, setTotalDiterima]       = useState(0);
  const [loadingDiterima, setLoadingDiterima]   = useState(false);
  const [rowsTutupOtomatis, setRowsTutupOtomatis]     = useState([]);
  const [pageTutupOtomatis, setPageTutupOtomatis]     = useState(1);
  const [totalPagesTutupOtomatis, setTotalPagesTutupOtomatis] = useState(1);
  const [totalTutupOtomatis, setTotalTutupOtomatis]   = useState(0);
  const [loadingTutupOtomatis, setLoadingTutupOtomatis] = useState(false);

  const isKepala = user?.jabatan === "kepala";

  useEffect(() => {
    api.get("/api/auth/me", { validateStatus: () => true }).then((res) => {
            if (res.status === 200) { const u = res.data?.data || null; if (u?.role === 'admin') { router.push('/admin/laporan'); return; } if (u?.role === 'fkdm') { router.push('/situasi-daerah'); return; } setUser(u); }
      else if (res.status === 401) router.push("/login");
    });
    api.get("/api/categories?jenis=potensi_konflik", { validateStatus: () => true }).then((res) => {
      if (res.status >= 200 && res.status < 300 && Array.isArray(res.data?.data)) {
        setJenisList(res.data.data);
      }
    }).catch(() => {});
  }, [router]);

  const fetchData = async (pageNum = 1, overrideFilters) => {;
    setIsLoading(true);
    setError("");
    try {
      const f = overrideFilters ?? filters;
      const params = { page: pageNum, limit: 20 };
      if (f.title)           params.search           = f.title;
      if (f.status)          params.status_validasi  = f.status;
      if (f.kerawanan)       params.kerawanan        = f.kerawanan;
      if (f.jenis_potensi_id) params.jenis_potensi_id = f.jenis_potensi_id;
      if (f.from)            params.from             = f.from;
      if (f.to)              params.to               = f.to;
      const resp = await api.get("/api/laporan-pk", { params, validateStatus: () => true });
      if (resp.status === 401) { router.push("/login"); return; }
      if (resp.status >= 200 && resp.status < 300) {
        setRows(Array.isArray(resp.data?.data) ? resp.data.data : []);
        const pg = resp.data?.pagination;
        setPage(pg?.page || 1);
        setTotalPages(pg?.totalPages || 1);
        setTotal(pg?.total || 0);
      } else {
        setError(resp.data?.message || "Gagal memuat data");
        setRows([]);
      }
    } catch (e) {
      setError(e.message || "Terjadi kesalahan");
      setRows([]);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchDiterima = async (pageNum = 1) => {
    setLoadingDiterima(true);
    try {
      const resp = await api.get("/api/laporan-pk", { params: { page: pageNum, limit: 10, status_validasi: "diterima" }, validateStatus: () => true });
      if (resp.status >= 200 && resp.status < 300) {
        setRowsDiterima(Array.isArray(resp.data?.data) ? resp.data.data : []);
        const pg = resp.data?.pagination;
        setPageDiterima(pg?.page || 1);
        setTotalPagesDiterima(pg?.totalPages || 1);
        setTotalDiterima(pg?.total || 0);
      }
    } catch(e) {} finally { setLoadingDiterima(false); }
  };

  const fetchTutupOtomatis = async (pageNum = 1) => {
    setLoadingTutupOtomatis(true);
    try {
      const resp = await api.get("/api/laporan-pk", { params: { page: pageNum, limit: 10, status_validasi: "ditutup_otomatis" }, validateStatus: () => true });
      if (resp.status >= 200 && resp.status < 300) {
        setRowsTutupOtomatis(Array.isArray(resp.data?.data) ? resp.data.data : []);
        const pg = resp.data?.pagination;
        setPageTutupOtomatis(pg?.page || 1);
        setTotalPagesTutupOtomatis(pg?.totalPages || 1);
        setTotalTutupOtomatis(pg?.total || 0);
      }
    } catch(e) {} finally { setLoadingTutupOtomatis(false); }
  };

  useEffect(() => { fetchData(1); fetchDiterima(1); fetchTutupOtomatis(1); }, []); // eslint-disable-line
  // -- REALTIME --
  useAutoRefresh(() => fetchData(page), ['laporan_pk_baru', 'laporan_updated', 'laporan_deleted']);

  const navItems = [
    { label: "Dashboard",       icon: Home,      href: "/dashboard" },
    { label: "Potensi Konflik", icon: FileText,  active: true, href: "/potensi-konflik" },
    { label: "Akun",            icon: UserRound, href: "/akun" },
    { label: "Ganti Password",  icon: KeyRound,  href: "/ganti-password" },
    { label: "Keluar", icon: LogOut, onClick: () => { document.dispatchEvent(new CustomEvent("sitimdu:logout")); } },
  ];

  const dataset = activeTab === "pending"
    ? rows.filter((r) => (!r.approval_status || r.approval_status === "menunggu") && r.status_validasi === "belum_divalidasi")
    : activeTab === "diterima" ? rowsDiterima
    : activeTab === "tutup_otomatis" ? rowsTutupOtomatis
    : rows;

  const pendingCount = rows.filter((r) => (!r.approval_status || r.approval_status === "menunggu") && r.status_validasi === "belum_divalidasi").length;
  const activeFilterCount = [filters.title, filters.status, filters.kerawanan, filters.jenis_potensi_id, filters.from, filters.to].filter(Boolean).length;

  return (
    <DashboardLayout
      logoSrc="/logo-sumbar.png"
      logoAlt="Logo Sumatera Barat"
      organization="Badan Kesbangpol"
      subOrganization="Provinsi Sumatera Barat"
      navItems={navItems}
      userName={user?.nama || user?.name || "Pengguna"}
      userRegion={user?.region || "Wilayah"}
      headerTitle="Potensi Konflik"
    >
      <style>{`
        :root {
          --brand: #233897; --brand-dark: #1a2b73; --brand-light: #eef2ff;
          --surface: #ffffff; --surface-2: #f8fafc; --border: #e5e7eb;
          --text: #111827; --text-muted: #6b7280;
          --radius: 12px; --shadow: 0 4px 24px rgba(35,56,151,.08);
        }

        /* -- TABS: scrollable horizontal di HP -- */
        .pk-tabs {
          display: flex; gap: 8px;
          overflow-x: auto; -webkit-overflow-scrolling: touch;
          padding-bottom: 4px;
          scrollbar-width: none;
        }
        .pk-tabs::-webkit-scrollbar { display: none; }

        .pk-tab {
          display: inline-flex; align-items: center; gap: 7px;
          padding: 8px 16px; border-radius: 99px; font-size: 13px; font-weight: 600;
          border: 1.5px solid var(--border); background: var(--surface);
          color: var(--text-muted); cursor: pointer; transition: all .18s;
          white-space: nowrap; flex-shrink: 0;
        }
        .pk-tab:hover { border-color: var(--brand); color: var(--brand); background: var(--brand-light); }
        .pk-tab.active { background: var(--brand); color: #fff; border-color: var(--brand); box-shadow: 0 4px 14px rgba(35,56,151,.25); }
        .pk-tab .tab-count { display: inline-flex; align-items: center; justify-content: center; min-width: 20px; height: 20px; border-radius: 99px; font-size: 11px; padding: 0 6px; font-weight: 700; background: rgba(255,255,255,.25); color: inherit; }
        .pk-tab:not(.active) .tab-count { background: #e5e7eb; color: var(--text-muted); }

        .pk-filter-card { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); box-shadow: var(--shadow); overflow: hidden; margin-bottom: 16px; }
        .pk-filter-toggle { display: flex; align-items: center; justify-content: space-between; padding: 12px 18px; cursor: pointer; user-select: none; font-size: 13px; font-weight: 600; color: var(--text); }
        .pk-filter-toggle:hover { background: var(--surface-2); }
        .pk-filter-badge { display: inline-flex; align-items: center; justify-content: center; min-width: 20px; height: 20px; border-radius: 99px; font-size: 11px; padding: 0 6px; font-weight: 700; background: var(--brand); color: #fff; margin-left: 6px; }
        .pk-filter-body { padding: 16px 18px; border-top: 1px solid var(--border); }
        .pk-filter-body .form-control,
        .pk-filter-body .form-select {
          border-radius: 8px; border-color: var(--border);
        }
        /* iOS anti-zoom: font-size 16px hanya di mobile � sudah di-handle global DashboardLayout */
        .pk-filter-body .form-control:focus,
        .pk-filter-body .form-select:focus { border-color: var(--brand); box-shadow: 0 0 0 3px rgba(35,56,151,.12); }
        .pk-filter-label { font-size: 11px; font-weight: 700; color: var(--text-muted); letter-spacing: .05em; display: block; margin-bottom: 6px; }

        .pk-table-card { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); box-shadow: var(--shadow); overflow: hidden; }
        .pk-table-head {
          display: flex; align-items: center; justify-content: space-between;
          padding: 14px 16px; border-bottom: 1px solid var(--border);
          flex-wrap: wrap; gap: 10px;
        }
        .pk-table-title { display: flex; align-items: center; gap: 10px; font-size: 13px; font-weight: 700; color: var(--text); text-transform: uppercase; letter-spacing: .06em; }
        .pk-table-title-icon { width: 36px; height: 36px; border-radius: 10px; background: var(--brand-light); display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
        .pk-btn-add { display: inline-flex; align-items: center; gap: 7px; padding: 8px 16px; border-radius: 9px; font-size: 13px; font-weight: 600; background: var(--brand); color: #fff; border: none; text-decoration: none; transition: background .15s; box-shadow: 0 2px 10px rgba(35,56,151,.2); white-space: nowrap; }
        .pk-btn-add:hover { background: var(--brand-dark); color: #fff; }

        /* -- TABLE: scroll horizontal smooth di HP -- */
        .pk-table-scroll { overflow-x: auto; -webkit-overflow-scrolling: touch; }
        .pk-table { width: 100%; border-collapse: collapse; font-size: 13px; }
        .pk-table thead tr { background: #f8faff !important; border-bottom: 2px solid #eaeffb !important; }
        .pk-table th { padding: 11px 18px !important; color: #94a3b8 !important; font-weight: 700 !important; font-size: 0.69rem !important; text-transform: uppercase !important; letter-spacing: 0.08em !important; white-space: nowrap !important; border: none !important; background: transparent !important; }
        .pk-table th:first-child { padding-left: 16px; }
        .pk-table th:last-child  { padding-right: 16px; }
        .pk-table td { padding: 12px 18px !important; color: #374151 !important; border-bottom: 1px solid #f1f4fb !important; border-top: none !important; vertical-align: middle !important; }
        .pk-table td:first-child { padding-left: 16px; }
        .pk-table td:last-child  { padding-right: 16px; }
        .pk-table tbody tr:last-child td { border-bottom: none; }
        .pk-table tbody tr:hover { background: #f5f7ff !important; }

        .pk-skel { height: 14px; border-radius: 6px; background: linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%); background-size: 200%; animation: skel 1.2s infinite; }
        @keyframes skel { 0%{background-position:200%} 100%{background-position:-200%} }

        .badge-ker-tinggi { background:#fef2f2; color:#dc2626; border:1px solid #fecaca; border-radius:99px; }
        .badge-ker-sedang { background:#fffbeb; color:#d97706; border:1px solid #fde68a; border-radius:99px; }
        .badge-ker-rendah { background:#f0fdf4; color:#16a34a; border:1px solid #bbf7d0; border-radius:99px; }
        .badge-status-diterima { background:#f0fdf4; color:#16a34a; border:1px solid #bbf7d0; border-radius:99px; }
        .badge-status-ditolak { background:#fef2f2; color:#dc2626; border:1px solid #fecaca; border-radius:99px; }
        .badge-status-pending { background:#fffbeb; color:#d97706; border:1px solid #fde68a; border-radius:99px; }
        .badge-apv-disetujui   { background:#dbeafe; color:#1e40af; border:1px solid #93c5fd; }
        .badge-apv-ditolak     { background:#fee2e2; color:#b91c1c; border:1px solid #fca5a5; }
        .badge-apv-menunggu    { background:#f3f4f6; color:#6b7280; border:1px solid #d1d5db; }
        .pk-badge { display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px; border-radius: 99px; font-size: 11px; font-weight: 600; white-space: nowrap; }

        .pk-action-btn { display: inline-flex; align-items: center; gap: 5px; padding: 6px 12px; border-radius: 8px; border: 1.5px solid #e2e8f0; background: #fff; color: #475569; font-size: 12px; font-weight: 600; cursor: pointer; font-family: inherit; transition: all .15s; white-space: nowrap; }
        .pk-action-btn:hover { background: #eff6ff; border-color: #93c5fd; color: #1e3a8a; }
        .pk-action-btn.print:hover { background: #f8fafc; border-color: #94a3b8; color: #1e293b; }
        .pk-dt-action { width:34px; height:34px; border-radius:10px; border:1.5px solid #e5e7eb; background:#f9fafb; display:inline-flex; align-items:center; justify-content:center; cursor:pointer; color:#6b7280; transition:all 0.15s; padding:0; }
        .pk-dt-action:hover { background:#eef2ff; border-color:#818cf8; color:#4338ca; transform:scale(1.08); }
        .pk-dt-action.print:hover { background:#f0f9ff; border-color:#7dd3fc; color:#0369a1; transform:scale(1.08); }
        .pk-dt-action { width:34px; height:34px; border-radius:10px; border:1.5px solid #e5e7eb; background:#f9fafb; display:inline-flex; align-items:center; justify-content:center; cursor:pointer; color:#6b7280; transition:all 0.15s; padding:0; }
        .pk-dt-action:hover { background:#eef2ff; border-color:#818cf8; color:#4338ca; transform:scale(1.08); }
        .pk-dt-action.print:hover { background:#f0f9ff; border-color:#7dd3fc; color:#0369a1; transform:scale(1.08); }

        .pk-pagination {
          display: flex; align-items: center; justify-content: space-between;
          padding: 12px 16px; border-top: 1px solid var(--border);
          flex-wrap: wrap; gap: 8px;
        }
        .pk-pag-btn {
          display: inline-flex; align-items: center; gap: 5px;
          padding: 7px 14px; border-radius: 8px; font-size: 13px; font-weight: 600;
          border: 1.5px solid var(--border); background: var(--surface);
          color: var(--text); cursor: pointer; transition: all .15s;
        }
        .pk-pag-btn:hover:not(:disabled) { border-color: var(--brand); color: var(--brand); background: var(--brand-light); }
        .pk-pag-btn:disabled { opacity: .4; cursor: not-allowed; }

        .pk-empty { padding: 48px 20px; display: flex; flex-direction: column; align-items: center; gap: 12px; }
        .pk-empty-icon { width: 64px; height: 64px; border-radius: 16px; background: var(--surface-2); display: flex; align-items: center; justify-content: center; }

        .pk-filter-actions {
          display: flex; gap: 8px; justify-content: flex-end;
          padding-top: 12px; border-top: 1px solid var(--border);
          flex-wrap: wrap;
        }

        /* Mobile-only: touch targets lebih besar & tombol stretch */
        @media(max-width: 576px) {
          .pk-tab { padding: 10px 14px; }
          .pk-filter-actions { justify-content: stretch; }
          .pk-filter-actions .btn { flex: 1; justify-content: center; }
          
          .pk-pag-btn { padding: 10px 14px; }
          .pk-btn-add { padding: 10px 16px; }
        }
      `}</style>

      <div style={{ maxWidth: 1200 }}>

            <div className="pk-tabs mb-4">
              <button className={`pk-tab ${activeTab === "all" ? "active" : ""}`} onClick={() => setActiveTab("all")}>
                <FileText size={14} />
                Semua Laporan
                <span className="tab-count">{total}</span>
              </button>
            </div>

            <div className="pk-filter-card">
              <div className="pk-filter-toggle" onClick={() => setShowFilter(!showFilter)}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <Filter size={14} color="var(--brand)" />
                  <span>Filter &amp; Pencarian</span>
                  {activeFilterCount > 0 && <span className="pk-filter-badge">{activeFilterCount}</span>}
                </div>
                <ChevronRight size={16} style={{ transform: showFilter ? "rotate(90deg)" : "none", transition: "transform .2s", color: "var(--text-muted)" }} />
              </div>
              {showFilter && (
                <div className="pk-filter-body">
                  <div className="row g-3 mb-3">
                <div className="col-12 col-md-6">
                  <label className="pk-filter-label">OBJEK KONFLIK</label>
                  <input
                    type="text" className="form-control"
                    placeholder="Cari objek konflik..."
                    value={filters.title}
                    onChange={(e) => setFilters((p) => ({ ...p, title: e.target.value }))}
                    onKeyDown={(e) => e.key === "Enter" && fetchData(1)}
                  />
                </div>
                <div className="col-12 col-md-6">
                  <label className="pk-filter-label">STATUS VALIDASI</label>
                  <select className="form-select" value={filters.status} onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value }))}>
                    <option value="">Semua Status</option>
                    <option value="belum_divalidasi">Belum Divalidasi</option>
                    <option value="diterima">Diterima</option>
                         <option value="ditolak">Ditolak</option>
                        <option value="ditutup_otomatis">Ditutup Otomatis</option>
                  </select>
                </div>
              </div>
              <div className="row g-3 mb-3">
                <div className="col-12 col-md-6">
                  <label className="pk-filter-label">KERAWANAN</label>
                  <select className="form-select" value={filters.kerawanan} onChange={(e) => setFilters((p) => ({ ...p, kerawanan: e.target.value }))}>
                    <option value="">Semua Kerawanan</option>
                    <option value="tinggi">Tinggi</option>
                    <option value="sedang">Sedang</option>
                    <option value="rendah">Rendah</option>
                  </select>
                </div>
                <div className="col-12 col-md-6">
                  <label className="pk-filter-label">JENIS POTENSI</label>
                  <select className="form-select" value={filters.jenis_potensi_id} onChange={(e) => setFilters((p) => ({ ...p, jenis_potensi_id: e.target.value }))}>
                    <option value="">Semua Jenis Potensi</option>
                    {jenisList.map((j) => (
                          <option key={j.jenis_potensi_id || j.category_id || j.nama_potensi} value={j.category_id}>
                            {j.nama_kategori}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="row g-3 mb-3">
                <div className="col-12 col-md-6">
                  <label className="pk-filter-label">TANGGAL DARI</label>
                  <input type="date" className="form-control" value={filters.from} onChange={(e) => setFilters((p) => ({ ...p, from: e.target.value }))} />
                </div>
                <div className="col-12 col-md-6">
                  <label className="pk-filter-label">TANGGAL SAMPAI</label>
                  <input type="date" className="form-control" value={filters.to} onChange={(e) => setFilters((p) => ({ ...p, to: e.target.value }))} />
                </div>
              </div>
              <div className="pk-filter-actions">
                <button
                  className="btn btn-sm btn-outline-secondary fw-semibold d-inline-flex align-items-center gap-2"
                  onClick={() => {
                    const ps = new URLSearchParams();
                    if (filters.title)           ps.set("title",           filters.title);
                    if (filters.status)          ps.set("status",          filters.status);
                    if (filters.kerawanan)       ps.set("kerawanan",       filters.kerawanan);
                    if (filters.jenis_potensi_id) ps.set("jenis_potensi_id", filters.jenis_potensi_id);
                    if (filters.from)            ps.set("from",            filters.from);
                    if (filters.to)              ps.set("to",              filters.to);
                    router.push(`/potensi-konflik/print?${ps.toString()}`);
                  }}
                >
                  <Printer size={14} /> Cetak
                </button>
                <button
                  className="btn btn-sm fw-semibold d-inline-flex align-items-center gap-2"
                  style={{ background: "#f3f4f6", color: "var(--text)", border: "1px solid var(--border)" }}
                  onClick={() => { const e = { title: "", status: "", kerawanan: "", jenis_potensi_id: "", from: "", to: "" }; setFilters(e); fetchData(1, e); }}
                >
                  Reset
                </button>
                <button
                  className="btn btn-sm fw-semibold d-inline-flex align-items-center gap-2"
                  style={{ background: "var(--brand)", color: "#fff", border: "none", minWidth: 80 }}
                  onClick={() => fetchData(1)}
                >
                  <Search size={14} /> Cari
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Table */}
        <div className="pk-table-card">
          <div className="pk-table-head">
            <div className="pk-table-title">
              <div className="pk-table-title-icon">
                <ShieldAlert size={18} color="var(--brand)" />
              </div>
              Daftar Laporan Potensi Konflik
            </div>
            {!isKepala && (
              <Link href="potensi-konflik/tambah-potensi-konflik" className="pk-btn-add">
                <Plus size={15} strokeWidth={2.5} />
                Tambah Laporan
              </Link>
            )}
          </div>

          <div className="pk-table-scroll">
            <table className="pk-table">
              <thead>
                <tr>
                  <th>No</th>
                  <th>Tanggal</th>
                  <th>Objek Konflik</th>
                  <th>Lokasi</th>
                  <th>Jenis Potensi</th>
                  <th>Kerawanan</th>
                  <th>Status</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={i}>
                      {Array.from({ length: 8 }).map((__, j) => (
                        <td key={j}><div className="pk-skel" style={{ width: j === 2 ? "80%" : j === 3 ? "90%" : "60%" }} /></td>
                      ))}
                    </tr>
                  ))
                ) : dataset.length === 0 ? (
                  <tr>
                    <td colSpan={8}>
                      <div className="pk-empty">
                        <div className="pk-empty-icon"><FileText size={28} color="#d1d5db" /></div>
                        <div style={{ fontSize: 14, fontWeight: 600, color: "var(--text-muted)" }}>
                          {error || (activeTab === "pending" ? "Tidak ada laporan menunggu persetujuan" : "Belum ada data laporan")}
                        </div>
                        {!isKepala && activeTab !== "pending" && (
                          <Link href="potensi-konflik/tambah-potensi-konflik" className="pk-btn-add" style={{ marginTop: 4 }}>
                            <Plus size={14} /> Buat Laporan Pertama
                          </Link>
                        )}
                      </div>
                    </td>
                  </tr>
                ) : (
                  dataset.map((r, idx) => {
                    const ker = (r.kerawanan || "").toLowerCase();
                    const ker_cfg = kerawananConfig[ker] || { cls: "badge-apv-menunggu", label: r.kerawanan || "-" };
                    const sv = r.status_validasi || "belum_divalidasi";
                    const sv_cfg = statusConfig[sv] || statusConfig.belum_divalidasi;
                    const SvIcon = sv_cfg.icon;
                    const apv = r.approval_status;
                    const apv_cfg = apv ? (approvalConfig[apv] || approvalConfig.menunggu) : null;
                    return (
                      <tr key={r.laporan_id}>
                        <td style={{ color: "var(--text-muted)", fontSize: 12 }}>{(page - 1) * 20 + idx + 1}</td>
                        <td style={{ whiteSpace: "nowrap", color: "var(--text-muted)", fontSize: 12 }}>
                          {r.tanggal ? new Date(r.tanggal).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" }) : "-"}
                        </td>
                        <td>
                          <div style={{ fontWeight: 600, color: "var(--text)", fontSize: 13 }}>{r.judul_laporan || "-"}</div>
                          <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 2 }}>{r.nama_kabkota || "-"}</div>
                        </td>
                        <td style={{ fontSize: 12, color: "var(--text-muted)", maxWidth: 180 }}>{formatLokasi(r)}</td>
                        <td>
                          <span className="pk-badge" style={{ background: "#eff6ff", color: "#1d4ed8", border: "1px solid #bfdbfe", fontSize: 11 }}>
                            {r.nama_potensi || "-"}
                          </span>
                        </td>
                        <td><span className={`pk-badge ${ker_cfg.cls}`}>{ker_cfg.label}</span></td>
                        <td>
                          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                            <span className={`pk-badge ${sv_cfg.cls}`}>
                              <SvIcon size={10} />{sv_cfg.label}
                            </span>
                            {apv_cfg && <span className={`pk-badge ${apv_cfg.cls}`}>{apv_cfg.label}</span>}
                          </div>
                        </td>
                        <td>
                          <div style={{ display: "flex", flexDirection: "column", gap: 5, alignItems: "flex-start" }}>
                                <Link href={`/potensi-konflik/${r.laporan_id}`} className="pk-dt-action" title="Lihat Detail"><Search size={14}/></Link>
                                <button type="button" className="pk-dt-action print" title="Cetak" onClick={() => router.push(`/potensi-konflik/${r.laporan_id}/print`)}><Printer size={14}/></button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {!isLoading && dataset.length > 0 && (
            <div className="pk-pagination">
              <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                Halaman <strong>{page}</strong> dari <strong>{totalPages}</strong> &nbsp;•&nbsp; {total} laporan
              </span>
              <div style={{ display: "flex", gap: 8 }}>
                <button className="pk-pag-btn" disabled={activeTab === "diterima" ? pageDiterima <= 1 : page <= 1} onClick={() => activeTab === "diterima" ? fetchDiterima(pageDiterima - 1) : fetchData(page - 1)}>
                  <ChevronLeft size={14} /> Sebelumnya
                </button>
                <button className="pk-pag-btn" disabled={activeTab === "diterima" ? pageDiterima >= totalPagesDiterima : page >= totalPages} onClick={() => activeTab === "diterima" ? fetchDiterima(pageDiterima + 1) : fetchData(page + 1)}>
                  Selanjutnya <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
