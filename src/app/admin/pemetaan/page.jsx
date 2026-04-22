"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import api from "@/lib/axios";
import "leaflet/dist/leaflet.css";
import DashboardLayout from "@/app/(dashboard)/components/DashboardLayout";
import {
  Home, Map as MapIcon, FileText, Users2, UserRound,
  KeyRound, LogOut, RefreshCw, Maximize2, Minimize2,
  Layers, SlidersHorizontal, X, MapPin, ExternalLink,
} from "lucide-react";

const MapContainer = dynamic(() => import("react-leaflet").then(m => m.MapContainer), { ssr: false });
const TileLayer    = dynamic(() => import("react-leaflet").then(m => m.TileLayer),    { ssr: false });
const CircleMarker = dynamic(() => import("react-leaflet").then(m => m.CircleMarker), { ssr: false });
const Popup        = dynamic(() => import("react-leaflet").then(m => m.Popup),        { ssr: false });
const LayersControl= dynamic(() => import("react-leaflet").then(m => m.LayersControl),{ ssr: false });
const LayerGroup   = dynamic(() => import("react-leaflet").then(m => m.LayerGroup),   { ssr: false });
const LCOverlay       = dynamic(() => import("react-leaflet").then(m => m.LayersControl.Overlay), { ssr: false });
const MapInitializer  = dynamic(() => import("./MapInitializer"), { ssr: false });

const useLeafletIconFix = () => {
  useEffect(() => {
    (async () => {
      const L = (await import("leaflet")).default;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
        iconUrl:       "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
        shadowUrl:     "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
      });
      if (typeof window !== "undefined") window.L = L;
    })();
  }, []);
};

const initialCenter = [-0.9471, 100.4172];
const SUMBAR_BOUNDS = [[-2.2, 98.5], [0.9, 102.0]];

const urgencyColor = (kerawanan) => {
  const k = (kerawanan || "").toLowerCase();
  if (k === "tinggi") return "#ef4444";
  if (k === "sedang") return "#f59e0b";
  if (k === "rendah") return "#22c55e";
  return "#94a3b8";
};

const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap');

  .pm { font-family: 'Plus Jakarta Sans', sans-serif; --map-h: 64vh; }
  .pm-mono { font-family: 'JetBrains Mono', monospace; font-size: 11px; }

  .pm-kpi-grid { display:grid; grid-template-columns:repeat(4,1fr); gap:12px; margin-bottom:16px; }
  @media(max-width:900px){ .pm-kpi-grid { grid-template-columns:repeat(2,1fr); } }

  .pm-kpi { background:#fff; border-radius:12px; border:1.5px solid #e2e8f0;
    padding:14px 16px; position:relative; overflow:hidden;
    transition:box-shadow .18s, transform .18s; cursor:default; }
  .pm-kpi:hover { box-shadow:0 6px 24px rgba(0,0,0,0.07); transform:translateY(-2px); }
  .pm-kpi-bar { position:absolute; bottom:0; left:0; right:0; height:3px; }
  .pm-kpi-lbl { font-size:11px; font-weight:600; text-transform:uppercase; letter-spacing:.07em; color:#94a3b8; margin-bottom:5px; }
  .pm-kpi-val { font-size:32px; font-weight:800; line-height:1; margin-bottom:3px; }
  .pm-kpi-sub { font-size:11px; color:#94a3b8; }

  .pm-card { background:#fff; border-radius:14px; border:1.5px solid #e2e8f0;
    box-shadow:0 2px 10px rgba(0,0,0,0.05); overflow:hidden; }
  .pm-card-hd { padding:11px 16px; border-bottom:1px solid #f1f5f9;
    display:flex; align-items:center; justify-content:space-between; gap:8px; }
  .pm-card-title { font-size:13px; font-weight:700; color:#1e293b; display:flex; align-items:center; gap:8px; }

  .pm-live { width:7px; height:7px; border-radius:50%; background:#22c55e; display:inline-block;
    animation:pm-pulse 2.2s infinite; }
  @keyframes pm-pulse { 0%,100%{opacity:1;box-shadow:0 0 0 0 rgba(34,197,94,.4)} 60%{opacity:.8;box-shadow:0 0 0 5px rgba(34,197,94,0)} }

  .pm-btn { display:inline-flex; align-items:center; gap:5px; padding:6px 12px; border-radius:8px;
    font-size:12px; font-weight:600; border:1.5px solid #e2e8f0; cursor:pointer; white-space:nowrap;
    font-family:'Plus Jakarta Sans',sans-serif; transition:all .15s; background:#fff; color:#64748b; }
  .pm-btn:hover { border-color:#94a3b8; color:#334155; background:#f8fafc; }
  .pm-btn-blue { background:#eff6ff; border-color:#bfdbfe; color:#3b82f6; }
  .pm-btn-blue:hover { background:#dbeafe; border-color:#93c5fd; }
  .pm-btn-red  { background:#fef2f2; border-color:#fecaca; color:#ef4444; }
  .pm-btn-red:hover  { background:#fee2e2; }
  .pm-btn-full { width:100%; justify-content:center; }
  .pm-btn-detail {
    display:inline-flex; align-items:center; justify-content:center; gap:6px;
    width:100%; padding:8px 12px; border-radius:8px; font-size:12px; font-weight:700;
    border:none; cursor:pointer; font-family:'Plus Jakarta Sans',sans-serif;
    background:linear-gradient(135deg,#1e3a8a,#1d4ed8); color:#fff;
    transition:opacity .15s, transform .15s;
  }
  .pm-btn-detail:hover { opacity:.9; transform:translateY(-1px); }

  .pm-select { width:100%; background:#f8fafc; border:1.5px solid #e2e8f0; border-radius:8px;
    color:#334155; font-size:13px; padding:8px 11px; appearance:none; cursor:pointer;
    font-family:'Plus Jakarta Sans',sans-serif; outline:none; transition:border-color .15s; }
  .pm-select:focus { border-color:#3b82f6; background:#fff; }
  .pm-input { width:100%; background:#f8fafc; border:1.5px solid #e2e8f0; border-radius:8px;
    color:#334155; font-size:13px; padding:8px 11px; outline:none;
    font-family:'Plus Jakarta Sans',sans-serif; transition:border-color .15s; }
  .pm-input:focus { border-color:#3b82f6; background:#fff; }

  .pm-lbl { font-size:11px; font-weight:600; text-transform:uppercase; letter-spacing:.07em; color:#94a3b8; margin-bottom:5px; }

  .pm-tog-row { display:flex; align-items:center; justify-content:space-between; padding:5px 0; font-size:13px; color:#475569; }
  .pm-sw { position:relative; display:inline-block; width:36px; height:20px; flex-shrink:0; }
  .pm-sw input { opacity:0; width:0; height:0; }
  .pm-sw .s { position:absolute; inset:0; background:#e2e8f0; border-radius:999px; transition:.2s; cursor:pointer; }
  .pm-sw .s:before { content:''; position:absolute; height:14px; width:14px; left:3px; bottom:3px;
    background:#fff; border-radius:50%; transition:.2s; box-shadow:0 1px 3px rgba(0,0,0,.2); }
  .pm-sw input:checked + .s { background:#3b82f6; }
  .pm-sw input:checked + .s:before { transform:translateX(16px); }

  .pm-map-btn { position:absolute; z-index:800; width:30px; height:30px; border-radius:7px;
    background:rgba(255,255,255,.96); border:1px solid #e2e8f0; display:flex; align-items:center;
    justify-content:center; cursor:pointer; box-shadow:0 2px 6px rgba(0,0,0,.1);
    transition:all .15s; color:#64748b; }
  .pm-map-btn:hover { border-color:#3b82f6; color:#3b82f6; box-shadow:0 2px 10px rgba(59,130,246,.2); }

  .pm-badge-overlay { position:absolute; top:10px; left:50%; transform:translateX(-50%); z-index:800;
    background:rgba(255,255,255,.95); backdrop-filter:blur(6px); border:1px solid #e2e8f0;
    border-radius:20px; padding:4px 14px; box-shadow:0 2px 8px rgba(0,0,0,.1);
    font-size:11px; color:#64748b; white-space:nowrap; font-family:'JetBrains Mono',monospace; }

  .pm-legend { position:absolute; right:10px; bottom:28px; z-index:800;
    background:rgba(255,255,255,.97); border:1.5px solid #e2e8f0; border-radius:10px;
    padding:10px 13px; min-width:150px; box-shadow:0 4px 16px rgba(0,0,0,.1); }
  .pm-legend-ttl { font-size:10px; font-weight:700; text-transform:uppercase; letter-spacing:.1em; color:#94a3b8; margin-bottom:8px; }
  .pm-legend-row { display:flex; align-items:center; gap:7px; margin-bottom:5px; font-size:11px; color:#475569; }
  .pm-legend-dot { width:10px; height:10px; border-radius:50%; flex-shrink:0; }

  .pm-status-bar { padding:7px 16px; background:#f8fafc; border-top:1px solid #f1f5f9;
    font-size:11px; color:#94a3b8; display:flex; align-items:center; gap:8px;
    font-family:'JetBrains Mono',monospace; }

  .pm-chip { display:inline-flex; align-items:center; gap:4px; padding:2px 8px;
    background:#eff6ff; border:1px solid #bfdbfe; border-radius:20px;
    font-size:10px; color:#3b82f6; font-weight:700; font-family:'Plus Jakarta Sans',sans-serif; }

  .pm-typ.PK { background:#fef2f2; color:#ef4444; }
  .pm-typ.SD { background:#eff6ff; color:#3b82f6; }
  .pm-typ { font-size:10px; font-weight:700; padding:3px 9px; border-radius:20px; text-transform:uppercase; letter-spacing:.07em; display:inline-block; }
  .pm-lvl { font-size:10px; font-weight:700; padding:2px 8px; border-radius:20px; display:inline-block; }
  .pm-lvl.tinggi { background:#fef2f2; color:#ef4444; }
  .pm-lvl.sedang { background:#fffbeb; color:#d97706; }
  .pm-lvl.rendah { background:#f0fdf4; color:#16a34a; }

  .pm-det-row { display:flex; gap:8px; padding:7px 14px; border-bottom:1px solid #f8fafc; font-size:12px; }
  .pm-det-key { color:#94a3b8; min-width:78px; flex-shrink:0; font-weight:500; }
  .pm-det-val { color:#334155; font-weight:600; }

  .pm-filter-scr { overflow-y:auto; max-height:calc(var(--map-h) + 48px); }
  .pm-filter-scr::-webkit-scrollbar { width:3px; }
  .pm-filter-scr::-webkit-scrollbar-thumb { background:#e2e8f0; border-radius:4px; }

  .leaflet-popup-content-wrapper { border-radius:12px!important; box-shadow:0 8px 30px rgba(0,0,0,.12)!important; border:1.5px solid #e2e8f0!important; }
  .leaflet-popup-tip-container { display:none; }
  .leaflet-popup-content { margin:12px 15px!important; font-family:'Plus Jakarta Sans',sans-serif!important; }
`;

export default function PemetaanPage() {
  useLeafletIconFix();
  const router = useRouter();

  const [userName,   setUserName]   = useState("ADMIN");
  const [userRegion, setUserRegion] = useState("Sumatera Barat");

  useEffect(() => {
    let c = false;
    api.get("/api/auth/me", { validateStatus: () => true }).then((me) => {
      if (c) return;
      if (me.status === 401) { router.push("/login"); return; }
      const u = me.data?.data || {};
      const role = (u?.role_type || u?.role || "").toLowerCase();
      if (role && role !== "admin") { router.push(role === "fkdm" ? "/dashboard-fkdm" : "/dashboard"); return; }
      setUserName(u.nama || u.name || "ADMIN");
      setUserRegion(u.region || "Sumatera Barat");
    });
    return () => { c = true; };
  }, [router]);

  const [items,      setItems]      = useState([]);
  const [loading,    setLoading]    = useState(false);
  const [error,      setError]      = useState("");
  const [selected,   setSelected]   = useState(null);
  const [mapReady,   setMapReady]   = useState(false);
  const [fullMap,    setFullMap]    = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [filterOpen, setFilterOpen] = useState(true);
  const mapRef = useRef(null); const mapRefFull = useRef(null);

  const [jenisFilter,        setJenisFilter]        = useState("SEMUA");
  const [levelFilter,        setLevelFilter]        = useState("SEMUA");
  const [kabupatenFilter,    setKabupatenFilter]    = useState("");
  const [jenisPotensiFilter, setJenisPotensiFilter] = useState("");
  const [klasifikasiFilter,  setKlasifikasiFilter]  = useState("");
  const [timePreset,         setTimePreset]         = useState("all");
  const [rangeFrom,          setRangeFrom]          = useState("");
  const [rangeTo,            setRangeTo]            = useState("");
  const [useJitter,          setUseJitter]          = useState(true);

  const [kabupatenOptions, setKabupatenOptions] = useState([]);
  const [pkCategories,     setPkCategories]     = useState([]);
  const [sdCategories,     setSdCategories]     = useState([]);

  const navItems = useMemo(() => ([
    { label:"Dashboard",          icon:Home,      href:"/dashboard-admin" },
    { label:"Persebaran Data",    icon:MapIcon,   active:true, href:"/admin/pemetaan" },
    { label:"Laporan",            icon:FileText,  href:"/admin/laporan" },
    { label:"Kelola Data Master", icon:FileText,  href:"/admin/master" },
    { label:"Kelola Pengguna",    icon:Users2,    href:"/admin/kelola-pengguna" },
    { label:"Akun",               icon:UserRound, href:"/akun" },
    { label:"Ganti Password",     icon:KeyRound,  href:"/ganti-password" },
    { label:"Keluar",             icon:LogOut,    href:"/logout-admin" },
  ]), []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const fn = (e) => { if (e.key === "Escape") setFullMap(false); };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, []);

  useEffect(() => {
    try { setTimeout(() => mapRef.current?.invalidateSize(true), 250); } catch {}
  }, [fullMap, filterOpen]);

  // ── Load data laporan ─────────────────────────────────────────────────────
  useEffect(() => {
    let c = false;
    (async () => {
      try {
        setLoading(true); setError("");
        const resp = await api.get("/api/admin/laporan", { params: { limit: 1000, page: 1 }, validateStatus: () => true });
        if (resp.status < 200 || resp.status >= 300) throw new Error(resp.data?.message || "Gagal memuat data");
        const raw = Array.isArray(resp.data?.data) ? resp.data.data :
                    Array.isArray(resp.data?.laporan) ? resp.data.laporan : [];
        const toNum = (v) => { const n = parseFloat(String(v ?? "").replace(",",".")); return Number.isFinite(n) ? n : NaN; };
        const BBOX = { minLat:-2.2, maxLat:0.9, minLng:98.5, maxLng:102.0 };
        const inBox = (la,ln) => la>=BBOX.minLat && la<=BBOX.maxLat && ln>=BBOX.minLng && ln<=BBOX.maxLng;
        const list = raw.map((r) => {
          let lat = toNum(r.latitude);
          let lng = toNum(r.longitude);
          if (!Number.isFinite(lat) || !Number.isFinite(lng) || (lat===0&&lng===0)) return null;
          if (!inBox(lat,lng) && inBox(lng,lat)) { const t=lat; lat=lng; lng=t; }
          return {
            id:              r.laporan_id,
            type:            r.jenis_laporan === "potensi_konflik" ? "PK" : "SD",
            tanggal:         r.tanggal || r.created_at,
            judul:           r.judul_laporan || "-",
            jenis:           r.nama_potensi || r.nama_klasifikasi || null,
            kerawanan:       (r.kerawanan || "").toLowerCase(),
            status_validasi: r.status_validasi || null,
            kabupaten:       r.nama_kabkota || null,
            kecamatan:       r.nama_kecamatan || null,
            nagari:          r.nama_nagari || null,
            alamat:          r.alamat_lengkap || null,
            lat, lng,
          };
        }).filter(Boolean);
        if (!c) setItems(list);
      } catch (e) {
        if (!c) setError(e?.message || "Gagal memuat data");
      } finally {
        if (!c) setLoading(false);
      }
    })();
    return () => { c = true; };
  }, [refreshKey]);

  // ── Load master data: ganti /api/admin/master dengan endpoint yang tersedia ──
  useEffect(() => {
    // Kabupaten/kota Sumatera Barat (kode_prov = 13)
    api.get("/api/wilayah/kabupaten", { params: { kode_prov: "13" }, validateStatus: () => true })
      .then((r) => {
        if (r.status >= 200 && r.status < 300)
          setKabupatenOptions(Array.isArray(r.data?.data) ? r.data.data : []);
      }).catch(() => {});

    // Jenis potensi untuk filter PK
    api.get("/api/master/jenis-potensi", { validateStatus: () => true })
      .then((r) => {
        if (r.status >= 200 && r.status < 300)
          setPkCategories(Array.isArray(r.data?.data) ? r.data.data : []);
      }).catch(() => {});

    // Klasifikasi untuk filter SD
    api.get("/api/admin/categories", { validateStatus: () => true })
      .then((r) => {
        if (r.status >= 200 && r.status < 300) {
          const all = Array.isArray(r.data?.data) ? r.data.data : [];
          setSdCategories(all);
        }
      }).catch(() => {});
  }, []);

  const filteredItems = useMemo(() => {
    const now = Date.now();
    let fromT = null, toT = null;
    if (timePreset==="today") { const d=new Date(); fromT=new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime(); toT=fromT+86399999; }
    else if (timePreset==="7d")  { fromT=now-7*86400000;  toT=now; }
    else if (timePreset==="30d") { fromT=now-30*86400000; toT=now; }
    else if (timePreset==="custom") { fromT=rangeFrom?new Date(rangeFrom).getTime():null; toT=rangeTo?new Date(rangeTo).setHours(23,59,59,999):null; }
    const n = (v) => String(v||"").toLowerCase().replace(/[^a-z0-9]+/g,"");
    return items.filter((x) => {
      if (x.status_validasi !== "diterima" && x.status_validasi !== "ditutup_otomatis") return false;
      if (jenisFilter!=="SEMUA" && x.type!==jenisFilter) return false;
      if (x.type==="PK" && jenisPotensiFilter && n(x.jenis)!==n(jenisPotensiFilter)) return false;
      if (x.type==="SD" && klasifikasiFilter  && n(x.jenis)!==n(klasifikasiFilter))  return false;
      if (kabupatenFilter && n(x.kabupaten)!==n(kabupatenFilter)) return false;
      if (levelFilter!=="SEMUA" && x.kerawanan!==levelFilter.toLowerCase()) return false;
      if (fromT||toT) { const ts=x.tanggal?new Date(x.tanggal).getTime():null; if(ts){ if(fromT&&ts<fromT)return false; if(toT&&ts>toT)return false; } }
      return true;
    });
  }, [items, jenisFilter, levelFilter, kabupatenFilter, jenisPotensiFilter, klasifikasiFilter, timePreset, rangeFrom, rangeTo]);

  const hasFilter = jenisFilter!=="SEMUA"||levelFilter!=="SEMUA"||!!kabupatenFilter||!!jenisPotensiFilter||!!klasifikasiFilter||timePreset!=="all";
  const resetFilters = () => { setJenisFilter("SEMUA");setLevelFilter("SEMUA");setKabupatenFilter("");setJenisPotensiFilter("");setKlasifikasiFilter("");setTimePreset("all");setRangeFrom("");setRangeTo(""); };

  const renderItems = useMemo(() => {
    if (!useJitter) return filteredItems;
    const arr = filteredItems.map(x=>({...x}));
    const grp = new Map();
    arr.forEach((x,i)=>{ const k=x.lat.toFixed(5)+","+x.lng.toFixed(5); if(!grp.has(k))grp.set(k,[]); grp.get(k).push(i); });
    for(const[,idxs] of grp){ if(idxs.length<=1)continue; const r=0.003; idxs.forEach((idx,j)=>{ const a=(2*Math.PI*j)/idxs.length; arr[idx]={...arr[idx],lat:arr[idx].lat+r*Math.sin(a),lng:arr[idx].lng+r*Math.cos(a)}; }); }
    return arr;
  }, [filteredItems, useJitter]);

  const kpis = useMemo(() => {
    const f=filteredItems, t=f.length;
    return { total:t, pk:f.filter(x=>x.type==="PK").length, sd:f.filter(x=>x.type==="SD").length,
      tinggi:f.filter(x=>x.kerawanan==="tinggi").length, sedang:f.filter(x=>x.kerawanan==="sedang").length, rendah:f.filter(x=>x.kerawanan==="rendah").length,
      tinggiPK:f.filter(x=>x.kerawanan==="tinggi"&&x.type==="PK").length, tinggiSD:f.filter(x=>x.kerawanan==="tinggi"&&x.type==="SD").length };
  }, [filteredItems]);

  const zoomAll = () => {
    try {
      const map = mapRef.current;
      if (!map||!window.L) return;
      map.invalidateSize(true);
      const pts = renderItems.map(x=>[x.lat,x.lng]);
      if (!pts.length) { map.fitBounds(window.L.latLngBounds(SUMBAR_BOUNDS).pad(0.08)); return; }
      if (pts.length===1) { map.setView(pts[0],12); return; }
      map.flyToBounds(window.L.latLngBounds(pts).pad(0.2),{padding:[60,60],maxZoom:16,animate:true});
    } catch {}
  };

  useEffect(() => {
    try {
      const map = mapRef.current;
      if(!map||!window.L||!filteredItems.length) return;
      const pts=filteredItems.map(x=>[x.lat,x.lng]);
      if(pts.length===1) map.setView(pts[0],12); else map.fitBounds(window.L.latLngBounds(pts).pad(0.2));
    } catch {}
  }, [filteredItems]);

  const goToDetail = (x) => {
    if (!x?.id) return;
    router.push(`/admin/laporan/${x.id}?type=${x.type}`);
  };

  const PopupContent = ({ x }) => (
    <div style={{ fontFamily:"'Plus Jakarta Sans',sans-serif", minWidth:210 }}>
      <div style={{ display:"flex", gap:5, marginBottom:8, flexWrap:"wrap" }}>
        <span className={`pm-typ ${x.type}`}>{x.type==="PK"?"Potensi Konflik":"Situasi Daerah"}</span>
        {x.kerawanan && <span className={`pm-lvl ${x.kerawanan}`}>{x.kerawanan.charAt(0).toUpperCase()+x.kerawanan.slice(1)}</span>}
      </div>
      <div style={{ fontWeight:700, fontSize:13, color:"#1e293b", marginBottom:5, lineHeight:1.4 }}>{x.judul}</div>
      {x.jenis     && <div style={{ fontSize:11, color:"#64748b", marginBottom:2 }}>{x.type==="PK"?"Potensi":"Klasifikasi"}: <b>{x.jenis}</b></div>}
      {x.kabupaten && <div style={{ fontSize:11, color:"#64748b", marginBottom:2 }}>📍 {x.kabupaten}</div>}
      {x.kecamatan && <div style={{ fontSize:11, color:"#64748b", marginBottom:2 }}>{x.kecamatan}{x.nagari ? ` · ${x.nagari}` : ""}</div>}
      {x.alamat    && <div style={{ fontSize:11, color:"#64748b", marginBottom:2 }}>{x.alamat}</div>}
      {x.tanggal   && <div style={{ fontSize:11, color:"#94a3b8", marginTop:4, marginBottom:10 }}>{new Date(x.tanggal).toLocaleDateString("id-ID",{day:"2-digit",month:"long",year:"numeric"})}</div>}
      <button className="pm-btn-detail" onClick={() => goToDetail(x)}>
        <ExternalLink size={12}/> Lihat Detail Laporan
      </button>
    </div>
  );

  const layerPK = renderItems.filter(x=>x.type==="PK");
  const layerSD = renderItems.filter(x=>x.type==="SD");

  return (
    <>
      <style>{CSS}</style>
      <DashboardLayout
        logoSrc="/logo-sumbar.png" logoAlt="Logo Kesbangpol Sumbar"
        organization="Badan Kesbangpol" subOrganization="Provinsi Sumatera Barat"
        navItems={navItems} userName={userName} userRegion={userRegion} headerTitle="Persebaran Data"
      >
        <div className="pm" style={{ paddingBottom:24 }}>

          {/* Header */}
          <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:18, flexWrap:"wrap", gap:10 }}>
            <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
              {hasFilter && <button className="pm-btn pm-btn-red" onClick={resetFilters}><X size={12}/> Reset</button>}
              <button className="pm-btn pm-btn-blue" onClick={()=>setFilterOpen(v=>!v)}>
                <SlidersHorizontal size={13}/>{filterOpen?"Sembunyikan Filter":"Tampilkan Filter"}
              </button>
            </div>
          </div>

          {/* KPI */}
          <div className="pm-kpi-grid">
            {[
                  { lbl:"Total Laporan Potensi Konflik", val:kpis.pk,  sub:"", color:"#3b82f6", bar:"#3b82f6" },
                  { lbl:"Kerawanan Tinggi", val:kpis.tinggiPK, sub:"Total: "+kpis.tinggiPK, color:"#ef4444", bar:"#ef4444" },
              { lbl:"Kerawanan Sedang", val:kpis.sedang, sub:"Perlu pemantauan", color:"#d97706", bar:"#f59e0b" },
              { lbl:"Kerawanan Rendah", val:kpis.rendah, sub:"Kondisi terkendali", color:"#16a34a", bar:"#22c55e" },
            ].map(({lbl,val,sub,color,bar})=>(
              <div key={lbl} className="pm-kpi">
                <div className="pm-kpi-lbl">{lbl}</div>
                <div className="pm-kpi-val" style={{color}}>{val}</div>
                <div className="pm-kpi-sub">{sub}</div>
                <div className="pm-kpi-bar" style={{background:bar}}/>
              </div>
            ))}
          </div>

          {/* Map + Filter */}
          <div style={{ display:"flex", gap:14, alignItems:"stretch" }}>

            {/* Map */}
            <div style={{ flex:1, minWidth:0 }}>
              <div className="pm-card">
                <div className="pm-card-hd">
                  <div className="pm-card-title">
                    <span className="pm-live"/>
                    Peta Persebaran Data
                    {loading && <span style={{fontSize:11,color:"#94a3b8",fontWeight:400}}>Memuat…</span>}
                    {error   && <span style={{fontSize:11,color:"#ef4444",fontWeight:400}}>{error}</span>}
                  </div>
                  <div style={{display:"flex",gap:6}}>
                    <button className="pm-btn" style={{padding:"5px 10px"}} onClick={zoomAll}><Layers size={12}/><span style={{fontSize:11}}>Zoom Semua</span></button>
                    <button className="pm-btn" style={{padding:"5px 10px"}} onClick={()=>{setError("");setRefreshKey(k=>k+1);}}><RefreshCw size={12}/></button>
                    <button className="pm-btn" style={{padding:"5px 10px"}} onClick={()=>setFullMap(v=>!v)}>{fullMap?<Minimize2 size={12}/>:<Maximize2 size={12}/>}</button>
                  </div>
                </div>

                <div style={{ position:"relative", height:"64vh", minHeight:420 }}>
                  <MapContainer center={initialCenter} zoom={7}
                    
                    style={{ height:"100%", width:"100%" }} zoomControl scrollWheelZoom>
                    <MapInitializer mapRef={mapRef} onReady={()=>setMapReady(true)}/>
                    <TileLayer
                      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"/>
                    <LayersControl position="topright">
                      <LCOverlay checked name="Potensi Konflik">
                        <LayerGroup>
                          {layerPK.map((x)=>(
                            <CircleMarker key={"pk-"+x.id} center={[x.lat,x.lng]}
                              pathOptions={{color:urgencyColor(x.kerawanan),fillColor:urgencyColor(x.kerawanan),weight:2,opacity:1,fillOpacity:0.85}}
                              radius={9} eventHandlers={{click:()=>setSelected(x)}}>
                              <Popup><PopupContent x={x}/></Popup>
                            </CircleMarker>
                          ))}
                        </LayerGroup>
                      </LCOverlay>
                      <LCOverlay checked name="Situasi Daerah">
                        <LayerGroup>
                          {layerSD.map((x)=>(
                            <CircleMarker key={"sd-"+x.id} center={[x.lat,x.lng]}
                              pathOptions={{color:urgencyColor(x.kerawanan),fillColor:urgencyColor(x.kerawanan),weight:2,opacity:1,fillOpacity:0.85}}
                              radius={8} eventHandlers={{click:()=>setSelected(x)}}>
                              <Popup><PopupContent x={x}/></Popup>
                            </CircleMarker>
                          ))}
                        </LayerGroup>
                      </LCOverlay>
                    </LayersControl>
                  </MapContainer>

                  <div className="pm-badge-overlay pm-mono">{loading?"memuat…":`${filteredItems.length} titik`}</div>
                  <button className="pm-map-btn" style={{top:10,right:10}} onClick={()=>setFullMap(v=>!v)}>{fullMap?<Minimize2 size={14}/>:<Maximize2 size={14}/>}</button>
                  <button className="pm-map-btn" style={{top:46,right:10}} onClick={zoomAll}><Layers size={14}/></button>
                  <button className="pm-map-btn" style={{top:82,right:10}} onClick={()=>{setError("");setRefreshKey(k=>k+1);}}><RefreshCw size={14}/></button>

                  <div className="pm-legend">
                    <div className="pm-legend-ttl">Keterangan</div>
                    
                    
                    {[["#ef4444","Tinggi"],["#f59e0b","Sedang"],["#22c55e","Rendah"]].map(([c,l])=>(
                      <div key={l} className="pm-legend-row"><span className="pm-legend-dot" style={{background:c}}/>{l}</div>
                    ))}
                  </div>
                </div>

                <div className="pm-status-bar">
                  <span className="pm-live" style={{width:6,height:6}}/>
                  {loading?"Memuat data persebaran…":error?`Error: ${error}`:`${filteredItems.length} titik ditampilkan`}
                  {hasFilter && <span className="pm-chip"><SlidersHorizontal size={9}/> Filter aktif</span>}
                </div>
              </div>
            </div>

            {/* Filter + Detail panel */}
            {filterOpen && (
              <div style={{ width:248, flexShrink:0, display:"flex", flexDirection:"column" }}>
                <div className="pm-card" style={{ display:"flex", flexDirection:"column", flex:1 }}>
                  <div className="pm-card-hd" style={{background:"#fafafa", flexShrink:0}}>
                    <div className="pm-card-title" style={{fontSize:12}}>
                      <SlidersHorizontal size={13}/> Filter Data
                    </div>
                    {hasFilter && <span className="pm-chip">Aktif</span>}
                  </div>
                  <div className="pm-filter-scr" style={{ flex:1 }}>
                    <div style={{ padding:"12px 13px", display:"flex", flexDirection:"column", gap:12 }}>

                      <div style={{ background:"#f8fafc", borderRadius:8, padding:"8px 10px" }}>
                        <div className="pm-lbl" style={{marginBottom:6}}>Tampilan</div>
                        <div className="pm-tog-row">
                          <span>Sebarkan titik identik</span>
                          <label className="pm-sw"><input type="checkbox" checked={useJitter} onChange={e=>setUseJitter(e.target.checked)}/><span className="s"/></label>
                        </div>
                      </div>

                      <div>
                        <div className="pm-lbl">Periode</div>
                        <select className="pm-select" value={timePreset} onChange={e=>setTimePreset(e.target.value)}>
                          <option value="all">Semua Waktu</option>
                          <option value="today">Hari Ini</option>
                          <option value="7d">7 Hari Terakhir</option>
                          <option value="30d">30 Hari Terakhir</option>
                          <option value="custom">Custom Range</option>
                        </select>
                        {timePreset==="custom" && (
                          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:6, marginTop:7 }}>
                            <div><div className="pm-lbl">Dari</div><input type="date" className="pm-input" value={rangeFrom} onChange={e=>setRangeFrom(e.target.value)}/></div>
                            <div><div className="pm-lbl">Sampai</div><input type="date" className="pm-input" value={rangeTo} onChange={e=>setRangeTo(e.target.value)}/></div>
                          </div>
                        )}
                      </div>

                      <div>
                        <div className="pm-lbl">Jenis Laporan</div>
                        <select className="pm-select" value={jenisFilter} onChange={e=>{setJenisFilter(e.target.value);setJenisPotensiFilter("");setKlasifikasiFilter("");}}>
                          <option value="SEMUA">Semua Jenis</option>
                          <option value="PK">Potensi Konflik</option>
                          <option value="SD">Situasi Daerah</option>
                        </select>
                      </div>

                      <div>
                        <div className="pm-lbl">Kabupaten / Kota</div>
                        <select className="pm-select" value={kabupatenFilter} onChange={e=>setKabupatenFilter(e.target.value)}>
                          <option value="">Semua Wilayah</option>
                          {kabupatenOptions.map((k,i)=>(
                            <option key={k.kode_kab||i} value={k.nama_kabkota||""}>{k.nama_kabkota||"—"}</option>
                          ))}
                        </select>
                      </div>

                      {jenisFilter==="PK" && (
                        <div>
                          <div className="pm-lbl">Jenis Potensi</div>
                          <select className="pm-select" value={jenisPotensiFilter} onChange={e=>setJenisPotensiFilter(e.target.value)}>
                            <option value="">Semua</option>
                            {pkCategories.map((c,i)=><option key={c.jenis_potensi_id||i} value={c.nama_potensi||""}>{c.nama_potensi}</option>)}
                          </select>
                        </div>
                      )}

                      {jenisFilter==="SD" && (
                        <div>
                          <div className="pm-lbl">Klasifikasi</div>
                          <select className="pm-select" value={klasifikasiFilter} onChange={e=>setKlasifikasiFilter(e.target.value)}>
                            <option value="">Semua</option>
                            {sdCategories.map((c,i)=>(
                              <option key={c.klasifikasi_id||c.category_id||i} value={c.nama_klasifikasi||c.nama_kategori||""}>
                                {c.nama_klasifikasi||c.nama_kategori}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      <div>
                        <div className="pm-lbl">Tingkat Kerawanan</div>
                        <select className="pm-select" value={levelFilter} onChange={e=>setLevelFilter(e.target.value)}>
                          <option value="SEMUA">Semua Level</option>
                          <option value="tinggi">🔴 Tinggi</option>
                          <option value="sedang">🟡 Sedang</option>
                          <option value="rendah">🟢 Rendah</option>
                        </select>
                      </div>

                      <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
                        <button className="pm-btn pm-btn-blue pm-btn-full" onClick={zoomAll}><MapPin size={12}/> Zoom ke Semua Titik</button>
                        {hasFilter && <button className="pm-btn pm-btn-red pm-btn-full" onClick={resetFilters}><X size={12}/> Reset Filter</button>}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Detail card saat titik dipilih */}
                {selected && (
                  <div className="pm-card" style={{ marginTop:10 }}>
                    <div className="pm-card-hd" style={{background:"#fafafa"}}>
                      <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
                        <span className={`pm-typ ${selected.type}`}>{selected.type==="PK"?"Potensi Konflik":"Situasi Daerah"}</span>
                        <span style={{ fontSize:12, fontWeight:700, color:"#1e293b", lineHeight:1.4 }}>{selected.judul}</span>
                      </div>
                      <button onClick={()=>setSelected(null)} style={{ background:"none",border:"none",cursor:"pointer",color:"#94a3b8",padding:2,flexShrink:0,marginLeft:6 }}>
                        <X size={15}/>
                      </button>
                    </div>
                    {[
                      ["Kerawanan", selected.kerawanan ? <span className={`pm-lvl ${selected.kerawanan}`}>{selected.kerawanan.charAt(0).toUpperCase()+selected.kerawanan.slice(1)}</span> : "-"],
                      [selected.type==="PK"?"Potensi":"Klasifikasi", selected.jenis||"-"],
                      ["Kabupaten", selected.kabupaten||"-"],
                      ["Kecamatan", selected.kecamatan||"-"],
                      ["Nagari",    selected.nagari||"-"],
                      ["Alamat",    selected.alamat||"-"],
                      ["Tanggal",   selected.tanggal?new Date(selected.tanggal).toLocaleDateString("id-ID",{day:"2-digit",month:"short",year:"numeric"}):"-"],
                      ["Koordinat", <span className="pm-mono" style={{color:"#64748b"}}>{selected.lat?.toFixed(5)}, {selected.lng?.toFixed(5)}</span>],
                    ].map(([k,v])=>(
                      <div key={k} className="pm-det-row">
                        <span className="pm-det-key">{k}</span>
                        <span className="pm-det-val">{v}</span>
                      </div>
                    ))}
                    <div style={{ padding:"10px 14px" }}>
                      <button className="pm-btn-detail" onClick={() => goToDetail(selected)}>
                        <ExternalLink size={12}/> Lihat Detail Laporan
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Fullscreen */}
        {fullMap && (
          <div style={{ position:"fixed", inset:0, zIndex:9999, background:"#fff", display:"flex", flexDirection:"column" }}>
            <div style={{ padding:"10px 16px", borderBottom:"1px solid #e2e8f0", display:"flex", alignItems:"center", justifyContent:"space-between", background:"#fff", flexShrink:0 }}>
              <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                <span className="pm-live"/>
                <span style={{ fontWeight:700, fontSize:14, color:"#0f172a" }}>Persebaran Data — Sumatera Barat</span>
                <span className="pm-mono" style={{color:"#94a3b8"}}>{filteredItems.length} titik</span>
              </div>
              <button className="pm-btn" onClick={()=>setFullMap(false)}><Minimize2 size={12}/> Keluar Fullscreen</button>
            </div>
            <div style={{ position:"relative", flex:1 }}>
              <MapContainer center={initialCenter} zoom={7}
                
                style={{ height:"100%", width:"100%" }} zoomControl scrollWheelZoom>
                <TileLayer attribution='&copy; OpenStreetMap' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"/>
                <LayersControl position="topright">
                  <LCOverlay checked name="Potensi Konflik">
                    <LayerGroup>
                      {layerPK.map((x)=>(
                        <CircleMarker key={"pk-"+x.id} center={[x.lat,x.lng]}
                          pathOptions={{color:urgencyColor(x.kerawanan),fillColor:urgencyColor(x.kerawanan),weight:2,opacity:1,fillOpacity:0.85}}
                          radius={9} eventHandlers={{click:()=>setSelected(x)}}>
                          <Popup><PopupContent x={x}/></Popup>
                        </CircleMarker>
                      ))}
                    </LayerGroup>
                  </LCOverlay>
                  <LCOverlay checked name="Situasi Daerah">
                    <LayerGroup>
                      {layerSD.map((x)=>(
                        <CircleMarker key={"sd-"+x.id} center={[x.lat,x.lng]}
                          pathOptions={{color:urgencyColor(x.kerawanan),fillColor:urgencyColor(x.kerawanan),weight:2,opacity:1,fillOpacity:0.85}}
                          radius={8} eventHandlers={{click:()=>setSelected(x)}}>
                          <Popup><PopupContent x={x}/></Popup>
                        </CircleMarker>
                      ))}
                    </LayerGroup>
                  </LCOverlay>
                </LayersControl>
              </MapContainer>
              <div className="pm-badge-overlay pm-mono">{filteredItems.length} / {items.length} titik</div>
              <button className="pm-map-btn" style={{top:10,right:10}} onClick={()=>setFullMap(false)}><Minimize2 size={14}/></button>
              <div className="pm-legend">
                <div className="pm-legend-ttl">Keterangan</div>
                
                
                {[["#ef4444","Tinggi"],["#f59e0b","Sedang"],["#22c55e","Rendah"]].map(([c,l])=>(
                  <div key={l} className="pm-legend-row"><span className="pm-legend-dot" style={{background:c}}/>{l}</div>
                ))}
              </div>
            </div>
          </div>
        )}
      </DashboardLayout>
    </>
  );
}
