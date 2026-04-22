export default function StatCard({ title, value, icon, variant = "primary" }) {
  const variants = {
    primary: { bg: "#eff6ff", color: "#1d4ed8", border: "#bfdbfe" },
    warning: { bg: "#fffbeb", color: "#b45309", border: "#fde68a" },
    success: { bg: "#f0fdf4", color: "#15803d", border: "#bbf7d0" },
    info:    { bg: "#f0f9ff", color: "#0369a1", border: "#bae6fd" },
    danger:  { bg: "#fef2f2", color: "#dc2626", border: "#fecaca" },
  };
  const v = variants[variant] || variants.primary;
  return (
    <div style={{ background: v.bg, border: `1.5px solid ${v.border}`, borderRadius: 14, padding: "20px 22px", display: "flex", alignItems: "center", gap: 16 }}>
      <div style={{ width: 48, height: 48, borderRadius: 12, background: "#fff", border: `1.5px solid ${v.border}`, display: "flex", alignItems: "center", justifyContent: "center", color: v.color, flexShrink: 0 }}>
        {icon}
      </div>
      <div>
        <div style={{ fontSize: 10.5, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".09em", color: v.color, opacity: .8, marginBottom: 4 }}>{title}</div>
        <div style={{ fontSize: 28, fontWeight: 800, color: v.color, lineHeight: 1 }}>{value ?? 0}</div>
      </div>
    </div>
  );
}
