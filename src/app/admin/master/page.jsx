"use client";
import { useEffect, useMemo } from "react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import api from "@/lib/axios";
import DashboardLayout from "@/app/(dashboard)/components/DashboardLayout";
import {
  Home, Map as MapIcon, FileText, Users2, UserRound,
  KeyRound, AlertTriangle, LogOut, MapPin, Tag, ChevronRight, Database,
} from "lucide-react";

const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
  .ms-wrap { font-family:'Plus Jakarta Sans',sans-serif; padding-bottom:32px; }

  .ms-grid { display:grid; grid-template-columns:repeat(2,1fr); gap:16px; }
  @media(max-width:640px){ .ms-grid { grid-template-columns:1fr; } }

  .ms-card { background:#fff; border:1.5px solid #e2e8f0; border-radius:16px;
    padding:24px; cursor:pointer; position:relative; overflow:hidden;
    transition:all .2s cubic-bezier(.4,0,.2,1); box-shadow:0 2px 8px rgba(0,0,0,.04); }
  .ms-card:hover { border-color:#233897; box-shadow:0 8px 32px rgba(35,56,151,.12); transform:translateY(-3px); }
  .ms-card:hover .ms-card-arrow { opacity:1; transform:translateX(0); }
  .ms-card:hover .ms-card-bg { opacity:1; }
  .ms-card:active { transform:translateY(-1px); }

  .ms-card-bg { position:absolute; top:-30px; right:-30px; width:140px; height:140px;
    border-radius:50%; opacity:0; transition:opacity .2s; pointer-events:none; }

  .ms-card-icon { width:52px; height:52px; border-radius:14px; display:flex; align-items:center;
    justify-content:center; margin-bottom:16px; }

  .ms-card-title { font-size:16px; font-weight:800; color:#0f172a; margin:0 0 6px; }
  .ms-card-desc  { font-size:13px; color:#64748b; margin:0 0 20px; line-height:1.6; }

  .ms-card-meta { display:flex; align-items:center; }
  .ms-card-chip { font-size:11px; font-weight:700; padding:4px 12px; border-radius:20px; }
  .ms-card-arrow { display:flex; align-items:center; gap:4px; font-size:12px; font-weight:700;
    margin-left:auto; opacity:0; transform:translateX(-6px); transition:all .2s; }
`;

export default function KelolaMasterPage() {
  const router = useRouter();
  const [userName,   setUserName]   = useState("Admin");
  const [userRegion, setUserRegion] = useState("Provinsi Sumatera Barat");

  const navItems = useMemo(() => ([
    { label:"Dashboard",          icon:Home,      href:"/dashboard-admin" },
    { label:"Persebaran Data",    icon:MapIcon,   href:"/admin/pemetaan" },
    { label:"Laporan",            icon:FileText,  href:"/admin/laporan" },
    { label:"Kelola Data Master", icon:Database,  href:"/admin/master", active:true },
{ label:"Kelola Pengguna",    icon:Users2,    href:"/admin/kelola-pengguna" },
    { label:"Akun",               icon:UserRound, href:"/akun" },
    { label:"Ganti Password",     icon:KeyRound,  href:"/ganti-password" },
    { label:"Keluar",             icon:LogOut,    onClick: () => { localStorage.removeItem("token"); localStorage.removeItem("user"); document.cookie = "token=; Path=/; Max-Age=0"; window.location.href = "/login?loggedout=1"; } },
  ]), []);

  useEffect(() => {
    api.get("/api/auth/me", { validateStatus:()=>true }).then((me) => {
            const u = me.data?.data || null; if (u?.role !== 'admin') { router.push('/login'); return; } if (me.status === 401) { router.push('/login'); return; }
      setUserName(u.nama || u.name || "Admin");
      setUserRegion(u.region || "Provinsi Sumatera Barat");
    });
  }, [router]);

  const CARDS = [
    {
      key: "wilayah",
      href: "/admin/lokasi",
      icon: MapPin,
      iconBg: "#eff6ff",
      iconColor: "#3b82f6",
      bgColor: "rgba(59,130,246,.06)",
      accentColor: "#3b82f6",
      title: "Kelola Data Wilayah",
      desc: "Kelola daftar provinsi, kabupaten/kota, kecamatan, dan nagari yang digunakan sebagai referensi lokasi laporan.",
      chipLabel: "Data Wilayah",
      chipBg: "#eff6ff",
      chipColor: "#3b82f6",
    },
    {
      key: "kategori",
      href: "/admin/kategori",
      icon: Tag,
      iconBg: "#fef3c7",
      iconColor: "#d97706",
      bgColor: "rgba(217,119,6,.06)",
      accentColor: "#d97706",
      title: "Kelola Data Kategori",
      desc: "Atur jenis potensi konflik dan Klasifikasi daerah yang menjadi acuan pelaporan.",
      chipLabel: "Data Kategori",
      chipBg: "#fef3c7",
      chipColor: "#d97706",
    },
  ];

  return (
    <>
      <style>{CSS}</style>
      <DashboardLayout
        logoSrc="/logo-sumbar.png" logoAlt="Logo Kesbangpol Sumbar"
        organization="Badan Kesbangpol" subOrganization="Provinsi Sumatera Barat"
        navItems={navItems} userName={userName} userRegion={userRegion}
        headerTitle="Kelola Data Master"
      >
        <div className="ms-wrap">
          <div className="ms-grid">
            {CARDS.map((c) => {
              const Icon = c.icon;
              return (
                <div key={c.key} className="ms-card" onClick={() => router.push(c.href)}>
                  <div className="ms-card-bg" style={{ background: c.bgColor }}/>
                  <div className="ms-card-icon" style={{ background: c.iconBg }}>
                    <Icon size={24} color={c.iconColor} strokeWidth={2}/>
                  </div>
                  <h2 className="ms-card-title">{c.title}</h2>
                  <p className="ms-card-desc">{c.desc}</p>
                  <div className="ms-card-meta">
                    <span className="ms-card-chip" style={{ background: c.chipBg, color: c.chipColor }}>
                      {c.chipLabel}
                    </span>
                    <span className="ms-card-arrow" style={{ color: c.accentColor }}>
                      Kelola <ChevronRight size={14}/>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </DashboardLayout>
    </>
  );
}
