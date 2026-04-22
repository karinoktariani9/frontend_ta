"use client";
import { Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import DashboardLayout from "@/app/(dashboard)/components/DashboardLayout";
import {
  Home, FileText, UserRound, KeyRound, LogOut,
  ArrowLeft, MapPin, CalendarDays, AlertTriangle,
  FileUp, ChevronDown, CheckCircle2, AlignLeft,
} from "lucide-react";
import api from "@/lib/axios";
import { isPointInKabupaten, findKabupatenFeature, getKabupatenCentroid } from "@/lib/geojsonUtils";

const initialFormState = {
  judul: "", date: "", alamat: "", klasifikasi_id: "",
  severity: "", deskripsi: "", catatan: "", kecamatanId: "", nagariId: "",
};

const severityOptions = [
  { label: "Rendah", value: "rendah", color: "#16a34a", bg: "#f0fdf4" },
  { label: "Sedang", value: "sedang", color: "#d97706", bg: "#fffbeb" },
  { label: "Tinggi", value: "tinggi", color: "#dc2626", bg: "#fef2f2" },
];

const ACCEPT_ATTR = ".jpg,.jpeg,.png,.pdf";
const MAX_SIZE_MB = 2;
const MAX_FILES   = 10;
const ACCEPTED_MIME = ["image/jpeg","image/png","application/pdf"];

function getFileIcon(f) {
  if (f.type.startsWith("image/")) return "🖼️";
  if (f.type === "application/pdf") return "📄";
  return "📎";
}
function formatSize(b) {
  return b >= 1024*1024 ? (b/(1024*1024)).toFixed(1)+" MB" : (b/1024).toFixed(0)+" KB";
}

function Field({ label, required, hint, children }) {
  return (
    <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
      <label style={{ fontSize:13, fontWeight:600, color:"#1e293b", display:"flex", alignItems:"center", gap:4 }}>
        {label}
        {required && <span style={{ color:"#ef4444" }}>*</span>}
        {hint && <span style={{ fontWeight:400, color:"#94a3b8", fontSize:12, marginLeft:2 }}>{hint}</span>}
      </label>
      {children}
    </div>
  );
}

const inputStyle = {
  width:"100%", padding:"10px 12px", fontSize:13,
  border:"1.5px solid #e2e8f0", borderRadius:8, outline:"none",
  color:"#1e293b", background:"#fff", transition:"border-color .15s",
};
const inputWithIconStyle = { ...inputStyle, paddingLeft:38 };

function InputIcon({ icon: Icon, children }) {
  return (
    <div style={{ position:"relative" }}>
      <span style={{ position:"absolute", left:11, top:"50%", transform:"translateY(-50%)", pointerEvents:"none", color:"#94a3b8" }}>
        <Icon size={15}/>
      </span>
      {children}
    </div>
  );
}

function SectionHead({ icon: Icon, label, color="#1d4ed8" }) {
  return (
    <div style={{ display:"flex", alignItems:"center", gap:8, paddingBottom:10, borderBottom:"1.5px solid #f1f5f9", marginBottom:16 }}>
      <span style={{ background:color+"18", borderRadius:7, padding:6, display:"flex" }}>
        <Icon size={16} color={color}/>
      </span>
      <span style={{ fontSize:13.5, fontWeight:700, color:"#1e293b" }}>{label}</span>
    </div>
  );
}

function TambahSituasiDaerahPageInner() {
  const router       = useRouter();
  const searchParams = useSearchParams();

  const [user, setUser]           = useState(null);
  const [form, setForm]           = useState(initialFormState);
  const [editId, setEditId]       = useState(null);
  const [errorMsg, setErrorMsg]   = useState("");
  const [loading, setLoading]     = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [klasifikasiList, setKlasifikasiList] = useState([]);
  const [kecamatan, setKecamatan]             = useState([]);
  const [nagari, setNagari]                   = useState([]);
  const [lockedKabupaten, setLockedKabupaten] = useState({ id:"", name:"" });
  const [kabupatenLoading, setKabupatenLoading] = useState(true);
  const [lat, setLat] = useState(null);
  const [lng, setLng] = useState(null);
  const [kabBounds, setKabBounds] = useState(null);
  const [kabGeoJson, setKabGeoJson] = useState(null);
  const kabGeoJsonRef = useRef(null);
  const kabFeatureRef = useRef(null);
  const [mapReady, setMapReady]   = useState(false); // map div hanya render setelah bounds ada
  const [fieldErrors, setFieldErrors] = useState({});
  const [files, setFiles]   = useState([]);
  const [thumbs, setThumbs] = useState([]);

  const kabBoundsRef       = useRef(null);
  const lockedKabupatanRef = useRef(null);
  const markerKabError     = useRef(null);
  const mapRef             = useRef(null);
  const mapInstRef         = useRef(null);
  const mapInitedRef       = useRef(false);
  const markerRef          = useRef(null);
  const topRef             = useRef(null);
  const errorRef           = useRef(null);

  const fieldRefs = {
    judul:          useRef(null),
    date:           useRef(null),
    klasifikasi_id: useRef(null),
    severity:       useRef(null),
    kecamatanId:    useRef(null),
    nagariId:       useRef(null),
    koordinat:      useRef(null),
    deskripsi:      useRef(null),
  };

  useEffect(() => { lockedKabupatanRef.current = lockedKabupaten; }, [lockedKabupaten]);
  useEffect(() => { kabGeoJsonRef.current = kabGeoJson; }, [kabGeoJson]);

  // 1. edit param
  useEffect(() => {
    const q = searchParams?.get("edit");
    setEditId(q ? String(q) : null);
  }, [searchParams]);

  // 2. user + bounds — semua dalam satu useEffect, bounds pakai api axios
  useEffect(() => {
    let ignore = false;
    (async () => {
      try {
        const res = await api.get("/api/auth/me");
        if (ignore) return;
        const u = res.data?.data || null;
        if (!u || u.role !== "fkdm") { router.push("/login"); return; }
        setUser(u);
        const kodeKab = u.kabupaten?.kode_kab || u.kode_kab || "";
        const namaKab = u.kabupaten?.nama_kabkota || u.nama_kabkota || u.region || "";
        setLockedKabupaten({ id: kodeKab, name: namaKab });
        lockedKabupatanRef.current = { id: kodeKab, name: namaKab };
        if (kodeKab) {
          try {
            const gjRes = await fetch("/geojson/sumbar-kabupaten.geojson");
            const gj = await gjRes.json();
            setKabGeoJson(gj);
            kabGeoJsonRef.current = gj;
            kabFeatureRef.current = findKabupatenFeature(gj, kodeKab);
          } catch(e) { console.error("geojson error", e); }
          try {
            // Pakai api axios bukan fetch — token otomatis dari interceptor
            const br = await api.get(`/api/wilayah/bounds?kode_kab=${kodeKab}`);
            if (!ignore && br.data?.success && br.data?.data) {
              const b = br.data.data;
              kabBoundsRef.current = b;
              setKabBounds(b);
              setMapReady(true); // bounds sudah ada, tampilkan map div
            }
          } catch(e) {
            console.error("bounds error", e);
            // Fallback: tetap tampilkan map meski tanpa bounds
            setMapReady(true);
          }
        } else {
          setMapReady(true);
        }
      } catch(e) {}
      finally { if (!ignore) setKabupatenLoading(false); }
    })();
    return () => { ignore = true; };
  }, []);

  // 3. klasifikasi
  useEffect(() => {
    let ignore = false;
    (async () => {
      try {
        const res = await api.get("/api/categories?jenis=situasi_daerah");
        if (ignore) return;
        const data = res.data?.data || res.data;
        const all = Array.isArray(data) ? data : [];
        const filtered = all.filter(c => c.jenis_kategori === "situasi_daerah");
        setKlasifikasiList(filtered.length > 0 ? filtered : all);
      } catch {}
    })();
    return () => { ignore = true; };
  }, []);

  // 4. kecamatan
  useEffect(() => {
    if (!lockedKabupaten.id) return;
    let ignore = false;
    (async () => {
      try {
        const res = await api.get(`/api/wilayah/kecamatan?kode_kab=${lockedKabupaten.id}`);
        if (ignore) return;
        const data = res.data?.data || res.data;
        setKecamatan(Array.isArray(data) ? data : []);
      } catch {}
    })();
    return () => { ignore = true; };
  }, [lockedKabupaten.id]);

  // 5. nagari
  useEffect(() => {
    if (!form.kecamatanId) { setNagari([]); return; }
    let ignore = false;
    (async () => {
      try {
        const res = await api.get(`/api/wilayah/nagari?kode_kec=${form.kecamatanId}`);
        if (ignore) return;
        const data = res.data?.data || res.data;
        setNagari(Array.isArray(data) ? data : []);
      } catch {}
    })();
    return () => { ignore = true; };
  }, [form.kecamatanId]);

  // 6. auto-center nagari — selalu zoom saat nagari berubah
  useEffect(() => {
    if (!form.nagariId) return;
    const sel = nagari.find(n => String(n.kode_nag).trim() === String(form.nagariId).trim());
    if (sel?.latitude && sel?.longitude) {
      const la = Number(sel.latitude), ln = Number(sel.longitude);
      setLat(la); setLng(ln);
    }
  }, [form.nagariId, nagari]);

  // 7. edit data
  useEffect(() => {
    if (!editId) return;
    let ignore = false;
    (async () => {
      try {
        setLoading(true);
        const resp = await api.get(`/api/laporan-sd/${editId}`);
        if (ignore) return;
        const row = resp.data.data;
        setForm(p => ({
          ...p,
          judul:          row.judul_laporan     || "",
          date:           row.tanggal ? String(row.tanggal).slice(0,10) : "",
          severity:       row.kerawanan         || "",
          deskripsi:      row.deskripsi_laporan || "",
          catatan:        row.catatan           || "",
          alamat:         row.alamat_lengkap    || "",
          kecamatanId:    row.kode_kec ? String(row.kode_kec).trim() : "",
          nagariId:       row.kode_nag ? String(row.kode_nag).trim() : "",
          klasifikasi_id: row.klasifikasi_id ? String(row.klasifikasi_id) : "",
        }));
        if (row.latitude  != null) setLat(Number(row.latitude));
        if (row.longitude != null) setLng(Number(row.longitude));
      } catch { showError("Gagal memuat data edit."); }
      finally { if (!ignore) setLoading(false); }
    })();
    return () => { ignore = true; };
  }, [editId]);

  // 8. Leaflet init — hanya jalan setelah mapReady = true (bounds sudah ada)
  useEffect(() => {
    if (!mapReady) return;
    let destroyed = false;
    const tryInit = async () => {
      if (destroyed || mapInitedRef.current) return;
      const el = mapRef.current;
      if (!el) { setTimeout(tryInit, 100); return; }
      try {
        const mod = await import("leaflet");
        const L = mod?.default || mod;
        if (destroyed) return;
        mapInitedRef.current = true;
        const map = L.map(el, { zoomControl:true, attributionControl:false });
        mapInstRef.current = map;

        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom:19 }).addTo(map);

        // bounds PASTI sudah ada karena mapReady baru true setelah bounds di-set
        const b0 = kabBoundsRef.current;
        if (b0) {
          map.fitBounds([[b0.lat_min, b0.lng_min],[b0.lat_max, b0.lng_max]], { padding:[30,30], maxZoom:13 });
          map.setMaxBounds([[b0.lat_min-0.05, b0.lng_min-0.05],[b0.lat_max+0.05, b0.lng_max+0.05]]);
          map.setMinZoom(10);
        } else {
          map.setView([-0.74, 100.8], 8);
        }

        setTimeout(() => { try { map.invalidateSize(false); } catch {} }, 200);

        const setMarker = (ll) => {
          if (markerRef.current) { markerRef.current.setLatLng(ll); return; }
          const m = L.circleMarker(ll, { radius:8, color:"#1d4ed8", weight:2, fillColor:"#3b82f6", fillOpacity:.85 });
          m.addTo(map);
          markerRef.current = m;
        };

        map.on("click", (e) => {
          const { lat: rawLat, lng: rawLng } = e.latlng;
          const gj = kabGeoJsonRef.current;
          const kodeKab = lockedKabupatanRef.current?.id;
          if (!gj || !kodeKab) {
            setFieldErrors(p => ({ ...p, koordinat: "Batas wilayah belum dimuat, tunggu sebentar." }));
            return;
          }
          const isInside = isPointInKabupaten(rawLat, rawLng, gj, kodeKab);
          if (!isInside) {
            markerKabError.current = `Lokasi berada di luar wilayah ${lockedKabupatanRef.current?.name || "Anda"}. Silakan pilih lokasi di dalam wilayah kabupaten/kota Anda.`;
            setFieldErrors(p => ({ ...p, koordinat: markerKabError.current }));
            return;
          }
          markerKabError.current = null;
          setFieldErrors(p => ({ ...p, koordinat: undefined }));
          setLat(rawLat); setLng(rawLng);
          setMarker({ lat: rawLat, lng: rawLng });
        });

        map.on("mousemove", (e) => {
          const b = kabBoundsRef.current;
          if (!b) return;
          const { lat, lng } = e.latlng;
          const isOutside = lat < b.lat_min || lat > b.lat_max || lng < b.lng_min || lng > b.lng_max;
          map.getContainer().style.cursor = isOutside ? "not-allowed" : "";
        });
      } catch (e) { console.warn("Leaflet init failed:", e?.message); }
    };
    tryInit();
    return () => {
      destroyed = true;
      try { mapInstRef.current?.remove(); } catch {}
      mapInitedRef.current = false;
      mapInstRef.current   = null;
    };
  }, [mapReady]);

  // 9. sync marker
  useEffect(() => {
    if (!mapInstRef.current || lat==null || lng==null) return;
    try {
      const ll = [Number(lat), Number(lng)];
      if (markerRef.current) {
        markerRef.current.setLatLng(ll);
        mapInstRef.current.flyTo(ll, 13, { duration:1 });
      } else {
        import("leaflet").then(mod => {
          const L = mod?.default || mod;
          const m = L.circleMarker(ll, { radius:8, color:"#1d4ed8", weight:2, fillColor:"#3b82f6", fillOpacity:.85 });
          m.addTo(mapInstRef.current);
          markerRef.current = m;
          mapInstRef.current.flyTo(ll, 13, { duration:1 });
        }).catch(() => {});
      }
    } catch {}
  }, [lat, lng]);

  // thumbs
  useEffect(() => {
    const urls = Array.from(files||[]).filter(f=>f.type.startsWith("image/")).map(f=>({ name:f.name, url:URL.createObjectURL(f) }));
    setThumbs(urls);
    return () => { urls.forEach(u => { try { URL.revokeObjectURL(u.url); } catch {} }); };
  }, [files]);

  const FieldError = ({ msg }) => msg ? (
    <div style={{ color:"#ef4444", fontSize:11.5, marginTop:4, display:"flex", alignItems:"center", gap:4 }}>
      <span>⚠</span><span>{msg}</span>
    </div>
  ) : null;

  const showError = (msg) => {
    setErrorMsg(msg);
    setTimeout(() => { errorRef.current?.scrollIntoView({ behavior:"smooth", block:"center" }); }, 50);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === "kecamatanId") {
      setForm(prev => ({ ...prev, kecamatanId:value, nagariId:"" }));
      setLat(null); setLng(null);
      if (markerRef.current) { try { markerRef.current.remove(); } catch {} markerRef.current = null; }
      return;
    }
    if (name === "nagariId" && value) {
      setForm(prev => ({ ...prev, [name]:value }));
      const sel = nagari.find(n => String(n.kode_nag).trim() === String(value).trim());
      if (sel?.latitude!=null && sel?.longitude!=null) { setLat(Number(sel.latitude)); setLng(Number(sel.longitude)); }
      return;
    }
    setForm(prev => ({ ...prev, [name]:value }));
  };

  const handleFilesChange = (e) => {
    const MAX_SIZE = MAX_SIZE_MB*1024*1024;
    const chosen = Array.from(e?.target?.files||[]);
    const accepted=[], rejected=[];
    for (const f of chosen) {
      if (ACCEPTED_MIME.includes(f.type) && f.size<=MAX_SIZE) accepted.push(f);
      else rejected.push(f.name+(f.size>MAX_SIZE ? ` (>${MAX_SIZE_MB}MB)` : ` (${f.type||"tipe tidak dikenal"})`));
    }
    setFiles(prev => [...prev,...accepted].slice(0,MAX_FILES));
    if (rejected.length) showError(`File ditolak: ${rejected.join(", ")}. Format: JPG, PNG, PDF. Maks ${MAX_SIZE_MB}MB.`);
    e.target.value = "";
  };

  const removeFile = (i) => setFiles(prev => prev.filter((_,idx) => idx!==i));

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.judul)          errs.judul = "Judul Situasi wajib diisi.";
    if (!form.date)           errs.date = "Tanggal wajib diisi.";
    if (!form.klasifikasi_id) errs.klasifikasi_id = "Klasifikasi wajib dipilih.";
    if (!form.severity)       errs.severity = "Tingkat Kerawanan wajib dipilih.";
    if (!form.kecamatanId)    errs.kecamatanId = "Kecamatan wajib dipilih.";
    if (!form.nagariId)       errs.nagariId = "Nagari wajib dipilih.";
    if (lat==null||lng==null) errs.koordinat = "Koordinat wajib diisi — klik peta atau pilih nagari.";
    if (lat!=null && lng!=null && markerKabError.current) errs.koordinat = markerKabError.current;
    if (lat!=null && lng!=null && kabBounds) {
      if (lat<kabBounds.lat_min||lat>kabBounds.lat_max||lng<kabBounds.lng_min||lng>kabBounds.lng_max) {
        errs.koordinat = "Titik koordinat harus berada dalam wilayah kabupaten/kota Anda.";
      }
    }
    if (!form.deskripsi) errs.deskripsi = "Deskripsi Laporan wajib diisi.";
    if (Object.keys(errs).length) {
      setFieldErrors(errs);
      const order = ["judul","date","klasifikasi_id","severity","kecamatanId","nagariId","koordinat","deskripsi"];
      const first = order.find(k => errs[k]);
      setTimeout(() => { if (first) fieldRefs[first]?.current?.scrollIntoView({ behavior:"smooth", block:"center" }); }, 50);
      return;
    }
    setFieldErrors({}); setLoading(true);
    try {
      const payload = {
        judul_laporan:     form.judul,
        tanggal:           form.date,
        klasifikasi_id:    form.klasifikasi_id,
        kerawanan:         form.severity,
        deskripsi_laporan: form.deskripsi,
        catatan:           form.catatan||null,
        kode_nag:          form.nagariId,
        alamat_lengkap:    form.alamat||null,
        latitude:          Number(lat),
        longitude:         Number(lng),
      };
      const isEdit = !!editId;
      const resp = isEdit ? await api.put(`/api/laporan-sd/${editId}`, payload) : await api.post("/api/laporan-sd", payload);
      const savedId = isEdit ? editId : (resp.data?.data?.laporan_id||resp.data?.data?.id);
      if (savedId && files.length) {
        try {
          const fd = new FormData();
          files.forEach(f => fd.append("files",f));
          await api.post(`/api/laporan-sd/${savedId}/files`, fd, { headers:{"Content-Type":"multipart/form-data"}, timeout:5*60*1000 });
        } catch (e) { console.warn("Upload file gagal:", e?.message); }
      }
      setErrorMsg(""); setSubmitted(true); setFieldErrors({}); setFiles([]);
      setTimeout(() => { topRef.current?.scrollIntoView({ behavior:"smooth", block:"start" }); }, 50);
      if (isEdit) setTimeout(() => router.push(`/situasi-daerah/${editId}`), 1200);
      else        setTimeout(() => router.push("/situasi-daerah?tab=all"), 1500);
    } catch (err) {
      const msg = err?.response?.data?.message||err?.response?.data?.error||err?.message||"Gagal menyimpan laporan.";
      showError(msg);
    } finally { setLoading(false); }
  };

  const navItems = [
    { label:"Dashboard",      icon:Home,      href:"/dashboard-fkdm" },
    { label:"Situasi Daerah", icon:FileText,  active:true, href:"/situasi-daerah" },
    { label:"Akun",           icon:UserRound, href:"/akun" },
    { label:"Ganti Password", icon:KeyRound,  href:"/ganti-password" },
    { label:"Keluar", icon:LogOut, onClick:() => { document.dispatchEvent(new CustomEvent("sitimdu:logout")); } },
  ];

  return (
    <DashboardLayout
      navItems={navItems}
      userName={user?.nama||user?.name||"Pengguna"}
      userRegion={user?.region||user?.kabupaten?.nama_kabkota||""}
      headerTitle={editId ? "Edit Laporan Situasi Daerah" : "Tambah Laporan Situasi Daerah"}
    >
      <div style={{ maxWidth:960, margin:"0 auto" }}>
        <Link href="/situasi-daerah" style={{
          display:"inline-flex", alignItems:"center", gap:6,
          background:"#fff", border:"1.5px solid #e2e8f0", borderRadius:20,
          padding:"7px 14px", color:"#1e3a8a", fontWeight:600, fontSize:13,
          textDecoration:"none", marginBottom:16, boxShadow:"0 1px 3px rgba(0,0,0,.07)",
        }}>
          <ArrowLeft size={15}/> Kembali
        </Link>

        <div style={{
          background:"linear-gradient(135deg,#1e3a8a 0%,#1d4ed8 100%)",
          borderRadius:12, padding:"20px 24px", marginBottom:20,
          display:"flex", alignItems:"center", gap:14,
        }}>
          <div style={{ background:"rgba(255,255,255,.15)", borderRadius:10, width:44, height:44, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
            <MapPin size={22} color="#fff"/>
          </div>
          <div>
            <div style={{ color:"#bfdbfe", fontSize:12, fontWeight:500, marginBottom:2 }}>
              {editId?"Mode Edit":"Laporan Baru"} · Kesbangpol {lockedKabupaten.name||"..."}
            </div>
            <div style={{ color:"#fff", fontSize:17, fontWeight:700 }}>
              {editId?"Edit Laporan Situasi Daerah":"Form Pelaporan Situasi Daerah"}
            </div>
          </div>
        </div>

        <div ref={topRef}/>

        {submitted && (
          <div style={{ background:"#f0fdf4", border:"1.5px solid #bbf7d0", borderRadius:10, padding:"14px 18px", marginBottom:16, display:"flex", alignItems:"center", gap:10, color:"#16a34a" }}>
            <CheckCircle2 size={18}/>
            <span style={{ fontWeight:600, fontSize:13.5 }}>
              {editId?"Laporan berhasil diperbarui.":"Laporan berhasil dikirim dan akan divalidasi oleh admin."}
            </span>
          </div>
        )}

        {errorMsg && (
          <div ref={errorRef} style={{ background:"#fef2f2", border:"1.5px solid #fecaca", borderRadius:10, padding:"12px 16px", marginBottom:16, color:"#dc2626", fontSize:13, display:"flex", alignItems:"flex-start", gap:8 }}>
            <AlertTriangle size={16} style={{ flexShrink:0, marginTop:1 }}/>
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          {/* SECTION 1: Informasi Dasar */}
          <div style={{ background:"#fff", border:"1.5px solid #e2e8f0", borderRadius:12, padding:"20px 22px", marginBottom:14 }}>
            <SectionHead icon={FileText} label="Informasi Dasar"/>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:14 }}>
              <div style={{ gridColumn:"1 / -1" }}>
                <Field label="Judul Situasi" required>
                  <div ref={fieldRefs.judul}/>
                  <InputIcon icon={FileText}>
                    <input type="text" name="judul" value={form.judul}
                      onChange={e => { handleChange(e); setFieldErrors(p=>({...p,judul:""})); }}
                      style={inputWithIconStyle} placeholder="Contoh: Situasi Keamanan Pasca Pilkades Nagari X"/>
                  </InputIcon>
                  <FieldError msg={fieldErrors.judul}/>
                </Field>
              </div>
              <Field label="Tanggal Laporan" required>
                <div ref={fieldRefs.date}/>
                <InputIcon icon={CalendarDays}>
                  <input type="date" name="date" value={form.date}
                    onChange={e => { handleChange(e); setFieldErrors(p=>({...p,date:""})); }}
                    style={inputWithIconStyle} max={new Date().toISOString().split("T")[0]}/>
                </InputIcon>
                <FieldError msg={fieldErrors.date}/>
              </Field>
              <Field label="Klasifikasi" required>
                <div ref={fieldRefs.klasifikasi_id}/>
                <div style={{ position:"relative" }}>
                  <select name="klasifikasi_id" value={form.klasifikasi_id}
                    onChange={e => { handleChange(e); setFieldErrors(p=>({...p,klasifikasi_id:""})); }}
                    style={{ ...inputStyle, appearance:"none", paddingRight:32, cursor:"pointer" }}>
                    <option value="">Pilih Klasifikasi</option>
                    {klasifikasiList.map(k => (
                      <option key={k.category_id||k.klasifikasi_id} value={k.category_id||k.klasifikasi_id}>
                        {k.nama_kategori||k.nama_klasifikasi}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={15} style={{ position:"absolute", right:10, top:"50%", transform:"translateY(-50%)", pointerEvents:"none", color:"#94a3b8" }}/>
                </div>
                <FieldError msg={fieldErrors.klasifikasi_id}/>
              </Field>
              <div style={{ gridColumn:"1 / -1" }}>
                <Field label="Tingkat Kerawanan" required>
                  <div ref={fieldRefs.severity}/>
                  <div style={{ display:"flex", gap:10 }}>
                    {severityOptions.map(s => (
                      <button key={s.value} type="button"
                        onClick={() => { setForm(p=>({...p,severity:s.value})); setFieldErrors(p=>({...p,severity:""})); }}
                        style={{
                          flex:1, padding:"10px 12px", borderRadius:8, fontSize:13, fontWeight:600, cursor:"pointer", transition:"all .15s",
                          border: form.severity===s.value ? `2px solid ${s.color}` : "1.5px solid #e2e8f0",
                          background: form.severity===s.value ? s.bg : "#fafafa",
                          color: form.severity===s.value ? s.color : "#64748b",
                        }}>
                        {s.label}
                      </button>
                    ))}
                  </div>
                  <FieldError msg={fieldErrors.severity}/>
                </Field>
              </div>
            </div>
          </div>

          {/* SECTION 2: Lokasi */}
          <div style={{ background:"#fff", border:"1.5px solid #e2e8f0", borderRadius:12, padding:"20px 22px", marginBottom:14 }}>
            <SectionHead icon={MapPin} label="Lokasi Kejadian" color="#0891b2"/>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:14 }}>
              <Field label="Kabupaten / Kota" required>
                <input type="text"
                  value={kabupatenLoading ? "Memuat..." : (lockedKabupaten.name||"—")}
                  disabled
                  style={{ ...inputStyle, background:"#f8fafc", color:kabupatenLoading?"#94a3b8":"#1e293b", cursor:"not-allowed" }}/>
              </Field>
              <Field label="Kecamatan" required>
                <div ref={fieldRefs.kecamatanId}/>
                <div style={{ position:"relative" }}>
                  <span style={{ position:"absolute", left:11, top:"50%", transform:"translateY(-50%)", pointerEvents:"none", color:"#94a3b8" }}><MapPin size={15}/></span>
                  <select name="kecamatanId" value={form.kecamatanId}
                    onChange={e => { handleChange(e); setFieldErrors(p=>({...p,kecamatanId:""})); }}
                    style={{ ...inputStyle, paddingLeft:38, appearance:"none", paddingRight:32, cursor:"pointer" }}>
                    <option value="">Pilih Kecamatan</option>
                    {kecamatan.map(k => <option key={k.kode_kec} value={k.kode_kec}>{k.nama_kecamatan}</option>)}
                  </select>
                  <ChevronDown size={15} style={{ position:"absolute", right:10, top:"50%", transform:"translateY(-50%)", pointerEvents:"none", color:"#94a3b8" }}/>
                </div>
                <FieldError msg={fieldErrors.kecamatanId}/>
              </Field>
              <Field label="Nagari" required>
                <div ref={fieldRefs.nagariId}/>
                <div style={{ position:"relative" }}>
                  <span style={{ position:"absolute", left:11, top:"50%", transform:"translateY(-50%)", pointerEvents:"none", color:"#94a3b8" }}><MapPin size={15}/></span>
                  <select name="nagariId" value={form.nagariId}
                    onChange={e => { handleChange(e); setFieldErrors(p=>({...p,nagariId:""})); }}
                    style={{ ...inputStyle, paddingLeft:38, appearance:"none", paddingRight:32, cursor:"pointer" }}>
                    <option value="">Pilih Nagari</option>
                    {nagari.map(n => <option key={n.kode_nag} value={n.kode_nag}>{n.nama_nagari}</option>)}
                  </select>
                  <ChevronDown size={15} style={{ position:"absolute", right:10, top:"50%", transform:"translateY(-50%)", pointerEvents:"none", color:"#94a3b8" }}/>
                </div>
                <FieldError msg={fieldErrors.nagariId}/>
              </Field>
              <Field label="Alamat Lengkap" hint="(opsional)">
                <InputIcon icon={MapPin}>
                  <input type="text" name="alamat" value={form.alamat} onChange={handleChange}
                    style={inputWithIconStyle} placeholder="Detail alamat kejadian"/>
                </InputIcon>
              </Field>
              <div style={{ gridColumn:"1 / -1" }}>
                <Field label="Pemetaan Lokasi" required hint="(klik peta untuk menetapkan koordinat)">
                  {!mapReady ? (
                    <div style={{ height:300, width:"100%", borderRadius:8, border:"1.5px solid #e2e8f0", background:"#f8fafc", display:"flex", alignItems:"center", justifyContent:"center", color:"#94a3b8", fontSize:13, gap:8 }}>
                      <MapPin size={16}/> Memuat peta wilayah...
                    </div>
                  ) : (
                    <div ref={mapRef} style={{ height:300, width:"100%", borderRadius:8, border:"1.5px solid #e2e8f0", background:"#f1f5f9", position:"relative", zIndex:0 }}/>
                  )}
                  <div style={{ marginTop:8, padding:"10px 12px", background:"#eff6ff", borderRadius:8, border:"1px solid #bfdbfe", fontSize:11.5, color:"#1e40af", lineHeight:1.6 }}>
                    <strong>📍 Cara mengisi koordinat:</strong><br/>
                    • Klik langsung pada peta, <strong>atau</strong><br/>
                    • Isi manual di field Latitude &amp; Longitude<br/>
                    <span style={{ color:"#64748b" }}>* Koordinat diisi otomatis jika nagari memiliki data lokasi</span>
                  </div>
                  <div ref={fieldRefs.koordinat}/>
                  <FieldError msg={fieldErrors.koordinat}/>
                  <div style={{ display:"flex", gap:10, marginTop:8 }}>
                    <div style={{ flex:1 }}>
                      <label style={{ fontSize:11.5, color:"#64748b", marginBottom:3, display:"block" }}>Latitude <span style={{ color:"#ef4444" }}>*</span></label>
                      <input type="number" step="0.000001" value={lat??""}
                        onChange={e => { const n=Number(e.target.value); setLat(e.target.value===""?null:Math.max(-90,Math.min(90,n))); }}
                        style={{ ...inputStyle, fontSize:12 }} placeholder="—"/>
                    </div>
                    <div style={{ flex:1 }}>
                      <label style={{ fontSize:11.5, color:"#64748b", marginBottom:3, display:"block" }}>Longitude <span style={{ color:"#ef4444" }}>*</span></label>
                      <input type="number" step="0.000001" value={lng??""}
                        onChange={e => { const n=Number(e.target.value); setLng(e.target.value===""?null:Math.max(-180,Math.min(180,n))); }}
                        style={{ ...inputStyle, fontSize:12 }} placeholder="—"/>
                    </div>
                    <div style={{ display:"flex", alignItems:"flex-end", paddingBottom:2 }}>
                      <span style={{ fontSize:11.5, padding:"7px 11px", borderRadius:6, whiteSpace:"nowrap", color:lat!=null?"#16a34a":"#94a3b8", background:lat!=null?"#f0fdf4":"#f8fafc", border:`1px solid ${lat!=null?"#bbf7d0":"#e2e8f0"}` }}>
                        {lat!=null?"✓ Titik dipilih":"Belum ada koordinat"}
                      </span>
                    </div>
                  </div>
                </Field>
              </div>
            </div>
          </div>

          {/* SECTION 3: Uraian */}
          <div style={{ background:"#fff", border:"1.5px solid #e2e8f0", borderRadius:12, padding:"20px 22px", marginBottom:14 }}>
            <SectionHead icon={AlignLeft} label="Uraian Laporan" color="#7c3aed"/>
            <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
              <Field label="Deskripsi / Uraian Situasi" required>
                <div ref={fieldRefs.deskripsi}/>
                <textarea name="deskripsi" value={form.deskripsi}
                  onChange={e => { handleChange(e); setFieldErrors(p=>({...p,deskripsi:""})); }}
                  rows={5} style={{ ...inputStyle, resize:"vertical", lineHeight:1.6 }}
                  placeholder="Tuliskan uraian situasi daerah secara jelas dan sistematis..."/>
                <FieldError msg={fieldErrors.deskripsi}/>
              </Field>
              <Field label="Catatan" hint="(opsional)">
                <textarea name="catatan" value={form.catatan} onChange={handleChange} rows={3}
                  style={{ ...inputStyle, resize:"vertical", lineHeight:1.6 }}
                  placeholder="Catatan tambahan jika diperlukan..."/>
              </Field>
            </div>
          </div>

          {/* SECTION 4: File */}
          <div style={{ background:"#fff", border:"1.5px solid #e2e8f0", borderRadius:12, padding:"20px 22px", marginBottom:20 }}>
            <SectionHead icon={FileUp} label="Berkas Pendukung" color="#0891b2"/>
            <div style={{ border:"2px dashed #cbd5e1", borderRadius:8, padding:"20px 16px", textAlign:"center", background:"#f8fafc", position:"relative" }}>
              <FileUp size={24} color="#94a3b8" style={{ marginBottom:8 }}/>
              <div style={{ fontSize:13, color:"#64748b", marginBottom:4 }}>
                Drag &amp; drop atau <span style={{ color:"#1d4ed8", fontWeight:600 }}>pilih file</span>
              </div>
              <div style={{ fontSize:11.5, color:"#94a3b8" }}>JPG, PNG, PDF · Maks {MAX_SIZE_MB}MB per file · Maks {MAX_FILES} file</div>
              <input type="file" multiple accept={ACCEPT_ATTR} onChange={handleFilesChange}
                style={{ position:"absolute", inset:0, opacity:0, cursor:"pointer" }}/>
            </div>
            {files.length>0 && (
              <div style={{ marginTop:10, display:"flex", flexDirection:"column", gap:4 }}>
                {files.map((f,i) => (
                  <div key={i} style={{ display:"flex", alignItems:"center", gap:8, background:"#f1f5f9", borderRadius:6, padding:"6px 10px", fontSize:12.5, color:"#475569" }}>
                    <span style={{ fontSize:15 }}>{getFileIcon(f)}</span>
                    <span style={{ flex:1, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{f.name}</span>
                    <span style={{ color:"#94a3b8", fontSize:11, flexShrink:0 }}>{formatSize(f.size)}</span>
                    <button type="button" onClick={() => removeFile(i)}
                      style={{ background:"none", border:"none", color:"#ef4444", cursor:"pointer", fontSize:16, lineHeight:1, padding:"0 2px" }}>×</button>
                  </div>
                ))}
                <div style={{ fontSize:11.5, color:"#94a3b8", marginTop:2 }}>
                  {files.length} file · {formatSize(files.reduce((a,f)=>a+f.size,0))} total
                </div>
              </div>
            )}
            {thumbs.length>0 && (
              <div style={{ marginTop:10, display:"flex", flexWrap:"wrap", gap:8 }}>
                {thumbs.map((t,i) => (
                  <div key={i} style={{ width:80, height:60, borderRadius:6, overflow:"hidden", border:"1px solid #e2e8f0", background:"#f3f4f6" }}>
                    <Image src={t.url} alt={t.name} width={80} height={60} style={{ objectFit:"cover" }} unoptimized/>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* ACTIONS */}
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", gap:12 }}>
            <button type="button"
              onClick={() => {
                setForm(initialFormState); setFiles([]); setLat(null); setLng(null);
                setErrorMsg(""); setFieldErrors({});
                if (markerRef.current) { try { markerRef.current.remove(); } catch {} markerRef.current=null; }
                if (kabBoundsRef.current && mapInstRef.current) {
                  const b = kabBoundsRef.current;
                  try { mapInstRef.current.fitBounds([[b.lat_min,b.lng_min],[b.lat_max,b.lng_max]], { padding:[30,30], maxZoom:13 }); } catch {}
                }
              }}
              style={{ padding:"10px 20px", borderRadius:8, fontSize:13.5, fontWeight:600, border:"1.5px solid #e2e8f0", background:"#fff", color:"#64748b", cursor:"pointer" }}>
              Reset Form
            </button>
            <button type="submit" disabled={loading}
              style={{
                padding:"10px 28px", borderRadius:8, fontSize:13.5, fontWeight:700,
                background:loading?"#93c5fd":"linear-gradient(135deg,#1e3a8a,#1d4ed8)",
                color:"#fff", border:"none", cursor:loading?"not-allowed":"pointer",
                boxShadow:"0 2px 8px rgba(29,78,216,.3)", display:"flex", alignItems:"center", gap:8,
              }}>
              {loading?"Menyimpan...":editId?"Simpan Perubahan":"Kirim Laporan →"}
            </button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}

export default function Page(props) {
  return <Suspense fallback={null}><TambahSituasiDaerahPageInner {...props}/></Suspense>;
}