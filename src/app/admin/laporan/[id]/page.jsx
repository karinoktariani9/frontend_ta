"use client";
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import ConfirmModal from '../../../(dashboard)/components/ConfirmModal';
import { Suspense } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useMemo } from "react";
import { useAutoRefresh } from "@/lib/useSocket";
import DashboardLayout from "@/app/(dashboard)/components/DashboardLayout";
import {
  Home, FileText, Map as MapIcon, Users2, UserRound, KeyRound, LogOut,
  ArrowLeft, Printer, Trash2, CheckCircle, XCircle, Clock, MapPin,
  Calendar, User, AlertTriangle, ChevronDown, ChevronUp, Paperclip,
  ShieldCheck, ShieldX, Info, FileCheck2, Plus, X,
  BadgeCheck, Building2, Phone, Mail, CreditCard, Briefcase, CalendarDays,
  TrendingDown, TrendingUp, Minus, History,
} from "lucide-react";
import api from "@/lib/axios";

const getFileUrl = (pathFile) => {
  if (!pathFile) return "#";
  const normalized = pathFile.replace(/\\/g, '/');
  const idx = normalized.indexOf('uploads/');
  if (idx !== -1) return '/' + normalized.slice(idx);
  return '/' + normalized;
};

const KERAWANAN_CFG = {
  tinggi: { bg: "#fee2e2", color: "#b91c1c", border: "#fca5a5" },
  sedang: { bg: "#fef3c7", color: "#92400e", border: "#fcd34d" },
  rendah: { bg: "#dcfce7", color: "#166534", border: "#86efac" },
};
const STATUS_CFG = {
  diterima:         { bg: "#dcfce7", color: "#166534", border: "#86efac", label: "Diterima",         Icon: CheckCircle },
  ditolak:          { bg: "#fee2e2", color: "#b91c1c", border: "#fca5a5", label: "Ditolak",          Icon: XCircle },
  belum_divalidasi: { bg: "#fef3c7", color: "#92400e", border: "#fcd34d", label: "Belum Divalidasi", Icon: Clock },
  ditutup_otomatis: { bg: "#f3f4f6", color: "#374151", border: "#9ca3af", label: "Ditutup Otomatis",  Icon: AlertTriangle },
};
const APV_CFG = {
  disetujui: { bg: "#dbeafe", color: "#1e40af", border: "#93c5fd", label: "Disetujui Kepala", Icon: ShieldCheck },
  ditolak:   { bg: "#fee2e2", color: "#b91c1c", border: "#fca5a5", label: "Ditolak Kepala",   Icon: ShieldX },
};

const KERAWANAN_ORDER = { rendah: 1, sedang: 2, tinggi: 3 };

const getTLStatus = (levelSebelum, levelSesudah) => {
  if (!levelSebelum || !levelSesudah) return null;
  const before = KERAWANAN_ORDER[levelSebelum?.toLowerCase()] || 0;
  const after  = KERAWANAN_ORDER[levelSesudah?.toLowerCase()]  || 0;
  if (after < before) return "berhasil";
  return "gagal";
};

const Badge = ({ cfg, children }) => (
  <span style={{
    display: "inline-flex", alignItems: "center", gap: 5,
    padding: "4px 11px", borderRadius: 99, fontSize: 12, fontWeight: 600,
    background: cfg.bg, color: cfg.color, border: `1px solid ${cfg.border}`,
    whiteSpace: "nowrap",
  }}>{children}</span>
);

const InfoRow = ({ label, value, children }) => (
  <div style={{ display: "flex", gap: 12, padding: "10px 0", borderBottom: "1px solid #f3f4f6", alignItems: "flex-start" }}>
    <div style={{ flex: "0 0 170px", fontSize: 12, fontWeight: 600, color: "#6b7280", paddingTop: 2 }}>{label}</div>
    <div style={{ flex: 1, fontSize: 13, color: "#111827", lineHeight: 1.6 }}>{children ?? value ?? "-"}</div>
  </div>
);

const Section = ({ title, icon: Icon, children, defaultOpen = true, badge, action }) => {
  const [confirmModal, setConfirmModal] = useState({ open: false, title: "", message: "", onConfirm: null, confirmText: "Ya, Lanjutkan", confirmColor: "#dc2626" });
  const [open, setOpen] = useState(defaultOpen);

  const showConfirm = ({ title, message, onConfirm, confirmText = "Ya, Lanjutkan", confirmColor = "#dc2626" }) => {
    setConfirmModal({ open: true, title, message, onConfirm: () => { setConfirmModal(m => ({...m, open: false})); onConfirm(); }, confirmColor, confirmText });
  };

  return (
    <div style={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: 12, overflow: "hidden", marginBottom: 16 }}>
      <div onClick={() => setOpen(!open)} style={{
        width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "14px 20px", background: "none", border: "none", cursor: "pointer",
        borderBottom: open ? "1px solid #e5e7eb" : "none",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {Icon && (
            <div style={{ width: 32, height: 32, borderRadius: 8, background: "#eef2ff", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Icon size={16} color="#233897" />
            </div>
          )}
          <span style={{ fontSize: 13, fontWeight: 700, color: "#111827", textTransform: "uppercase", letterSpacing: ".06em" }}>{title}</span>
          {badge !== undefined && (
            <span style={{ fontSize: 11, fontWeight: 700, background: "#eef2ff", color: "#233897", borderRadius: 99, padding: "2px 8px" }}>{badge}</span>
          )}
        </div>
        <div style={{display:"flex",alignItems:"center",gap:8}}>{action && <div onClick={e=>e.stopPropagation()}>{action}</div>}{open ? <ChevronUp size={16} color="#9ca3af" /> : <ChevronDown size={16} color="#9ca3af" />}</div>
      </div>
      {open && <div style={{ padding: "4px 20px 16px" }}>{children}</div>}
    </div>
  );
};

const UserDetailModal = ({ open, onClose, loading, user }) => {
  if (!open) return null;
  const initials = (user?.nama || "?").split(" ").map(w => w[0]).slice(0, 2).join("").toUpperCase();
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box" style={{ maxWidth: 480 }} onClick={e => e.stopPropagation()}>
        <div style={{ background: "linear-gradient(135deg, #233897 0%, #1a2b73 100%)", borderRadius: "12px 12px 0 0", padding: "20px 24px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ width: 44, height: 44, borderRadius: "50%", background: "rgba(255,255,255,.2)", border: "2px solid rgba(255,255,255,.35)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, fontWeight: 700, color: "#fff", flexShrink: 0 }}>
              {loading ? "?" : initials}
            </div>
            <div>
              <div style={{ fontSize: 11, color: "rgba(255,255,255,.65)", fontWeight: 500, textTransform: "uppercase", letterSpacing: ".07em" }}>Detail Pengguna</div>
              <div style={{ fontSize: 15, fontWeight: 700, color: "#fff", marginTop: 2 }}>{loading ? "Memuat..." : (user?.nama || "-")}</div>
            </div>
          </div>
          <button type="button" onClick={onClose} style={{ background: "rgba(255,255,255,.15)", border: "none", borderRadius: 8, color: "#fff", cursor: "pointer", padding: "6px 8px", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <X size={16} />
          </button>
        </div>
        <div style={{ padding: "20px 24px 24px" }}>
          {loading ? (
            <div style={{ textAlign: "center", padding: "32px 0" }}>
              <div className="spinner-border" style={{ width: 28, height: 28, color: "#233897" }} />
              <div style={{ marginTop: 10, fontSize: 13, color: "#6b7280" }}>Memuat data pengguna...</div>
            </div>
          ) : user?.error ? (
            <div style={{ background: "#fee2e2", border: "1px solid #fca5a5", borderRadius: 8, padding: "12px 16px", fontSize: 13, color: "#b91c1c" }}>{user.error}</div>
          ) : !user ? (
            <div style={{ fontSize: 13, color: "#6b7280", textAlign: "center", padding: "24px 0" }}>Data tidak tersedia</div>
          ) : (
            <>
              <div style={{ marginBottom: 18, display: "flex", gap: 8, flexWrap: "wrap" }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "4px 12px", borderRadius: 99, fontSize: 12, fontWeight: 600, background: user.status_akun === false ? "#fee2e2" : "#dcfce7", color: user.status_akun === false ? "#b91c1c" : "#166534", border: `1px solid ${user.status_akun === false ? "#fca5a5" : "#86efac"}` }}>
                  <BadgeCheck size={12} />{user.status_akun === false ? "Nonaktif" : "Aktif"}
                </span>
                {user.jabatan && user.jabatan !== "-" && (
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "4px 12px", borderRadius: 99, fontSize: 12, fontWeight: 600, background: "#eef2ff", color: "#233897", border: "1px solid #c7d2fe" }}>
                    <Briefcase size={12} />{user.jabatan}
                  </span>
                )}
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
                {[
                  { icon: CreditCard,   label: "NIK",          value: user.nik },
                  { icon: CreditCard,   label: "NIP",          value: user.nip && user.nip !== "-" ? user.nip : null },
                  { icon: Building2,    label: "Wilayah Kerja", value: user.instansi_nama },
                  { icon: Phone,        label: "Nomor HP",     value: user.no_hp && user.no_hp !== "-" ? user.no_hp : null },
                  { icon: Mail,         label: "Email",        value: user.email },
                  { icon: CalendarDays, label: "Terdaftar",    value: user.tanggal_terdaftar ? new Date(user.tanggal_terdaftar).toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" }) : null },
                ].filter(item => item.value && item.value !== "-").map(({ icon: Icon, label, value }) => (
                  <div key={label} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 0", borderBottom: "1px solid #f3f4f6" }}>
                    <div style={{ width: 32, height: 32, borderRadius: 8, background: "#f1f5f9", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                      <Icon size={14} color="#475569" />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 11, color: "#9ca3af", fontWeight: 500, marginBottom: 1 }}>{label}</div>
                      <div style={{ fontSize: 13, color: "#111827", fontWeight: 500, wordBreak: "break-all" }}>{value}</div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

const RiwayatTindakLanjut = ({ instruksiList, kerawananAwal, formatDateTime, onKonfirmasi, kerawananSaat }) => {
  const rows = useMemo(() => {
    const result = [];
    instruksiList.forEach((instruksi, idx) => {
      const tlFiles = Array.isArray(instruksi.files) ? instruksi.files : [];
      const userFiles = tlFiles.filter(f => {
        const jd = (f?.jenis_dokumen || "").toLowerCase();
        return jd === "hasil_tindaklanjut" || jd === "surat_damai";
      });
      if (userFiles.length === 0) {
        result.push({
          noInstruksi: idx + 1,
          instruksiTeks: instruksi.tindak_lanjut_custom || instruksi.tindak_lanjut || "-",
          instruksiDeskripsi: instruksi.deskripsi_tindakan || "",
          instruksiTgl: instruksi.created_at,
          files: [], levelSesudah: null, status: null, uploadTgl: null, belumRespons: true,
        });
      } else {
            const firstFile   = userFiles.find(f => f.level_sebelum) || null;
            const levelSebelum = firstFile?.level_sebelum || null;
            const lastFile    = userFiles.filter(f => f.level_sesudah).slice(-1)[0] || null;
            const levelSesudah = lastFile?.level_sesudah || null;
            const status       = getTLStatus(levelSebelum, levelSesudah);
            result.push({
          instruksiTeks: instruksi.tindak_lanjut_custom || instruksi.tindak_lanjut || "-",
          instruksiDeskripsi: instruksi.deskripsi_tindakan || "",
          instruksiTgl: instruksi.created_at,
              files: userFiles, levelSebelum, levelSesudah, status, uploadTgl: lastFile?.created_at || null, belumRespons: false,
        });
      }
    });
    return result;
  }, [instruksiList, kerawananAwal]);

  if (instruksiList.length === 0) {
    return (
      <div style={{ padding: "20px 0", display: "flex", alignItems: "center", gap: 10 }}>
        <div style={{ width: 36, height: 36, borderRadius: 8, background: "#f3f4f6", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <History size={16} color="#9ca3af" />
        </div>
        <div>
          <div style={{ fontSize: 13, fontWeight: 600, color: "#374151" }}>Belum ada riwayat</div>
          <div style={{ fontSize: 12, color: "#6b7280" }}>Riwayat akan muncul setelah instruksi tindak lanjut dibuat.</div>
        </div>
      </div>
    );
  }

  const kerCfg = (k) => KERAWANAN_CFG[(k || "").toLowerCase()] || { bg: "#f3f4f6", color: "#6b7280", border: "#d1d5db" };

  return (
    <div style={{ paddingTop: 8, overflowX: "auto" }}>
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
        <thead>
          <tr style={{ background: "#f8fafc" }}>
            {["#", "Instruksi", "Tanggal Instruksi", "Dokumen Diunggah", "Kerawanan", "Status", "Tgl Upload", "Aksi"].map((h, i) => (
              <th key={i} style={{ padding: "9px 12px", textAlign: "left", fontSize: 11, fontWeight: 700, color: "#6b7280", textTransform: "uppercase", letterSpacing: ".05em", borderBottom: "2px solid #e5e7eb", whiteSpace: "nowrap" }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => {
            const isLast = i === rows.length - 1;
            const rowBg  = i % 2 === 0 ? "#fff" : "#fafafa";
            return (
              <tr key={i} style={{ background: rowBg, borderBottom: isLast ? "none" : "1px solid #f3f4f6" }}>
                <td style={{ padding: "12px", verticalAlign: "top" }}>
                  <div style={{ width: 24, height: 24, borderRadius: "50%", background: "#eef2ff", color: "#233897", fontSize: 11, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    {row.noInstruksi}
                  </div>
                </td>
                <td style={{ padding: "12px", verticalAlign: "top", maxWidth: 220 }}>
                  <div style={{ fontWeight: 600, color: "#111827", marginBottom: 3 }}>{row.instruksiTeks}</div>
                  {row.instruksiDeskripsi && (
                    <div style={{ fontSize: 12, color: "#6b7280", lineHeight: 1.5 }}>
                      {row.instruksiDeskripsi.length > 80 ? row.instruksiDeskripsi.slice(0, 80) + "…" : row.instruksiDeskripsi}
                    </div>
                  )}
                </td>
                <td style={{ padding: "12px", verticalAlign: "top", whiteSpace: "nowrap", color: "#6b7280", fontSize: 12 }}>{formatDateTime(row.instruksiTgl)}</td>
                <td style={{ padding: "12px", verticalAlign: "top", minWidth: 160 }}>
                  {row.belumRespons ? (
                    <span style={{ fontSize: 12, color: "#9ca3af", fontStyle: "italic" }}>Belum ada respons</span>
                  ) : row.files.length === 0 ? (
                    <span style={{ fontSize: 12, color: "#9ca3af", fontStyle: "italic" }}>—</span>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                      {row.files.map((f) => {
                        const isSD = (f.jenis_dokumen || "").toLowerCase() === "surat_damai";
                        return (
                          <a key={f.file_id} href={getFileUrl(f.path_file)} target="_blank" rel="noreferrer" style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "4px 10px", borderRadius: 7, fontSize: 12, textDecoration: "none", background: isSD ? "#fdf4ff" : "#f0f9ff", color: isSD ? "#7e22ce" : "#0369a1", border: `1px solid ${isSD ? "#e9d5ff" : "#bae6fd"}` }}>
                            <Paperclip size={11} />
                            <span style={{ maxWidth: 130, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{f.nama_file || "Dokumen"}</span>
                            <span style={{ opacity: .6, fontSize: 10, flexShrink: 0 }}>{isSD ? "· Surat Damai" : "· Hasil TL"}</span>
                          </a>
                        );
                      })}
                    </div>
                  )}
                </td>
                <td style={{ padding: "12px", verticalAlign: "top", whiteSpace: "nowrap" }}>
                  {row.belumRespons || !row.levelSesudah ? (
                    <span style={{ fontSize: 12, color: "#9ca3af" }}>—</span>
                  ) : (
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <Badge cfg={kerCfg(row.levelSebelum || kerawananAwal)}>{row.levelSebelum || kerawananAwal || "-"}</Badge>
                      {(() => {
                            const before = KERAWANAN_ORDER[(row.levelSebelum || kerawananAwal || "").toLowerCase()] || 0;
                        const after  = KERAWANAN_ORDER[(row.levelSesudah || "").toLowerCase()] || 0;
                        if (after < before) return <TrendingDown size={14} color="#166534" />;
                        if (after > before) return <TrendingUp size={14} color="#b91c1c" />;
                        return <Minus size={14} color="#92400e" />;
                      })()}
                      <Badge cfg={kerCfg(row.levelSesudah)}>{row.levelSesudah}</Badge>
                    </div>
                  )}
                </td>
                <td style={{ padding: "12px", verticalAlign: "top", whiteSpace: "nowrap" }}>
                  {row.belumRespons ? (
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "4px 10px", borderRadius: 99, fontSize: 11, fontWeight: 600, background: "#f3f4f6", color: "#6b7280", border: "1px solid #d1d5db" }}>
                      <Clock size={11} /> Menunggu
                    </span>
                  ) : row.status === "berhasil" ? (
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "4px 10px", borderRadius: 99, fontSize: 11, fontWeight: 700, background: "#dcfce7", color: "#166534", border: "1px solid #86efac" }}>
                      <CheckCircle size={11} /> Berhasil
                    </span>
                  ) : row.status === "gagal" ? (
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "4px 10px", borderRadius: 99, fontSize: 11, fontWeight: 700, background: "#fee2e2", color: "#b91c1c", border: "1px solid #fca5a5" }}>
                      <XCircle size={11} /> Gagal
                    </span>
                  ) : (
                    <span style={{ fontSize: 12, color: "#9ca3af" }}>—</span>
                  )}
                </td>
                <td style={{ padding: "12px", verticalAlign: "top", whiteSpace: "nowrap", color: "#6b7280", fontSize: 12 }}>{row.uploadTgl ? formatDateTime(row.uploadTgl) : "—"}</td>
                <td style={{ padding: "12px", verticalAlign: "top", whiteSpace: "nowrap" }}>
                  {!row.belumRespons && row.levelSesudah && row.levelSesudah !== kerawananSaat ? (
                    <button onClick={() => onKonfirmasi(row.levelSesudah)} style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "5px 12px", borderRadius: 8, fontSize: 11, fontWeight: 700, cursor: "pointer", background: "#eef2ff", color: "#233897", border: "1px solid #c7d2fe" }}>
                      <CheckCircle size={11} /> Konfirmasi Kerawanan
                    </button>
                  ) : (!row.belumRespons && row.levelSesudah) ? (
                    <span style={{ fontSize: 11, color: "#166534", fontWeight: 600 }}>✓ Terkonfirmasi</span>
                  ) : (
                    <span style={{ fontSize: 12, color: "#9ca3af" }}>—</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div style={{ marginTop: 14, paddingTop: 12, borderTop: "1px solid #f3f4f6", display: "flex", gap: 20, flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11.5, color: "#6b7280" }}>
          <TrendingDown size={13} color="#166534" />
          <span>Kerawanan turun = <strong style={{ color: "#166534" }}>Berhasil</strong></span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11.5, color: "#6b7280" }}>
          <Minus size={13} color="#92400e" />
          <span>Stagnan = <strong style={{ color: "#b91c1c" }}>Gagal</strong></span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11.5, color: "#6b7280" }}>
          <TrendingUp size={13} color="#b91c1c" />
          <span>Kerawanan naik = <strong style={{ color: "#b91c1c" }}>Gagal</strong></span>
        </div>
      </div>
    </div>
  );
};

function AdminLaporanDetailPageInner() {
  const router       = useRouter();
  const searchParams = useSearchParams();
  const params       = useParams();
  const id           = params?.id;
  const fromPage     = searchParams?.get("from") || "laporan";

  const [userName, setUserName]     = useState("Admin");
  const [userRegion, setUserRegion] = useState("Provinsi Sumatera Barat");
  const [isLoading, setIsLoading]   = useState(true);
  const [data, setData]             = useState(null);
  const [laporanType, setLaporanType] = useState("PK");
  const [error, setError]           = useState("");

  const [valStatus, setValStatus]     = useState("");
  const [valFeedback, setValFeedback] = useState("");
  const [valKerawanan, setValKerawanan] = useState("");
  const [savingVal, setSavingVal]     = useState(false);
  const [successMsg, setSuccessMsg]   = useState("");
  const [closingCase, setClosingCase] = useState(false);
  const [isDeleting, setIsDeleting]   = useState(false);
  const [tlOpen, setTlOpen]           = useState(false);
  const [tlForm, setTlForm]           = useState({ tindak_lanjut: "", tindak_lanjut_custom: "", deskripsi_tindakan: "" });
  const [tlSaving, setTlSaving]       = useState(false);
  const [userDetailOpen, setUserDetailOpen]       = useState(false);
  const [userDetailLoading, setUserDetailLoading] = useState(false);
  const [userDetail, setUserDetail]               = useState(null);
  const [editInstruksi, setEditInstruksi]         = useState(null);
  const [statusPenanganan, setStatusPenanganan]   = useState("");
  const [catatanStatus, setCatatanStatus]         = useState("");
  const [savingStatus, setSavingStatus]           = useState(false);
  const [confirmModal, setConfirmModal] = useState({ open: false, title: "", message: "", onConfirm: null, confirmText: "Ya, Lanjutkan", confirmColor: "#dc2626" });
  const showConfirm = ({ title, message, onConfirm, confirmText = "Ya, Lanjutkan", confirmColor = "#dc2626" }) => {
    setConfirmModal({ open: true, title, message, onConfirm: () => { setConfirmModal(m => ({...m, open: false})); onConfirm(); }, confirmColor, confirmText });
  };

  const navItems = useMemo(() => ([
    { label: "Dashboard",          icon: Home,      href: "/dashboard-admin" },
    { label: "Pemetaan",           icon: MapIcon,   href: "/admin/pemetaan" },
    { label: "Laporan",            icon: FileText,  active: true, href: "/admin/laporan" },
    { label: "Kelola Data Master", icon: FileText,  href: "/admin/master" },
    { label: "Kelola Pengguna",    icon: Users2,    href: "/admin/kelola-pengguna" },
    { label: "Akun",               icon: UserRound, href: "/akun" },
    { label: "Ganti Password",     icon: KeyRound,  href: "/ganti-password" },
    { label: "Keluar",             icon: LogOut,    onClick: () => { document.dispatchEvent(new CustomEvent("sitimdu:logout")); } },
  ]), []);

  const loadDetail = async () => {
    if (!id) return;
    setIsLoading(true); setError("");
    try {
      const me = await api.get("/api/auth/me", { validateStatus: () => true });
      if (me.status === 401) { router.push("/login"); return; }
      const u = me.data?.data || {};
      setUserName(u.name || u.nama || "Admin");
      setUserRegion(u.region || "Provinsi Sumatera Barat");
      const resp = await api.get(`/api/admin/laporan/${id}`, { validateStatus: () => true });
      if (resp.status >= 200 && resp.status < 300) {
        const d = resp.data?.data || resp.data || null;
        setData(d);
        const detectedType = d?.jenis_laporan === "situasi_daerah" ? "SD" : "PK";
        setLaporanType(detectedType);
      } else {
        setError(resp.data?.message || "Gagal memuat detail laporan");
      }
    } catch (e) {
      setError(e.message || "Terjadi kesalahan saat memuat detail");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { loadDetail(); }, [id]); // eslint-disable-line
      useAutoRefresh(loadDetail, ['laporan_updated', 'laporan_deleted', 'instruksi_baru']);

  const handleUpdateInstruksi = async () => {
    if (!editInstruksi) return;
    const resp = await api.put(`/api/laporan-pk/${id}/instruksi/${editInstruksi.instruksi_id}`, { tindak_lanjut: editInstruksi.tindak_lanjut, tindak_lanjut_custom: editInstruksi.tindak_lanjut === "Lainnya" ? editInstruksi.tindak_lanjut_custom : undefined, deskripsi_tindakan: editInstruksi.deskripsi_tindakan }, { validateStatus: () => true });
    if (resp.status >= 200 && resp.status < 300) { setEditInstruksi(null); loadDetail(); }
    else alert(resp.data?.message || 'Gagal update instruksi');
  };

  const instruksiList = useMemo(() => Array.isArray(data?.instruksi_tindaklanjut) ? data.instruksi_tindaklanjut : [], [data]);
  const files         = useMemo(() => Array.isArray(data?.file_pendukung) ? data.file_pendukung : (Array.isArray(data?.files) ? data.files : []), [data]);

  const hasFinalDoc = useMemo(() => {
    if (laporanType !== "PK") return false;
    return instruksiList.some(tl => {
      if (!Array.isArray(tl.files)) return false;
      return tl.files.some(f => (f?.jenis_dokumen || "").toLowerCase().includes("surat_damai"));
    });
  }, [instruksiList, laporanType]);

  const valLocked    = !!(data?.status_validasi && data.status_validasi !== "belum_divalidasi");
  const detailPK     = (data?.detail && Object.keys(data.detail).length > 0) ? data.detail : (data || {});
  const approvalStatus = detailPK.approval_status || data?.approval_status;

  const lokasiLabel = (() => {
    const parts = [];
    if (data?.nama_nagari)    parts.push(data.nama_nagari);
    if (data?.nama_kecamatan) parts.push(`Kec. ${data.nama_kecamatan}`);
    if (data?.nama_kabkota)   parts.push(data.nama_kabkota);
    return parts.length ? parts.join(", ") : (data?.alamat_lengkap || "-");
  })();

  const formatDate     = (v) => v ? new Date(v).toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" }) : "-";
  const formatDateTime = (v) => v ? new Date(v).toLocaleString("id-ID", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "-";

  const ker    = (data?.kerawanan || "").toLowerCase();
  const kerCfg = KERAWANAN_CFG[ker] || { bg: "#f3f4f6", color: "#6b7280", border: "#d1d5db" };
  const sv     = data?.status_validasi || "belum_divalidasi";
  const svCfg  = STATUS_CFG[sv] || STATUS_CFG.belum_divalidasi;
  const apv    = approvalStatus;
  const apvCfg = apv ? (APV_CFG[apv] || null) : null;
  const selesaiAt = data?.selesai_at || detailPK?.selesai_at;

  const handleDelete = async () => {
    if (!data || isDeleting) return;
    showConfirm({
      title: "Hapus Laporan",
      message: "Yakin ingin menghapus laporan ini? Tindakan tidak dapat dibatalkan.",
      confirmText: "Ya, Hapus",
      onConfirm: async () => {
        setIsDeleting(true);
        try {
          const url = laporanType === "PK" ? `/api/laporan-pk/${id}` : `/api/laporan-sd/${id}`;
          const resp = await api.delete(url, { validateStatus: () => true });
          if (resp.status >= 200 && resp.status < 300) { toast.success("Laporan berhasil dihapus"); router.push("/admin/laporan"); }
          else toast.error(resp.data?.message || "Gagal menghapus laporan");
        } catch (e) { toast.error(e.message || "Terjadi kesalahan"); }
        finally { setIsDeleting(false); }
      }
    });
  };

  const doValidate = async () => {
    if (!data) return;
    if (valLocked) { alert("Status validasi laporan ini sudah final."); return; }
    if (laporanType === "PK" && (approvalStatus || "") !== "disetujui") { alert("Laporan PK harus disetujui kepala daerah terlebih dahulu."); return; }
    if (!valStatus) { alert("Pilih status validasi terlebih dahulu"); return; }
    if (valStatus === "ditolak" && !valFeedback.trim()) { alert("Feedback wajib diisi saat menolak laporan"); return; }
    if (valStatus === "diterima" && laporanType === "PK" && !valKerawanan) { alert("Kerawanan wajib diisi saat menerima laporan PK"); return; }
    if (valStatus === "diterima" && laporanType === "PK") {
      if (!tlForm.tindak_lanjut) { alert("Penindaklanjut wajib dipilih"); return; }
      if (tlForm.tindak_lanjut === "Lainnya" && !tlForm.tindak_lanjut_custom.trim()) { alert("Tuliskan penindaklanjut"); return; }
      if (!tlForm.deskripsi_tindakan.trim()) { alert("Deskripsi tindakan wajib diisi"); return; }
    }
    try {
      setSavingVal(true);
          const validasiPayload = { status_validasi: valStatus, feedback_admin: valFeedback || undefined, kerawanan: (valStatus === "diterima" && laporanType === "PK") ? valKerawanan : undefined };
          if (valStatus === "diterima" && laporanType === "PK") { validasiPayload.tindak_lanjut = tlForm.tindak_lanjut === "Lainnya" ? tlForm.tindak_lanjut_custom : tlForm.tindak_lanjut; validasiPayload.tindak_lanjut_custom = tlForm.tindak_lanjut === "Lainnya" ? tlForm.tindak_lanjut_custom : undefined; validasiPayload.instruksi_tindaklanjut = tlForm.deskripsi_tindakan; }
          const resp = await api.patch(`/api/admin/laporan/${id}/validasi`, validasiPayload, { validateStatus: () => true });
          if (resp.status >= 200 && resp.status < 300) {
            await loadDetail();
            setValStatus(""); setValFeedback(""); setValKerawanan("");
            setTlForm({ tindak_lanjut: "", tindak_lanjut_custom: "", deskripsi_tindakan: "" });
            setSuccessMsg("Validasi berhasil disimpan!"); setTimeout(() => setSuccessMsg(""), 4000);
          } else alert(resp.data?.message || "Gagal menyimpan validasi");
        } catch (e) { alert(e.message || "Terjadi kesalahan"); }
        finally { setSavingVal(false); }
      };








  const handleCaseClose = async () => {
    if (!data || laporanType !== "PK") return;
    if (!hasFinalDoc) { alert("Harus ada dokumen Surat Damai / Berita Acara terlebih dahulu."); return; }
    if (data.selesai_at || detailPK.selesai_at) { alert("Laporan ini sudah ditandai selesai."); return; }
    showConfirm({
      title: "Tandai Selesai",
      message: "Tandai laporan ini sebagai selesai (case close)?",
      confirmText: "Ya, Tandai Selesai",
      confirmColor: "#059669",
      onConfirm: async () => {
        try {
          setClosingCase(true);
          const resp = await api.patch(`/api/laporan-pk/${id}/close`, {}, { validateStatus: () => true });
          if (resp.status >= 200 && resp.status < 300) { await loadDetail(); toast.success("Laporan berhasil ditandai selesai."); }
          else toast.error(resp.data?.message || "Gagal menandai laporan selesai.");
        } catch (e) { toast.error(e.message || "Terjadi kesalahan."); }
        finally { setClosingCase(false); }
      }
    });
  };

  const handleKonfirmasiKerawanan = async (levelSesudah) => {
    if (!levelSesudah) return;
    showConfirm({
      title: "Ubah Kerawanan",
      message: `Konfirmasi perubahan kerawanan laporan menjadi "${levelSesudah}"?`,
      confirmText: "Ya, Ubah",
      confirmColor: "#d97706",
      onConfirm: async () => {
        try {
          const resp = await api.patch(`/api/laporan-pk/${id}/kerawanan`, { kerawanan: levelSesudah }, { validateStatus: () => true });
          if (resp.status >= 200 && resp.status < 300) { await loadDetail(); }
          else toast.error(resp.data?.message || "Gagal mengupdate kerawanan");
        } catch (e) { toast.error(e.message || "Terjadi kesalahan"); }
      }
    });
  };

  const handleUpdateStatusPenanganan = async () => {
    if (!statusPenanganan) { alert("Pilih status terlebih dahulu"); return; }
    setSavingStatus(true);
    try {
      const resp = await api.patch(`/api/laporan-pk/${id}/status-penanganan`, { status_penanganan: statusPenanganan, catatan: catatanStatus }, { validateStatus: () => true });
      if (resp.status >= 200 && resp.status < 300) {
        await loadDetail();
        setCatatanStatus("");
        setSuccessMsg("Status penanganan berhasil diperbarui!"); setTimeout(() => setSuccessMsg(""), 4000);
      } else alert(resp.data?.message || "Gagal memperbarui status");
    } catch (e) { alert(e.message || "Terjadi kesalahan"); }
    finally { setSavingStatus(false); }
  };

  const openTlModal = () => {
    if (data?.status_validasi !== "diterima") { alert("Laporan harus berstatus diterima sebelum menambah tindak lanjut."); return; }
    setTlForm({ tindak_lanjut: "", tindak_lanjut_custom: "", deskripsi_tindakan: "" });
    setTlOpen(true);
  };

  const saveTindakLanjut = async () => {
    if (!tlForm.tindak_lanjut) { alert("Penindaklanjut wajib dipilih"); return; }
    if (tlForm.tindak_lanjut === "Lainnya" && !tlForm.tindak_lanjut_custom.trim()) { alert("Tuliskan penindaklanjut lainnya"); return; }
    if (!tlForm.deskripsi_tindakan?.trim()) { alert("Deskripsi tindakan wajib diisi"); return; }
    setTlSaving(true);
    try {
      const payload = {
        tindak_lanjut: tlForm.tindak_lanjut,
        tindak_lanjut_custom: tlForm.tindak_lanjut === "Lainnya" ? tlForm.tindak_lanjut_custom : undefined,
        deskripsi_tindakan: tlForm.deskripsi_tindakan,
      };
          const resp = await api.post(`/api/laporan-pk/${id}/instruksi`, payload, { validateStatus: () => true });
          if (resp.status >= 200 && resp.status < 300) { await loadDetail(); setTlOpen(false); alert("Tindak lanjut berhasil disimpan"); }
          else alert(resp.data?.message || "Gagal menyimpan tindak lanjut");
    } catch (e) { alert(e.message || "Terjadi kesalahan"); }
    finally { setTlSaving(false); }
  };

  const handleDeleteFileTL = async (fileId) => {
    showConfirm({
      title: "Hapus Dokumen",
      message: "Hapus dokumen tindak lanjut ini?",
      confirmText: "Ya, Hapus",
      onConfirm: async () => {
        try {
          const resp = await api.delete(`/api/laporan-pk/tindak-lanjut/files/${fileId}`, { validateStatus: () => true });
          if (resp.status >= 200 && resp.status < 300) await loadDetail();
          else toast.error(resp.data?.message || "Gagal menghapus file");
        } catch (e) { toast.error(e.message || "Terjadi kesalahan"); }
      }
    });
  };

  const openUserDetail = async (nik) => {
    if (!nik) return;
    setUserDetailOpen(true); setUserDetailLoading(true); setUserDetail(null);
    try {
      const resp = await api.get(`/api/admin/users/${nik}`, { validateStatus: () => true });
      if (resp.status >= 200 && resp.status < 300) {
        const raw = resp.data?.data || resp.data || {};
        setUserDetail({
          nama: raw.name || raw.nama || "-", email: raw.email || "-",
          jabatan: raw.jabatan || raw.kbu_jabatan || "-", nik: raw.nik || "-",
          nip: raw.nip || raw.kbu_nip || "-", no_hp: raw.no_hp || "-",
          instansi_nama: raw.kbu_nama_kab || raw.fkdm_nama_kab || "-",
          tanggal_terdaftar: raw.tanggal_terdaftar || null, status_akun: raw.status_akun,
        });
      } else setUserDetail({ error: resp.data?.message || "Gagal memuat pengguna" });
    } catch (e) { setUserDetail({ error: e?.message || "Gagal terhubung ke server" }); }
    finally { setUserDetailLoading(false); }
  };

  return (
    <DashboardLayout
      title="Admin - Detail Laporan"
      logoSrc="/logo-sumbar.png"
      logoAlt="Logo Kesbangpol Sumbar"
      organization="Badan Kesbangpol"
      subOrganization="Provinsi Sumatera Barat"
      navItems={navItems}
      userName={userName}
      userRegion={userRegion}
      headerTitle="Detail Laporan"
    >
      <style jsx global>{`
        .det-btn { display:inline-flex;align-items:center;gap:6px;padding:8px 16px;border-radius:9px;font-size:13px;font-weight:600;cursor:pointer;border:none;transition:all .15s; }
        .det-btn-primary { background:#233897;color:#fff; } .det-btn-primary:hover { background:#1a2b73; }
        .det-btn-outline { background:#fff;color:#374151;border:1.5px solid #e5e7eb; } .det-btn-outline:hover { border-color:#233897;color:#233897;background:#eef2ff; }
        .det-btn-danger { background:#fff;color:#b91c1c;border:1.5px solid #fca5a5; } .det-btn-danger:hover { background:#fee2e2; }
        .det-btn-success { background:#166534;color:#fff; } .det-btn-success:hover { background:#14532d; }
        .det-input { font-size:13px;border-radius:8px;border:1.5px solid #e5e7eb;padding:8px 12px;width:100%;transition:border .15s; }
        .det-input:focus { outline:none;border-color:#233897;box-shadow:0 0 0 3px rgba(35,56,151,.1); }
        select.det-input, textarea.det-input { background:#fff; }
        textarea.det-input { min-height:80px;resize:vertical; }
        .file-chip { display:inline-flex;align-items:center;gap:6px;padding:5px 12px;background:#f8fafc;border:1px solid #e5e7eb;border-radius:8px;font-size:12px;color:#374151;text-decoration:none;transition:all .15s; }
        .file-chip:hover { border-color:#233897;color:#233897;background:#eef2ff; }
        .instruksi-card { background:#f8fafc;border:1px solid #e5e7eb;border-radius:10px;padding:16px;margin-bottom:12px; }
        .modal-backdrop { position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:1070;display:flex;align-items:center;justify-content:center;padding:24px;backdrop-filter:blur(2px); }
        .modal-box { background:#fff;border-radius:12px;box-shadow:0 20px 40px rgba(15,23,42,.18);width:100%;max-height:calc(100vh - 48px);overflow-y:auto; }
        .riwayat-table tr:hover td { background: #f0f4ff !important; transition: background .1s; }
      `}</style>

      <div style={{ maxWidth: 940, margin: "0 auto", padding: "0 4px" }}>
        {isLoading ? (
          <div style={{ background: "#fff", borderRadius: 12, padding: 48, textAlign: "center" }}>
            <div className="spinner-border" style={{ width: 32, height: 32, color: "#233897" }} />
            <div style={{ marginTop: 12, fontSize: 13, color: "#6b7280" }}>Memuat detail laporan...</div>
          </div>
        ) : error ? (
          <div style={{ background: "#fee2e2", border: "1px solid #fca5a5", borderRadius: 12, padding: 20, fontSize: 13, color: "#b91c1c" }}>{error}</div>
        ) : !data ? (
          <div style={{ background: "#fef3c7", border: "1px solid #fcd34d", borderRadius: 12, padding: 20, fontSize: 13, color: "#92400e" }}>Data tidak ditemukan.</div>
        ) : (
          <>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10, marginBottom: 20 }}>
              <button type="button" className="det-btn det-btn-outline" onClick={() => router.push(fromPage === "pemetaan" ? "/admin/pemetaan" : "/admin/laporan")}>
                <ArrowLeft size={14} /> Kembali
              </button>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {data.status_validasi === "diterima" && (
                  <button type="button" className="det-btn det-btn-outline" onClick={() => router.push(`/admin/laporan/${id}/print?type=${laporanType}`)}>
                    <Printer size={14} /> Cetak
                  </button>
                )}
                <button type="button" className="det-btn det-btn-danger" onClick={handleDelete} disabled={isDeleting}>
                  <Trash2 size={14} /> {isDeleting ? "Menghapus..." : "Hapus"}
                </button>
              </div>
            </div>

            <div style={{ background: "linear-gradient(135deg, #233897 0%, #1a2b73 100%)", borderRadius: 14, padding: "20px 24px", marginBottom: 16, color: "#fff", boxShadow: "0 6px 24px rgba(35,56,151,.22)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16, flexWrap: "wrap" }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 11, fontWeight: 600, opacity: .65, textTransform: "uppercase", letterSpacing: ".08em", marginBottom: 6 }}>
                    Laporan {laporanType === "PK" ? "Potensi Konflik" : "Situasi Daerah"}
                  </div>
                  <h1 style={{ fontSize: 20, fontWeight: 700, margin: "0 0 10px", lineHeight: 1.3 }}>{data.judul_laporan || data.judul || "-"}</h1>
                  <div style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap", opacity: .85, fontSize: 13 }}>
                    <span style={{ display: "flex", alignItems: "center", gap: 5 }}><Calendar size={13} /> {formatDate(data.tanggal)}</span>
                    <span style={{ display: "flex", alignItems: "center", gap: 5 }}><MapPin size={13} /> {lokasiLabel}</span>
                    {laporanType === "PK" && detailPK.pelapor && (
                      <span style={{ display: "flex", alignItems: "center", gap: 5 }}><User size={13} /> {detailPK.pelapor}</span>
                    )}
                  </div>
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "flex-start", justifyContent: "flex-end" }}>
                  <Badge cfg={kerCfg}><AlertTriangle size={11} /> {data.kerawanan || "-"}</Badge>
                  <Badge cfg={svCfg}><svCfg.Icon size={11} /> {svCfg.label}</Badge>
                  {apvCfg && <Badge cfg={apvCfg}><apvCfg.Icon size={11} /> {apvCfg.label}</Badge>}
                  {laporanType === "PK" && !apv && <Badge cfg={{ bg: "#f3f4f6", color: "#6b7280", border: "#d1d5db" }}><Clock size={11} /> Menunggu Kepala</Badge>}
                </div>
              </div>
              {data.feedback_admin && (
                <div style={{ marginTop: 14, padding: "10px 14px", background: "rgba(255,255,255,.12)", borderRadius: 8, fontSize: 13 }}>
                  <div style={{ fontWeight: 600, marginBottom: 4, opacity: .75, fontSize: 11, textTransform: "uppercase", letterSpacing: ".06em" }}>Catatan Admin</div>
                  {data.feedback_admin}
                </div>
              )}
              {selesaiAt && (
                <div style={{ marginTop: 12, padding: "8px 14px", background: "rgba(22,101,52,.3)", borderRadius: 8, fontSize: 12, display: "flex", alignItems: "center", gap: 6 }}>
                  <CheckCircle size={13} /> Selesai (Case Close): {formatDateTime(selesaiAt)}
                </div>
              )}
            </div>

            {laporanType === "PK" ? (
              <Section title="Detail Laporan PK" icon={FileText}>
                <InfoRow label="Jenis Potensi">
                  {detailPK.nama_potensi ? <span style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "3px 10px", borderRadius: 99, background: "#eff6ff", color: "#1d4ed8", border: "1px solid #bfdbfe", fontSize: 12, fontWeight: 600 }}>{detailPK.nama_potensi}</span> : "-"}
                </InfoRow>
                <InfoRow label="Pihak Berkonflik">{detailPK.pihak_berkonflik || "-"}</InfoRow>
                <InfoRow label="Kronologis"><span style={{ whiteSpace: "pre-wrap" }}>{detailPK.kronologis || "-"}</span></InfoRow>
                <InfoRow label="Upaya Penyelesaian"><span style={{ whiteSpace: "pre-wrap" }}>{detailPK.upaya_penyelesaian || "-"}</span></InfoRow>
                <InfoRow label="Rekomendasi Pelapor"><span style={{ whiteSpace: "pre-wrap" }}>{detailPK.rekomendasi_pelapor || "-"}</span></InfoRow>
                <InfoRow label="Pengirim (Operator)">
                  {detailPK.created_by_nik ? (
                    <button type="button" style={{ background: "none", border: "none", color: "#233897", fontWeight: 600, cursor: "pointer", fontSize: 13, padding: 0, textDecoration: "underline", textUnderlineOffset: 3 }} onClick={() => openUserDetail(detailPK.created_by_nik)}>
                      {detailPK.nama_operator || detailPK.created_by_nik}
                    </button>
                  ) : (detailPK.pelapor || "-")}
                </InfoRow>
                {detailPK.approval_by_nik && (
                  <InfoRow label="Disetujui Oleh">
                    <button type="button" style={{ background: "none", border: "none", color: "#233897", fontWeight: 600, cursor: "pointer", fontSize: 13, padding: 0, textDecoration: "underline", textUnderlineOffset: 3 }} onClick={() => openUserDetail(detailPK.approval_by_nik)}>
                      {detailPK.nama_kepala || detailPK.approval_by_nik}
                    </button>
                  </InfoRow>
                )}
                {detailPK.approved_at && <InfoRow label="Tanggal Disetujui">{formatDateTime(detailPK.approved_at)}</InfoRow>}
                <InfoRow label="Status Approval">
                  {detailPK.approval_status ? (
                    (() => {
                      const cfg = APV_CFG[detailPK.approval_status];
                      return cfg ? <Badge cfg={cfg}><cfg.Icon size={11} /> {cfg.label}</Badge> : <span>{detailPK.approval_status}</span>;
                    })()
                  ) : "-"}
                </InfoRow>
              </Section>
            ) : (
              <Section title="Detail Laporan SD" icon={FileText}>
                <InfoRow label="Klasifikasi">
                  {data?.detail?.nama_klasifikasi ? <span style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "3px 10px", borderRadius: 99, background: "#eff6ff", color: "#1d4ed8", border: "1px solid #bfdbfe", fontSize: 12, fontWeight: 600 }}>{data.detail.nama_klasifikasi}</span> : "-"}
                </InfoRow>
                <InfoRow label="Deskripsi Laporan"><span style={{ whiteSpace: "pre-wrap" }}>{data?.detail?.deskripsi_laporan || "-"}</span></InfoRow>
                {data?.detail?.catatan && <InfoRow label="Catatan"><span style={{ whiteSpace: "pre-wrap" }}>{data.detail.catatan}</span></InfoRow>}
                <InfoRow label="Pengirim (FKDM)">
                  {data?.detail?.nik ? (
                    <button type="button" style={{ background: "none", border: "none", color: "#233897", fontWeight: 600, cursor: "pointer", fontSize: 13, padding: 0, textDecoration: "underline", textUnderlineOffset: 3 }} onClick={() => openUserDetail(data?.detail?.nik)}>
                      {data?.detail?.nama_fkdm || data?.detail?.nik || "-"}
                    </button>
                  ) : (data.nama_pembuat || data.nama_pelapor || "-")}
                </InfoRow>
              </Section>
            )}

            <Section title="Lokasi Kejadian" icon={MapPin}>
              <InfoRow label="Nagari/Desa">{data.nama_nagari || "-"}</InfoRow>
              <InfoRow label="Kecamatan">{data.nama_kecamatan || "-"}</InfoRow>
              <InfoRow label="Kabupaten/Kota">{data.nama_kabkota || "-"}</InfoRow>
              {data.alamat_lengkap && <InfoRow label="Alamat Lengkap">{data.alamat_lengkap}</InfoRow>}
              {data.latitude && data.longitude && (
                <InfoRow label="Koordinat">
                  <a href={`https://maps.google.com/?q=${data.latitude},${data.longitude}`} target="_blank" rel="noreferrer" style={{ fontSize: 12, color: "#233897" }}>
                    {data.latitude}, {data.longitude} ↗
                  </a>
                </InfoRow>
              )}
            </Section>

            <Section title="Lampiran" icon={Paperclip} badge={files.length} defaultOpen={files.length > 0}>
              {files.length === 0 ? (
                <div style={{ padding: "16px 0", fontSize: 13, color: "#6b7280" }}>Tidak ada lampiran.</div>
              ) : (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8, paddingTop: 10 }}>
                  {files.map((f) => (
                    <a key={f.file_id} href={getFileUrl(f.path_file)} target="_blank" rel="noreferrer" className="file-chip">
                      <Paperclip size={12} /> {f.nama_file || "Dokumen"}
                    </a>
                  ))}
                </div>
              )}
            </Section>

            <Section title="Validasi Laporan" icon={CheckCircle}>
              {valLocked ? (
                <div style={{ paddingTop: 8 }}>
                  <div style={{ fontSize: 13, display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ color: "#6b7280" }}>Status:</span>
                    <Badge cfg={svCfg}><svCfg.Icon size={11} /> {svCfg.label}</Badge>
                  </div>
                  {data.feedback_admin && (
                    <div style={{ marginTop: 10, padding: "10px 14px", background: "#f8fafc", border: "1px solid #e5e7eb", borderRadius: 8, fontSize: 13, color: "#374151" }}>
                      <span style={{ fontWeight: 600, color: "#6b7280", fontSize: 11, textTransform: "uppercase", letterSpacing: ".05em" }}>Feedback Admin</span>
                      <div style={{ marginTop: 4 }}>{data.feedback_admin}</div>
                    </div>
                  )}
                </div>
              ) : (
                <div style={{ paddingTop: 8 }}>
                  {laporanType === "PK" && (approvalStatus || "") !== "disetujui" && (
                    <div style={{ background: "#fef3c7", border: "1px solid #fcd34d", borderRadius: 8, padding: "10px 14px", fontSize: 13, color: "#92400e", marginBottom: 16, display: "flex", alignItems: "center", gap: 8 }}>
                      <Clock size={14} /> Menunggu persetujuan Kepala Kesbangpol Kabupaten/Kota.
                    </div>
                  )}
                  <div style={{ marginBottom: 12 }}>
                    <label style={{ fontSize: 12, fontWeight: 600, color: "#6b7280", display: "block", marginBottom: 6 }}>Status Validasi</label>
                    <select className="det-input" value={valStatus} onChange={e => setValStatus(e.target.value)} disabled={savingVal || (laporanType === "PK" && (approvalStatus || "") !== "disetujui")}>
                      <option value="">Pilih Status</option>
                      <option value="diterima">Diterima</option>
                      {laporanType === "PK" && <option value="ditolak">Ditolak</option>}
                    </select>
                  </div>
                  {valStatus === "ditolak" && (
                    <div style={{ marginBottom: 12 }}>
                      <label style={{ fontSize: 12, fontWeight: 600, color: "#6b7280", display: "block", marginBottom: 6 }}>Feedback Admin <span style={{color:"#ef4444"}}>*</span></label>
                      <textarea className="det-input" rows={2} placeholder="Wajib diisi alasan penolakan" value={valFeedback} onChange={e => setValFeedback(e.target.value)} disabled={savingVal} style={{ minHeight: 42 }} />
                    </div>
                  )}
                  {valStatus === "diterima" && laporanType === "PK" && (
                    <>
                      <div style={{ marginBottom: 12 }}>
                        <label style={{ fontSize: 12, fontWeight: 600, color: "#6b7280", display: "block", marginBottom: 6 }}>Kerawanan Final <span style={{color:"#ef4444"}}>*</span></label>
                        <select className="det-input" value={valKerawanan} onChange={e => setValKerawanan(e.target.value)} disabled={savingVal}>
                          <option value="">Pilih Kerawanan</option>
                          <option value="rendah">Rendah</option>
                          <option value="sedang">Sedang</option>
                          <option value="tinggi">Tinggi</option>
                        </select>
                      </div>
                      <div style={{ marginBottom: 12 }}>
                        <label style={{ fontSize: 12, fontWeight: 600, color: "#6b7280", display: "block", marginBottom: 6 }}>Penindaklanjut <span style={{color:"#ef4444"}}>*</span></label>
                        <select className="det-input" value={tlForm.tindak_lanjut} onChange={e => setTlForm(p => ({ ...p, tindak_lanjut: e.target.value }))} disabled={savingVal}>
                          <option value="">Pilih</option>
                          <option value="Gubernur/Forkopimda">Gubernur / Forkopimda</option>
                          <option value="Kominda">Kominda</option>
                          <option value="Instansi Terkait">Instansi Terkait</option>
                          <option value="Bupati/Walikota">Bupati / Walikota</option>
                          <option value="Lainnya">Lainnya…</option>
                        </select>
                        {tlForm.tindak_lanjut === "Lainnya" && (
                          <input type="text" className="det-input" style={{ marginTop: 8 }} placeholder="Tuliskan penindaklanjut" value={tlForm.tindak_lanjut_custom} onChange={e => setTlForm(p => ({ ...p, tindak_lanjut_custom: e.target.value }))} disabled={savingVal} />
                        )}
                      </div>
                      <div style={{ marginBottom: 12 }}>
                        <label style={{ fontSize: 12, fontWeight: 600, color: "#6b7280", display: "block", marginBottom: 6 }}>Deskripsi Tindakan <span style={{color:"#ef4444"}}>*</span></label>
                        <textarea className="det-input" rows={3} placeholder="Jelaskan tindakan yang akan diambil" value={tlForm.deskripsi_tindakan} onChange={e => setTlForm(p => ({ ...p, deskripsi_tindakan: e.target.value }))} disabled={savingVal} style={{ minHeight: 60 }} />
                      </div>
                    </>
                  )}
                  {successMsg && (
                    <div style={{ marginBottom: 12, padding: "12px 16px", background: "#dcfce7", border: "1px solid #86efac", borderRadius: 8, fontSize: 13, color: "#166534", display: "flex", alignItems: "center", gap: 8, fontWeight: 600 }}>
                      <span style={{ fontSize: 16 }}>✓</span> {successMsg}
                    </div>
                  )}
                  <button type="button" className="det-btn det-btn-primary" onClick={doValidate} disabled={savingVal || (laporanType === "PK" && (approvalStatus || "") !== "disetujui")} style={{ width: "100%", justifyContent: "center" }}>
                    {savingVal ? "Menyimpan..." : "Simpan Validasi"}
                  </button>
                </div>
              )}
              {laporanType === "PK" && data.status_validasi === "diterima" && !selesaiAt && (
                <div style={{ marginTop: 16, paddingTop: 16, borderTop: "1px solid #f3f4f6" }}>
                  <div style={{ fontSize: 12, color: "#6b7280", marginBottom: 10 }}>
                    Case close membutuhkan dokumen <strong>Surat Damai / Berita Acara</strong> pada tindak lanjut.
                  </div>
                  <button type="button" className="det-btn det-btn-danger" onClick={handleCaseClose} disabled={closingCase || !hasFinalDoc} style={{ width: "100%", justifyContent: "center" }}>
                    {closingCase ? "Memproses..." : "Tandai Laporan Selesai (Case Close)"}
                  </button>
                  {!hasFinalDoc && <div style={{ fontSize: 12, color: "#9ca3af", marginTop: 6, textAlign: "center" }}>Belum ada dokumen Surat Damai / Berita Acara.</div>}
                </div>
              )}
            </Section>



            {laporanType === "PK" && (
              <Section title="Tindak Lanjut" icon={FileCheck2} badge={instruksiList.length} defaultOpen={instruksiList.length > 0} action={data?.status_validasi === "diterima" && !selesaiAt ? <button type="button" className="det-btn det-btn-primary" onClick={openTlModal}><Plus size={14} /> Tambah Instruksi</button> : null}>
                {instruksiList.length === 0 ? (
                  <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 0" }}>
                    <div style={{ width: 36, height: 36, borderRadius: 8, background: "#f3f4f6", display: "flex", alignItems: "center", justifyContent: "center" }}><Info size={16} color="#9ca3af" /></div>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600, color: "#374151" }}>Belum ada instruksi tindak lanjut</div>
                      <div style={{ fontSize: 12, color: "#6b7280" }}>Tambahkan instruksi setelah laporan diterima.</div>
                    </div>
                  </div>
                ) : (
                  instruksiList.map((instruksi) => {
                    const tlFiles = Array.isArray(instruksi.files) ? instruksi.files : [];
                    return (
                      <div key={instruksi.instruksi_id} className="instruksi-card">
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
                          <div>
                            <div style={{ fontSize: 13, fontWeight: 700, color: "#111827" }}>{instruksi.tindak_lanjut_custom || instruksi.tindak_lanjut || "-"}</div>
                                <div style={{ fontSize: 12, color: "#6b7280", marginTop: 2 }}>{formatDateTime(instruksi.created_at)}</div>
                          </div>
                        </div>
                        <button onClick={() => setEditInstruksi({ instruksi_id: instruksi.instruksi_id, tindak_lanjut: instruksi.tindak_lanjut, deskripsi_tindakan: instruksi.deskripsi_tindakan })} style={{ fontSize: 11, padding: '3px 10px', borderRadius: 6, border: '1px solid #d1d5db', background: '#f9fafb', cursor: 'pointer', marginBottom: 8 }}>Edit</button>
                        {instruksi.deskripsi_tindakan && <div style={{ fontSize: 13, color: "#374151", marginBottom: 10, lineHeight: 1.6 }}>{instruksi.deskripsi_tindakan}</div>}
                        {tlFiles.length > 0 && (
                          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                            {tlFiles.map((f) => (
                              <div key={f.file_id} style={{ display: "flex", alignItems: "center", gap: 4 }}>
                                <a href={getFileUrl(f.path_file)} target="_blank" rel="noreferrer" className="file-chip">
                                  <Paperclip size={11} /> {f.nama_file || "Dokumen"}
                                  {f.jenis_dokumen && <span style={{ opacity: .6 }}>· {f.jenis_dokumen}</span>}
                                </a>
                                {!selesaiAt && (
                                  <button type="button" style={{ background: "none", border: "none", cursor: "pointer", color: "#b91c1c", padding: "2px 4px" }} onClick={() => handleDeleteFileTL(f.file_id)} title="Hapus file">
                                    <Trash2 size={12} />
                                  </button>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </Section>
            )}

            {laporanType === "PK" && (
              <Section title="Riwayat Tindak Lanjut" icon={History} badge={instruksiList.length} defaultOpen={instruksiList.length > 0}>
                <RiwayatTindakLanjut
                  instruksiList={instruksiList}
                  kerawananAwal={data?.kerawanan}
                  formatDateTime={formatDateTime}
                  onKonfirmasi={handleKonfirmasiKerawanan}
                  kerawananSaat={data?.kerawanan}
                />
              </Section>
            )}

            <div style={{ border: "1px solid #e5e7eb", borderRadius: 10, padding: "12px 16px", background: "#f8fafc", fontSize: 12, color: "#9ca3af", display: "flex", gap: 24 }}>
              <span>Dibuat: {formatDateTime(data.created_at)}</span>
              <span>Diperbarui: {formatDateTime(data.updated_at)}</span>
            </div>
          </>
        )}
      </div>

      {editInstruksi && (
        <div style={{ position:'fixed',inset:0,background:'rgba(0,0,0,.4)',zIndex:1000,display:'flex',alignItems:'center',justifyContent:'center' }}>
          <div style={{ background:'#fff',borderRadius:12,padding:24,width:400,maxWidth:'90vw' }}>
            <div style={{ fontWeight:700,fontSize:15,marginBottom:16,color:"#111827" }}>Edit Instruksi</div>
            <div style={{ marginBottom:12 }}>
              <label style={{ fontSize:12,fontWeight:600,color:'#6b7280',display:'block',marginBottom:5 }}>Tindak Lanjut</label>
              <select style={{ width:'100%',padding:'8px',borderRadius:6,border:'1px solid #d1d5db' }} value={editInstruksi.tindak_lanjut || ''} onChange={e => setEditInstruksi(p => ({...p, tindak_lanjut: e.target.value}))}>
                <option value="">Pilih...</option>
                <option value="Gubernur/Forkopimda">Gubernur/Forkopimda</option>
                <option value="Kominda">Kominda</option>
                <option value="Instansi Terkait">Instansi Terkait</option>
                <option value="Bupati/Walikota">Bupati/Walikota</option>
                <option value="Lainnya">Lainnya</option>
              </select>
                  {editInstruksi.tindak_lanjut === "Lainnya" && (
                    <input type="text" style={{ width:"100%",marginTop:8,padding:"8px",borderRadius:6,border:"1px solid #d1d5db",fontSize:13 }} placeholder="Tuliskan penindaklanjut..." value={editInstruksi.tindak_lanjut_custom || ""} onChange={e => setEditInstruksi(p => ({...p, tindak_lanjut_custom: e.target.value}))} />
                  )}
            </div>
            <textarea rows={4} style={{ width:'100%',marginBottom:12,padding:8,borderRadius:6,border:'1px solid #d1d5db' }} value={editInstruksi.deskripsi_tindakan || ''} onChange={e => setEditInstruksi(p => ({...p, deskripsi_tindakan: e.target.value}))} placeholder='Deskripsi tindakan...' />
            <div style={{ display:'flex',gap:8,justifyContent:'flex-end' }}>
              <button onClick={() => setEditInstruksi(null)} style={{ padding:'7px 16px',borderRadius:8,border:'1px solid #d1d5db',background:'#f9fafb',cursor:'pointer' }}>Batal</button>
              <button onClick={handleUpdateInstruksi} style={{ padding:'7px 16px',borderRadius:8,border:'none',background:'#1d4ed8',color:'#fff',cursor:'pointer' }}>Simpan</button>
            </div>
          </div>
        </div>
      )}

      {tlOpen && (
        <div className="modal-backdrop" onClick={() => setTlOpen(false)}>
          <div className="modal-box" style={{ maxWidth: 480 }} onClick={e => e.stopPropagation()}>
            <div style={{ padding: "16px 20px", borderBottom: "1px solid #f1f5f9", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div>
                <div style={{ fontSize: 11, fontWeight: 600, textTransform: "uppercase", letterSpacing: ".08em", color: "#94a3b8", marginBottom: 2 }}>Laporan PK</div>
                <div style={{ fontSize: 15, fontWeight: 700, color: "#0f172a" }}>Tambah Instruksi Tindak Lanjut</div>
              </div>
              <button type="button" onClick={() => setTlOpen(false)} style={{ width: 30, height: 30, borderRadius: 8, background: "#f1f5f9", border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "#64748b" }}>
                <X size={13} />
              </button>
            </div>
            <div style={{ padding: "18px 20px", display: "flex", flexDirection: "column", gap: 14 }}>
              <div>
                <label style={{ fontSize: 11.5, fontWeight: 600, color: "#475569", display: "block", marginBottom: 5 }}>Penindaklanjut <span style={{ color: "#ef4444" }}>*</span></label>
                <select className="det-input" value={tlForm.tindak_lanjut} onChange={e => setTlForm(p => ({ ...p, tindak_lanjut: e.target.value }))}>
                  <option value="">Pilih</option>
                  <option value="Gubernur/Forkopimda">Gubernur / Forkopimda</option>
                  <option value="Kominda">Kominda</option>
                  <option value="Instansi Terkait">Instansi Terkait</option>
                  <option value="Bupati/Walikota">Bupati / Walikota</option>
                  <option value="Lainnya">Lainnya…</option>
                </select>
                {tlForm.tindak_lanjut === "Lainnya" && (
                  <input type="text" className="det-input" style={{ marginTop: 8 }} placeholder="Tuliskan penindaklanjut" value={tlForm.tindak_lanjut_custom} onChange={e => setTlForm(p => ({ ...p, tindak_lanjut_custom: e.target.value }))} />
                )}
              </div>
              <div>
                <label style={{ fontSize: 11.5, fontWeight: 600, color: "#475569", display: "block", marginBottom: 5 }}>Deskripsi Tindakan <span style={{ color: "#ef4444" }}>*</span></label>
                <textarea className="det-input" rows={4} placeholder="Jelaskan tindakan yang akan diambil…" value={tlForm.deskripsi_tindakan} onChange={e => setTlForm(p => ({ ...p, deskripsi_tindakan: e.target.value }))} />
              </div>
              <div style={{ background: "#f0f9ff", border: "1px solid #7dd3fc", borderRadius: 8, padding: "10px 12px", fontSize: 12, color: "#0369a1" }}>
                <strong>📝 Catatan:</strong> Kabupaten/Kota akan mengunggah dokumen tindak lanjut (hasil, surat damai, dll) ke instruksi ini setelah membuatnya.
              </div>
            </div>
            <div style={{ padding: "12px 20px 18px", borderTop: "1px solid #f1f5f9", display: "flex", gap: 8, justifyContent: "flex-end" }}>
              <button type="button" className="det-btn det-btn-outline" onClick={() => setTlOpen(false)}>Batal</button>
              <button type="button" className="det-btn det-btn-primary" disabled={tlSaving} onClick={saveTindakLanjut}>
                {tlSaving ? "Menyimpan…" : "Simpan Instruksi"}
              </button>
            </div>
          </div>
        </div>
      )}

      <UserDetailModal
        open={userDetailOpen}
        onClose={() => setUserDetailOpen(false)}
        loading={userDetailLoading}
        user={userDetail}
      />
    <ConfirmModal
        open={confirmModal.open}
        title={confirmModal.title}
        message={confirmModal.message}
        confirmText={confirmModal.confirmText}
        confirmColor={confirmModal.confirmColor}
        onConfirm={confirmModal.onConfirm}
        onCancel={() => setConfirmModal(m => ({...m, open: false}))}
      />
      </DashboardLayout>
  );
}

export default function Page(props) { return <Suspense fallback={null}><AdminLaporanDetailPageInner {...props} /></Suspense>; }



