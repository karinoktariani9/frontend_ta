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
  Users, User, FileUp, ChevronDown, CheckCircle2,
  FileIcon,
} from "lucide-react";
import api from "@/lib/axios";
import { isPointInFeature, findKabupatenFeature, getFeatureCentroid, getKabupatenCentroid, isPointInKabupaten } from "@/lib/geojsonUtils";

const initialFormState = {
  judul: "",
  date: "",
  alamat: "",
  jenis_potensi_id: "",
  severity: "",
  description: "",
  recommendations: "",
  pihakBerkonflik: "",
  pelapor: "",
  rekomendasiPelapor: "",
  kecamatanId: "",
  nagariId: "",
};

const severityOptions = [
  { label: "Rendah", value: "rendah", color: "#16a34a", bg: "#f0fdf4" },
  { label: "Sedang", value: "sedang", color: "#d97706", bg: "#fffbeb" },
  { label: "Tinggi", value: "tinggi", color: "#dc2626", bg: "#fef2f2" },
];

const ACCEPTED_MIME = [
  "image/jpeg", "image/png",
  "application/pdf",
  "video/mp4", "video/quicktime", "video/x-msvideo",
  "video/x-matroska", "video/webm", "video/3gpp",
];
const ACCEPT_ATTR = ".jpg,.jpeg,.png,.pdf";
const MAX_SIZE_MB  = 2;
const MAX_FILES    = 10;

function getFileIcon(file) {
  if (file.type.startsWith("image/")) return "🖼️";
  if (file.type === "application/pdf")  return "📄";

  return "📎";
}

function formatSize(bytes) {
  if (bytes >= 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  return (bytes / 1024).toFixed(0) + " KB";
}

function Field({ label, required, hint, children }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
      <label style={{ fontSize: 13, fontWeight: 600, color: "#1e293b", display: "flex", alignItems: "center", gap: 4 }}>
        {label}
        {required && <span style={{ color: "#ef4444" }}>*</span>}
        {hint && <span style={{ fontWeight: 400, color: "#94a3b8", fontSize: 12, marginLeft: 2 }}>{hint}</span>}
      </label>
      {children}
    </div>
  );
}

const inputStyle = {
  width: "100%", padding: "10px 12px", fontSize: 13,
  border: "1.5px solid #e2e8f0", borderRadius: 8, outline: "none",
  color: "#1e293b", background: "#fff", transition: "border-color .15s",
};
const inputWithIconStyle = { ...inputStyle, paddingLeft: 38 };

function InputIcon({ icon: Icon, children }) {
  return (
    <div style={{ position: "relative" }}>
      <span style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", pointerEvents: "none", color: "#94a3b8" }}>
        <Icon size={15} />
      </span>
      {children}
    </div>
  );
}

function SectionHead({ icon: Icon, label, color = "#1d4ed8" }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, paddingBottom: 10, borderBottom: "1.5px solid #f1f5f9", marginBottom: 16 }}>
      <span style={{ background: color + "18", borderRadius: 7, padding: 6, display: "flex" }}>
        <Icon size={16} color={color} />
      </span>
      <span style={{ fontSize: 13.5, fontWeight: 700, color: "#1e293b" }}>{label}</span>
    </div>
  );
}

function TambahPotensiKonflikPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [user, setUser]       = useState(null);
  const [form, setForm]       = useState(initialFormState);
  const [editId, setEditId]   = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const [jenisPotensiList, setJenisPotensiList] = useState([]);
  const [kecamatan, setKecamatan]               = useState([]);
  const [nagari, setNagari]                     = useState([]);
  const [lockedKabupaten, setLockedKabupaten]   = useState({ id: "", name: "" });
  const [kabupatenLoading, setKabupatenLoading] = useState(true);

  const [lat, setLat] = useState(null);
  const [lng, setLng] = useState(null);
  const [kabBounds, setKabBounds] = useState(null);
  const kabBoundsRef = useRef(null);
  const [kabGeoJson, setKabGeoJson] = useState(null);
  const kabGeoJsonRef = useRef(null);
  const kabFeatureRef = useRef(null);
  const kabCentroidRef = useRef(null);
  const lockedKabupatanRef = useRef(null);
  const markerKabError = useRef(null);

  useEffect(() => {
    kabBoundsRef.current = kabBounds;
    if (kabBounds && mapInstRef.current) {
      const centerLat = (kabBounds.lat_min + kabBounds.lat_max) / 2;
      const centerLng = (kabBounds.lng_min + kabBounds.lng_max) / 2;
      mapInstRef.current.flyTo([centerLat, centerLng], 13, { duration: 1.2 });

    }
  }, [kabBounds]);
  useEffect(() => { lockedKabupatanRef.current = lockedKabupaten; }, [lockedKabupaten]);
  useEffect(() => { kabGeoJsonRef.current = kabGeoJson; }, [kabGeoJson]);

  const reverseGeocode = async (latVal, lngVal) => {
    try {
      const resp = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${latVal}&lon=${lngVal}&format=json&addressdetails=1&accept-language=id`);
      const data = await resp.json();
          // alamat tidak auto-fill
      const nearResp = await api.get("/api/wilayah/nearest", { params: { lat: latVal, lng: lngVal }, validateStatus: () => true });
      if (nearResp.status >= 200 && nearResp.status < 300 && nearResp.data?.data) {
        const n = nearResp.data.data;
        const kecResp = await api.get(`/api/wilayah/kecamatan?kode_kab=${n.kode_kab}`, { validateStatus: () => true });
        if (kecResp.status >= 200 && kecResp.status < 300) setKecamatan(kecResp.data?.data || []);
        const nagResp = await api.get(`/api/wilayah/nagari?kode_kec=${n.kode_kec}`, { validateStatus: () => true });
        if (nagResp.status >= 200 && nagResp.status < 300) setNagari(nagResp.data?.data || []);
        setForm(prev => ({ ...prev, kecamatanId: n.kode_kec, nagariId: n.kode_nag }));
      }
    } catch(e) {}
  };
  const mapRef       = useRef(null);
  const mapInstRef   = useRef(null);
  const mapInitedRef = useRef(false);
  const markerRef    = useRef(null);
  const errorRef     = useRef(null);
  const topRef       = useRef(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const fieldRefs = {
    recommendations: useRef(null),
    judul:           useRef(null),
    date:            useRef(null),
    jenis_potensi_id:useRef(null),
    severity:        useRef(null),
    kecamatanId:     useRef(null),
    nagariId:        useRef(null),
    koordinat:       useRef(null),
    description:     useRef(null),
    pihakBerkonflik: useRef(null),
  };

  const [files, setFiles]   = useState([]);
  const [thumbs, setThumbs] = useState([]);

  // 1. edit param
  useEffect(() => {
    const q = searchParams?.get("edit");
    setEditId(q ? String(q) : null);
  }, [searchParams]);

  // 2. user
  useEffect(() => {
    let ignore = false;
    (async () => {
      try {
        const res = await api.get("/api/auth/me");
        if (ignore) return;
        const u = res.data.data;
        if (!u || (u.role_type !== "kabkota" && u.role !== "kabkota")) { router.push("/login"); return; }
        if (u.jabatan === "kepala") { router.replace("/potensi-konflik"); return; }
            setUser(u);
            const kodeKab = u.kabupaten?.kode_kab || u.kode_kab || "";
            setLockedKabupaten({
              id:   kodeKab,
              name: u.kabupaten?.nama_kabkota || u.nama_kabkota || u.region || "",
            });
            if (kodeKab) {
              try {
                const gjRes = await fetch("/geojson/sumbar-kabupaten.geojson");
                const gj = await gjRes.json();
                setKabGeoJson(gj);
                const feat = findKabupatenFeature(gj, kodeKab);
                kabFeatureRef.current = feat;
              } catch(e) { console.error("geojson error", e); }
              try {
                const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001";
                const token = localStorage.getItem("token");
                const br = await fetch(`${apiUrl}/api/wilayah/bounds?kode_kab=${kodeKab}`, { headers: { Authorization: `Bearer ${token}` } });
                const bd = await br.json();
                if (bd?.success && bd.data) {
                  const { lat_min, lat_max, lng_min, lng_max } = bd.data;
                  setKabBounds(bd.data);
                  kabCentroidRef.current = [(lat_min + lat_max) / 2, (lng_min + lng_max) / 2];
                  if (mapInstRef.current) {
                    mapInstRef.current.fitBounds([[lat_min, lng_min],[lat_max, lng_max]], { padding: [30, 30], maxZoom: 13 });
                  }
                }
              } catch(e) { console.error("bounds error", e); }
            }
          } catch(e) {}
          finally { if (!ignore) setKabupatenLoading(false); }
        })();
    return () => { ignore = true; };
  }, [router]);

  // 3. jenis potensi
  useEffect(() => {
    let ignore = false;
    (async () => {
      try {
        const res = await api.get("/api/categories");
        if (ignore) return;
        const data = res.data.data || res.data;
        const allCat = Array.isArray(data) ? data : [];
        setJenisPotensiList(allCat.filter(c => c.jenis_kategori === "potensi_konflik"));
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
        const data = res.data.data || res.data;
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
        const data = res.data.data || res.data;
        setNagari(Array.isArray(data) ? data : []);
      } catch {}
    })();
    return () => { ignore = true; };
  }, [form.kecamatanId]);

  // 6. load edit data
  useEffect(() => {
    if (!editId) return;
    let ignore = false;
    (async () => {
      try {
        setLoading(true);
        const resp = await api.get(`/api/laporan-pk/${editId}`);
        if (ignore) return;
        const row = resp.data.data;
        setForm(p => ({
          ...p,
          judul:            row.judul             || "",
          date:             row.tanggal ? String(row.tanggal).slice(0, 10) : "",
          severity:         row.kerawanan          || "",
          description:      row.kronologis         || "",
          recommendations:  row.upaya_penyelesaian || "",
          pihakBerkonflik:  row.pihak_berkonflik   || "",
          pelapor:          row.pelapor            || "",
          rekomendasiPelapor: row.rekomendasi_pelapor || "",
          alamat:           row.alamat_lengkap     || "",
          kecamatanId:      row.kode_kec  ? String(row.kode_kec).trim()  : "",
          nagariId:         row.kode_nag  ? String(row.kode_nag).trim()  : "",
          jenis_potensi_id: row.jenis_potensi_id ? String(row.jenis_potensi_id).trim() : "",
        }));
        if (row.latitude  != null) setLat(Number(row.latitude));
        if (row.longitude != null) setLng(Number(row.longitude));
      } catch {
        showError("Gagal memuat data edit.");
      } finally {
        if (!ignore) setLoading(false);
      }
    })();
    return () => { ignore = true; };
  }, [editId]);

  // 7. Leaflet init
  useEffect(() => {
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
            const map = L.map(el, { zoomControl: true, attributionControl: false });
            mapInstRef.current = map;
            const b0 = kabBoundsRef.current;
            if (b0) {
              map.fitBounds([[b0.lat_min, b0.lng_min],[b0.lat_max, b0.lng_max]], { padding: [30,30], maxZoom: 13 });
              map.setMaxBounds([[b0.lat_min-0.05, b0.lng_min-0.05],[b0.lat_max+0.05, b0.lng_max+0.05]]);
              map.setMinZoom(10);
            } else {
              map.setView([-0.7399, 100.8], 8);
            }
                L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19 }).addTo(map);
            setTimeout(() => { try { map.invalidateSize(false); } catch {} }, 200);
            // Auto zoom via fitBounds sudah dilakukan saat bounds dimuat
            const setMarker = (ll) => {
              if (markerRef.current) { markerRef.current.setLatLng(ll); return; }
              const m = L.circleMarker(ll, { radius: 8, color: "#1d4ed8", weight: 2, fillColor: "#3b82f6", fillOpacity: 0.85 });
              m.addTo(map); markerRef.current = m;
            };
                map.on("click", async (e) => {

              const b = kabBoundsRef.current;
              const { lat: rawLat, lng: rawLng } = e.latlng;
              // Validasi dulu dengan koordinat asli
              const kodeKabCheck = lockedKabupatanRef.current?.id;
              if (kodeKabCheck) {
                const b = kabBoundsRef.current;
                if (b) {
                  const isInside = rawLat >= b.lat_min && rawLat <= b.lat_max && rawLng >= b.lng_min && rawLng <= b.lng_max;
                  if (!isInside) {
                    markerKabError.current = `Lokasi berada di luar wilayah Anda (${lockedKabupatanRef.current?.name}). Silakan pilih lokasi yang benar.`;
                    setFieldErrors(p => ({ ...p, koordinat: markerKabError.current }));
                    return;
                  } else {
                    markerKabError.current = null;
                    setFieldErrors(p => ({ ...p, koordinat: undefined }));
                  }
                }
              }
              // Pasang marker hanya jika valid
              setLat(rawLat); setLng(rawLng); setMarker({ lat: rawLat, lng: rawLng }); reverseGeocode(rawLat, rawLng);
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
    return () => { destroyed = true; try { mapInstRef.current?.remove(); } catch {} };
  }, []);

  // 8. auto-center & marker saat lat/lng berubah
  useEffect(() => {
    if (!mapInstRef.current || lat == null || lng == null) return;
    try {
      const ll = [Number(lat), Number(lng)];
      if (markerRef.current) {
        markerRef.current.setLatLng(ll);
        mapInstRef.current.flyTo(ll, 13, { duration: 1 });
      } else {
        import("leaflet").then(mod => {
          const L = mod?.default || mod;
          const m = L.circleMarker(ll, { radius: 8, color: "#1d4ed8", weight: 2, fillColor: "#3b82f6", fillOpacity: 0.85 });
          m.addTo(mapInstRef.current);
          markerRef.current = m;
          mapInstRef.current.flyTo(ll, 13, { duration: 1 });
        }).catch(() => {});
      }
    } catch {}
  }, [lat, lng]);

  // thumbs
  useEffect(() => {
    const urls = Array.from(files || [])
      .filter(f => f.type.startsWith("image/"))
      .map(f => ({ name: f.name, url: URL.createObjectURL(f) }));
    setThumbs(urls);
    return () => { urls.forEach(u => { try { URL.revokeObjectURL(u.url); } catch {} }); };
  }, [files]);

  const FieldError = ({ msg }) => msg ? (
    <div style={{ color: "#ef4444", fontSize: 11.5, marginTop: 4, display: "flex", alignItems: "center", gap: 4 }}>
      <span>⚠</span><span>{msg}</span>
    </div>
  ) : null;

  const showError = (msg) => {
    setErrorMsg(msg);
    setTimeout(() => {
      errorRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 50);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));

    if (name === "nagariId" && value) {
      const selected = nagari.find(n => String(n.kode_nag).trim() === String(value).trim());
      if (selected && selected.latitude != null && selected.longitude != null) {
        setLat(Number(selected.latitude));
        setLng(Number(selected.longitude));
      }
    }

    if (name === "kecamatanId") {
      setForm(prev => ({ ...prev, kecamatanId: value, nagariId: "" }));
      setLat(null);
      setLng(null);
      if (markerRef.current) {
        try { markerRef.current.remove(); } catch {}
        markerRef.current = null;
      }
    }
  };

  const handleFilesChange = (e) => {
    const MAX_SIZE = MAX_SIZE_MB * 1024 * 1024;
    const chosen   = Array.from(e?.target?.files || []);
    const accepted = [], rejected = [];
    for (const f of chosen) {
      if (ACCEPTED_MIME.includes(f.type) && f.size <= MAX_SIZE) accepted.push(f);
      else rejected.push(f.name + (f.size > MAX_SIZE ? ` (>${MAX_SIZE_MB}MB)` : ` (${f.type || "tipe tidak dikenal"})`));
    }
    const limited = accepted.slice(0, MAX_FILES);
    setFiles(prev => [...prev, ...limited].slice(0, MAX_FILES));
    if (rejected.length) {
      showError(`File ditolak: ${rejected.join(", ")}. Format yang diterima: JPG, PNG, PDF, MP4, MOV, AVI, MKV, WebM, 3GP. Maks ${MAX_SIZE_MB}MB per file.`);
    }
    e.target.value = "";
  };

  const removeFile = (index) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (form.date) {
      const today = new Date();
      today.setHours(23, 59, 59, 999);
      const selected = new Date(form.date + "T00:00:00");
      if (selected > today) {
        showError("Tanggal kejadian tidak valid. Pastikan tanggal yang diisi bukan tanggal yang akan datang.");
        return;
      }
    }

    const errs = {};
    if (!form.judul)            errs.judul = "Objek Konflik wajib diisi.";
    if (!form.kecamatanId)      errs.kecamatanId = "Kecamatan wajib dipilih.";
    if (!form.date)             errs.date = "Tanggal Kejadian wajib diisi.";
    if (!form.jenis_potensi_id) errs.jenis_potensi_id = "Jenis Potensi wajib dipilih.";
    if (!form.severity)         errs.severity = "Tingkat Kerawanan wajib dipilih.";
    if (!form.description)      errs.description = "Kronologi Singkat wajib diisi.";
    if (!form.pihakBerkonflik)  errs.pihakBerkonflik = "Pihak yang Berkonflik wajib diisi.";
    if (lat == null || lng == null) errs.koordinat = "Koordinat wajib diisi — klik peta atau isi manual.";
    if (lat != null && lng != null && markerKabError.current) {
      errs.koordinat = markerKabError.current;
    }
    if (!form.nagariId)         errs.nagariId = "Nagari wajib dipilih.";
        if (!form.recommendations)  errs.recommendations = "Upaya Penyelesaian wajib diisi.";
    if (!form.pelapor)          errs.pelapor = "Pelapor wajib diisi.";
    if (!form.rekomendasiPelapor) errs.rekomendasiPelapor = "Rekomendasi Pelapor wajib diisi.";
    if (lat == null || lng == null) errs.koordinat = "Koordinat wajib diisi — klik peta atau isi manual.";
    if (lat != null && lng != null && kabBounds) {
      if (lat < kabBounds.lat_min || lat > kabBounds.lat_max || lng < kabBounds.lng_min || lng > kabBounds.lng_max) {
        errs.koordinat = "Titik koordinat harus berada dalam wilayah kabupaten/kota Anda.";
      }
    }
    if (Object.keys(errs).length) {
      setFieldErrors(errs);
      const fieldOrder = ["judul","date","jenis_potensi_id","severity","kecamatanId","nagariId","koordinat","description","pihakBerkonflik","recommendations"];
      const firstKey = fieldOrder.find(k => errs[k]);
      setTimeout(() => {
        if (firstKey) fieldRefs[firstKey]?.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 50);
      return;
    }
    setFieldErrors({});

    setLoading(true);
    try {
      const selectedJenis = jenisPotensiList.find(j => j.jenis_potensi_id === form.jenis_potensi_id || j.category_id === form.jenis_potensi_id);
      const payload = {
        judul_laporan:      form.judul,
        tanggal:            form.date,
        jenis_potensi:      selectedJenis?.nama_potensi || selectedJenis?.nama_kategori || "",
        jenis_potensi_id:   form.jenis_potensi_id || null,
        kerawanan:          form.severity,
        kronologis:         form.description,
        pihak_berkonflik:   form.pihakBerkonflik,
        upaya_penyelesaian: form.recommendations || '',
        pelapor:            form.pelapor          || null,
        rekomendasi_pelapor: form.rekomendasiPelapor || null,
        kode_nag:           form.nagariId,
        kode_kec:           form.kecamatanId      || null,
        kode_kab:           lockedKabupaten.id    || null,
        alamat_lengkap:     form.alamat           || null,
        latitude:           Number(lat),
        longitude:          Number(lng),
      };
      const isEdit = !!editId;
      const resp = isEdit
        ? await api.put(`/api/laporan-pk/${editId}`, payload)
        : await api.post("/api/laporan-pk", payload);
      const savedId = isEdit ? editId : (resp.data?.data?.laporan_id || resp.data?.data?.id);
      if (savedId && files.length) {
        try {
          const fd = new FormData();
          files.forEach(f => fd.append("files", f));
          await api.post(`/api/laporan-pk/${savedId}/files`, fd, {
            headers: { "Content-Type": "multipart/form-data" },
            timeout: 5 * 60 * 1000,
          });
        } catch (e) { console.warn("Upload file gagal:", e?.message); }
      }
      setSubmitted(true);
      setFieldErrors({});
      setTimeout(() => { topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }, 50);
      setErrorMsg("");
      setFiles([]);
      if (isEdit) {
        setTimeout(() => router.push(`/potensi-konflik/${editId}`), 1200);
      } else {
            setTimeout(() => router.push("/potensi-konflik?tab=all"), 1500);
      }
    } catch (err) {
      const msg = err?.response?.data?.message || err?.response?.data?.error || err?.message || "Gagal menyimpan laporan.";
      showError(msg);
    } finally {
      setLoading(false);
    }
  };

  const navItems = [
    { label: "Dashboard",       icon: Home,      href: "/dashboard" },
    { label: "Potensi Konflik", icon: FileText,  active: true, href: "/potensi-konflik" },
    { label: "Akun",            icon: UserRound, href: "/akun" },
    { label: "Ganti Password",  icon: KeyRound,  href: "/ganti-password" },
    { label: "Keluar",          icon: LogOut,    onClick: () => { document.dispatchEvent(new CustomEvent("sitimdu:logout")); } },
  ];

  return (
    <DashboardLayout
      logoSrc="/logo-sumbar.png"
      logoAlt="Logo Sumatera Barat"
      organization="Badan Kesbangpol"
      subOrganization="Provinsi Sumatera Barat"
      navItems={navItems}
      userName={user?.nama || user?.name || "Pengguna"}
      userRegion={user?.kabupaten?.nama_kabkota || user?.nama_kabkota || ""}
      headerTitle={editId ? "Edit Laporan Potensi Konflik" : "Tambah Laporan Potensi Konflik"}
    >
      <div style={{ maxWidth: 960, margin: "0 auto" }}>
        <Link href="/potensi-konflik" style={{
          display: "inline-flex", alignItems: "center", gap: 6,
          background: "#fff", border: "1.5px solid #e2e8f0", borderRadius: 20,
          padding: "7px 14px", color: "#1e3a8a", fontWeight: 600, fontSize: 13,
          textDecoration: "none", marginBottom: 16, boxShadow: "0 1px 3px rgba(0,0,0,.07)",
        }}>
          <ArrowLeft size={15} /> Kembali
        </Link>

        <div style={{
          background: "linear-gradient(135deg, #1e3a8a 0%, #1d4ed8 100%)",
          borderRadius: 12, padding: "20px 24px", marginBottom: 20,
          display: "flex", alignItems: "center", gap: 14,
        }}>
          <div style={{
            background: "rgba(255,255,255,.15)", borderRadius: 10,
            width: 44, height: 44, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
          }}>
            <AlertTriangle size={22} color="#fff" />
          </div>
          <div>
            <div style={{ color: "#bfdbfe", fontSize: 12, fontWeight: 500, marginBottom: 2 }}>
              {editId ? "Mode Edit" : "Laporan Baru"} · Kesbangpol {lockedKabupaten.name || "..."}
            </div>
            <div style={{ color: "#fff", fontSize: 17, fontWeight: 700 }}>
              {editId ? "Edit Laporan Potensi Konflik" : "Form Pelaporan Potensi Konflik"}
            </div>
          </div>
        </div>

        {submitted && (
          <div style={{
            background: "#f0fdf4", border: "1.5px solid #bbf7d0", borderRadius: 10,
            padding: "14px 18px", marginBottom: 16,
            display: "flex", alignItems: "center", gap: 10, color: "#16a34a",
          }}>
            <CheckCircle2 size={18} />
            <span style={{ fontWeight: 600, fontSize: 13.5 }}>
              {editId ? "Laporan berhasil diperbarui." : "Laporan berhasil dikirim dan akan diteruskan ke Kepala untuk disetujui."}
            </span>
          </div>
        )}

        <div ref={topRef} style={{}} />
        {errorMsg && (
          <div ref={errorRef} style={{
            background: "#fef2f2", border: "1.5px solid #fecaca", borderRadius: 10,
            padding: "12px 16px", marginBottom: 16, color: "#dc2626",
            fontSize: 13, display: "flex", alignItems: "flex-start", gap: 8,
          }}>
            <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>

          {/* SECTION 1: Informasi Dasar */}
          <div style={{ background: "#fff", border: "1.5px solid #e2e8f0", borderRadius: 12, padding: "20px 22px", marginBottom: 14 }}>
            <SectionHead icon={FileText} label="Informasi Dasar" />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
              <div style={{ gridColumn: "1 / -1" }}>
                <Field label="Objek Konflik" required>
                  <InputIcon icon={AlertTriangle}>
                    <div ref={fieldRefs.judul} />
                    <input type="text" name="judul" value={form.judul} onChange={e=>{handleChange(e);setFieldErrors(p=>({...p,judul:""}));}}
                      style={inputWithIconStyle} placeholder="Contoh: Konflik lahan antara warga Nagari X dan Nagari Y" />
                  </InputIcon>
                  <FieldError msg={fieldErrors.judul} />
                </Field>
              </div>
              <Field label="Tanggal Kejadian" required>
                <InputIcon icon={CalendarDays}>
                  <div ref={fieldRefs.date} />
                  <input type="date" name="date" value={form.date} onChange={e=>{handleChange(e);setFieldErrors(p=>({...p,date:""}));}}
                    style={inputWithIconStyle}
                    max={new Date().toISOString().split("T")[0]} />
                </InputIcon>
                <FieldError msg={fieldErrors.date} />
              </Field>
              <Field label="Jenis Potensi" required>
                <div style={{ position: "relative" }}>
                  <div ref={fieldRefs.jenis_potensi_id} />
                  <select name="jenis_potensi_id" value={form.jenis_potensi_id} onChange={e=>{handleChange(e);setFieldErrors(p=>({...p,jenis_potensi_id:""}));}}
                    style={{ ...inputStyle, appearance: "none", paddingRight: 32, cursor: "pointer" }}>
                    <option value="">Pilih Jenis Potensi</option>
                    {jenisPotensiList.map(j => (
                      <option key={j.jenis_potensi_id || j.category_id} value={j.jenis_potensi_id || j.category_id}>
                        {j.nama_potensi || j.nama_kategori}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={15} style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", pointerEvents: "none", color: "#94a3b8" }} />
                </div>
                <FieldError msg={fieldErrors.jenis_potensi_id} />
              </Field>
              <div style={{ gridColumn: "1 / -1" }}>
                <Field label="Tingkat Kerawanan" required>
                  <div style={{ display: "flex", gap: 10 }}>
                    <div ref={fieldRefs.severity} />
                  {severityOptions.map(s => (
                      <button key={s.value} type="button"
                        onClick={() => { setForm(p => ({ ...p, severity: s.value })); setFieldErrors(p=>({...p,severity:""})); }}
                        style={{
                          flex: 1, padding: "10px 12px", borderRadius: 8,
                          fontSize: 13, fontWeight: 600, cursor: "pointer", transition: "all .15s",
                          border: form.severity === s.value ? `2px solid ${s.color}` : "1.5px solid #e2e8f0",
                          background: form.severity === s.value ? s.bg : "#fafafa",
                          color: form.severity === s.value ? s.color : "#64748b",
                        }}>
                        {s.label}
                      </button>
                    ))}
                  </div>
                  <FieldError msg={fieldErrors.severity} />
                </Field>
              </div>
            </div>
          </div>

          {/* SECTION 2: Lokasi */}
          <div style={{ background: "#fff", border: "1.5px solid #e2e8f0", borderRadius: 12, padding: "20px 22px", marginBottom: 14 }}>
            <SectionHead icon={MapPin} label="Lokasi Kejadian" color="#0891b2" />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
              <Field label="Kabupaten / Kota" required>
                <input type="text"
                  value={kabupatenLoading ? "Memuat..." : (lockedKabupaten.name || "—")}
                  disabled
                  style={{ ...inputStyle, background: "#f8fafc", color: kabupatenLoading ? "#94a3b8" : "#1e293b", cursor: "not-allowed" }}
                />
              </Field>
              <Field label="Kecamatan" required>
                <div ref={fieldRefs.kecamatanId} />
                <div style={{ position: "relative" }}>
                  <span style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", pointerEvents: "none", color: "#94a3b8" }}><MapPin size={15} /></span>
                  <select name="kecamatanId" value={form.kecamatanId} onChange={e=>{handleChange(e);setFieldErrors(p=>({...p,kecamatanId:""}));}}
                    style={{ ...inputStyle, paddingLeft: 38, appearance: "none", paddingRight: 32, cursor: "pointer" }}>
                    <option value="">Pilih Kecamatan</option>
                    {kecamatan.map(k => <option key={k.kode_kec} value={k.kode_kec}>{k.nama_kecamatan}</option>)}
                  </select>
                  <ChevronDown size={15} style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", pointerEvents: "none", color: "#94a3b8" }} />
                </div>
                <FieldError msg={fieldErrors.kecamatanId} />
              </Field>
              <Field label="Nagari" required>
                <div style={{ position: "relative" }}>
                  <span style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", pointerEvents: "none", color: "#94a3b8" }}><MapPin size={15} /></span>
                  <div ref={fieldRefs.nagariId} />
                  <select name="nagariId" value={form.nagariId} onChange={e=>{handleChange(e);setFieldErrors(p=>({...p,nagariId:""}));}}
                    style={{ ...inputStyle, paddingLeft: 38, appearance: "none", paddingRight: 32, cursor: "pointer" }}>
                    <option value="">Pilih Nagari</option>
                    {nagari.map(n => <option key={n.kode_nag} value={n.kode_nag}>{n.nama_nagari}</option>)}
                  </select>
                  <ChevronDown size={15} style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", pointerEvents: "none", color: "#94a3b8" }} />
                </div>
                <FieldError msg={fieldErrors.nagariId} />
              </Field>
              <Field label="Alamat Lengkap" hint="(opsional)">
                <InputIcon icon={MapPin}>
                  <input type="text" name="alamat" value={form.alamat} onChange={handleChange}
                    style={inputWithIconStyle} placeholder="Detail alamat kejadian" />
                </InputIcon>
              </Field>
              <div style={{ gridColumn: "1 / -1" }}>
                <Field label="Pemetaan Lokasi" required hint="(klik peta untuk menetapkan koordinat)">
                  <div ref={mapRef} style={{
                    height: 300, width: "100%", borderRadius: 8,
                    border: "1.5px solid #e2e8f0", background: "#f1f5f9",
                    position: "relative", zIndex: 0,
                  }} />
                  {/* Keterangan koordinat */}
                  <div style={{ marginTop: 8, marginBottom: 6, padding: "10px 12px", background: "#eff6ff", borderRadius: 8, border: "1px solid #bfdbfe", fontSize: 11.5, color: "#1e40af", lineHeight: 1.6 }}>
                    <strong>📍 Cara mengisi koordinat:</strong><br/>
                    • Klik langsung pada peta di atas, <strong>atau</strong><br/>
                    • Isi manual di field Latitude &amp; Longitude, <strong>atau</strong><br/>
                    • Buka <a href="https://maps.google.com" target="_blank" rel="noreferrer" style={{ color: "#2563eb", fontWeight: 600 }}>Google Maps</a>, klik kanan lokasi → salin koordinat<br/>
                    <span style={{ color: "#64748b" }}>* Koordinat diisi otomatis jika nagari memiliki data lokasi</span>
                  </div>
                  {/* Warning jika lat/lng berbeda dari koordinat nagari */}
                  {(() => {
                    if (!form.nagariId || lat == null || lng == null) return null;
                    const selectedNagari = nagari.find(n => String(n.kode_nag).trim() === String(form.nagariId).trim());
                    if (!selectedNagari || selectedNagari.latitude == null) return null;
                    const diff = Math.abs(Number(selectedNagari.latitude) - lat) + Math.abs(Number(selectedNagari.longitude) - lng);
                    if (diff < 0.1) return null;
                    return (
                      <div style={{ marginBottom: 6, padding: "9px 12px", background: "#fffbeb", borderRadius: 8, border: "1px solid #fcd34d", fontSize: 11.5, color: "#92400e" }}>
                        ⚠️ <strong>Koordinat berbeda</strong> dari data nagari <em>{selectedNagari.nama_nagari}</em> (lat: {Number(selectedNagari.latitude).toFixed(6)}, lng: {Number(selectedNagari.longitude).toFixed(6)}). Pastikan koordinat yang diisi sudah benar.
                      </div>
                    );
                  })()}
                  <div ref={fieldRefs.koordinat} />
                  <FieldError msg={fieldErrors.koordinat} />
                  <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
                    <div style={{ flex: 1 }}>
                      <label style={{ fontSize: 11.5, color: "#64748b", marginBottom: 3, display: "block" }}>Latitude <span style={{color:"#ef4444"}}>*</span></label>
                      <input type="number" step="0.000001" value={lat ?? ""}
                        onChange={e => { const n = Number(e.target.value); setLat(e.target.value === "" ? null : Math.max(-90, Math.min(90, n))); }}
                        style={{ ...inputStyle, fontSize: 12 }} placeholder="—" />
                    </div>
                    <div style={{ flex: 1 }}>
                      <label style={{ fontSize: 11.5, color: "#64748b", marginBottom: 3, display: "block" }}>Longitude <span style={{color:"#ef4444"}}>*</span></label>
                      <input type="number" step="0.000001" value={lng ?? ""}
                        onChange={e => { const n = Number(e.target.value); setLng(e.target.value === "" ? null : Math.max(-180, Math.min(180, n))); }}
                        style={{ ...inputStyle, fontSize: 12 }} placeholder="—" />
                    </div>
                    <div style={{ display: "flex", alignItems: "flex-end", paddingBottom: 2 }}>
                      <span style={{
                        fontSize: 11.5, padding: "7px 11px", borderRadius: 6, whiteSpace: "nowrap",
                        color: lat != null ? "#16a34a" : "#94a3b8",
                        background: lat != null ? "#f0fdf4" : "#f8fafc",
                        border: `1px solid ${lat != null ? "#bbf7d0" : "#e2e8f0"}`,
                      }}>
                        {lat != null ? "✓ Titik dipilih" : "Belum ada koordinat"}
                      </span>
                    </div>
                  </div>
                </Field>
              </div>
            </div>
          </div>

          {/* SECTION 3: Detail Kejadian */}
          <div style={{ background: "#fff", border: "1.5px solid #e2e8f0", borderRadius: 12, padding: "20px 22px", marginBottom: 14 }}>
            <SectionHead icon={FileText} label="Detail Kejadian" color="#7c3aed" />
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <Field label="Kronologi Kejadian" required>
                <div ref={fieldRefs.description} />
                <textarea name="description" value={form.description} onChange={e=>{handleChange(e);setFieldErrors(p=>({...p,description:""}));}} rows={5}
                  style={{ ...inputStyle, resize: "vertical", lineHeight: 1.6 }}
                  placeholder="Tuliskan kronologi singkat kejadian secara jelas dan sistematis..." />
                <FieldError msg={fieldErrors.description} />
              </Field>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                <Field label="Pihak yang Berkonflik" required>
                  <div ref={fieldRefs.pihakBerkonflik} />
                  <InputIcon icon={Users}>
                    <input type="text" name="pihakBerkonflik" value={form.pihakBerkonflik} onChange={e=>{handleChange(e);setFieldErrors(p=>({...p,pihakBerkonflik:""}));}}
                      style={inputWithIconStyle} placeholder="Contoh: Kelompok A vs Kelompok B" />
                  </InputIcon>
                  <FieldError msg={fieldErrors.pihakBerkonflik} />
                </Field>
                <Field label="Rekomendasi Pelapor" required>
          <textarea name="rekomendasiPelapor" value={form.rekomendasiPelapor} onChange={handleChange}
            style={{width:"100%",minHeight:80,padding:"10px 12px",borderRadius:8,border:"1.5px solid #e2e8f0",fontSize:13,fontFamily:"inherit",resize:"vertical",outline:"none",color:"#0f172a",background:"#fff"}}
            placeholder="Tuliskan rekomendasi dari pelapor" />
        </Field>
        <Field label="Pelapor" required>
                  <InputIcon icon={User}>
                    <input type="text" name="pelapor" value={form.pelapor} onChange={handleChange}
                      style={inputWithIconStyle} placeholder="Nama pelapor" />
                  </InputIcon>
                </Field>
              </div>
              <Field label="Upaya Penyelesaian" required>
                <div ref={fieldRefs.recommendations} />
                <textarea name="recommendations" value={form.recommendations} onChange={handleChange} rows={4}
                  style={{ ...inputStyle, resize: "vertical", lineHeight: 1.6 }}
                  placeholder="Upaya penyelesaian yang sudah atau sedang dilakukan..." />
              </Field>
            </div>
          </div>

          {/* SECTION 4: File Pendukung */}
          <div style={{ background: "#fff", border: "1.5px solid #e2e8f0", borderRadius: 12, padding: "20px 22px", marginBottom: 20 }}>
            <SectionHead icon={FileUp} label="Berkas Pendukung" color="#0891b2" />
            <div style={{
              border: "2px dashed #cbd5e1", borderRadius: 8, padding: "20px 16px",
              textAlign: "center", background: "#f8fafc", position: "relative",
            }}>
              <FileUp size={24} color="#94a3b8" style={{ marginBottom: 8 }} />
              <div style={{ fontSize: 13, color: "#64748b", marginBottom: 4 }}>
                Drag &amp; drop atau <span style={{ color: "#1d4ed8", fontWeight: 600 }}>pilih file</span>
              </div>
              <div style={{ fontSize: 11.5, color: "#94a3b8" }}>
                JPG, PNG, PDF, MP4, MOV, AVI, MKV, WebM · Maks {MAX_SIZE_MB}MB per file
              </div>
              <input type="file" multiple accept={ACCEPT_ATTR} onChange={handleFilesChange}
                style={{ position: "absolute", inset: 0, opacity: 0, cursor: "pointer" }} />
            </div>
            {files.length > 0 && (
              <div style={{ marginTop: 10, display: "flex", flexDirection: "column", gap: 4 }}>
                {files.map((f, i) => (
                  <div key={i} style={{
                    display: "flex", alignItems: "center", gap: 8,
                    background: "#f1f5f9", borderRadius: 6, padding: "6px 10px",
                    fontSize: 12.5, color: "#475569",
                  }}>
                    <span style={{ fontSize: 15 }}>{getFileIcon(f)}</span>
                    <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{f.name}</span>
                    <span style={{ color: "#94a3b8", fontSize: 11, flexShrink: 0 }}>{formatSize(f.size)}</span>
                    <button type="button" onClick={() => removeFile(i)}
                      style={{ background: "none", border: "none", color: "#ef4444", cursor: "pointer", fontSize: 16, lineHeight: 1, padding: "0 2px", flexShrink: 0 }}
                      title="Hapus file">×</button>
                  </div>
                ))}
                <div style={{ fontSize: 11.5, color: "#94a3b8", marginTop: 2 }}>
                  {files.length} file dipilih · {formatSize(files.reduce((a, f) => a + f.size, 0))} total
                </div>
              </div>
            )}
            {thumbs.length > 0 && (
              <div style={{ marginTop: 10, display: "flex", flexWrap: "wrap", gap: 8 }}>
                {thumbs.map((t, i) => (
                  <div key={i} style={{ width: 80, height: 60, borderRadius: 6, overflow: "hidden", border: "1px solid #e2e8f0", background: "#f3f4f6" }}>
                    <Image src={t.url} alt={t.name} width={80} height={60} style={{ objectFit: "cover" }} unoptimized />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* ACTIONS */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
            <button type="button"
              onClick={() => { setForm(initialFormState); setFiles([]); setLat(null); setLng(null); setErrorMsg(""); }}
              style={{ padding: "10px 20px", borderRadius: 8, fontSize: 13.5, fontWeight: 600, border: "1.5px solid #e2e8f0", background: "#fff", color: "#64748b", cursor: "pointer" }}>
              Reset Form
            </button>
            <button type="submit" disabled={loading}
              style={{
                padding: "10px 28px", borderRadius: 8, fontSize: 13.5, fontWeight: 700,
                background: loading ? "#93c5fd" : "linear-gradient(135deg, #1e3a8a, #1d4ed8)",
                color: "#fff", border: "none", cursor: loading ? "not-allowed" : "pointer",
                boxShadow: "0 2px 8px rgba(29,78,216,.3)", display: "flex", alignItems: "center", gap: 8,
              }}>
              {loading ? "Menyimpan..." : editId ? "Simpan Perubahan" : "Kirim Laporan →"}
            </button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}
export default function Page(props) { return <Suspense><TambahPotensiKonflikPageInner {...props} /></Suspense>; }
