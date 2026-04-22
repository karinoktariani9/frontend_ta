import React from "react";

export type StatCardVariant = "neutral" | "info" | "warning" | "danger" | "success";

export type StatCardProps = {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  variant: StatCardVariant;
  subtitle?: string;
};

const variantStyles: Record<StatCardVariant, { valueClass: string; iconBg: string }> = {
  neutral: { valueClass: "text-dark", iconBg: "#f3f4f6" },
  info: { valueClass: "text-primary", iconBg: "#e7f0ff" },
  warning: { valueClass: "text-warning", iconBg: "#fff3e7" },
  danger: { valueClass: "text-danger", iconBg: "#fff1f1" },
  success: { valueClass: "text-success", iconBg: "#e9fbf0" },
};

export default function StatCard({ title, value, icon, variant, subtitle }: StatCardProps) {
  const v = variantStyles[variant] || variantStyles.neutral;
  const aria = `${title}: ${value}`;

  return (
    <section className="card h-100 border shadow-sm" aria-label={aria}>
      <div
        className="card-body d-flex align-items-center gap-3"
        style={{ padding: 18, borderRadius: 16 }}
      >
        <div
          className="d-flex align-items-center justify-content-center rounded"
          style={{ width: 52, height: 52, background: v.iconBg, flex: "0 0 52px" }}
          aria-hidden="true"
        >
          {icon}
        </div>
        <div className="d-flex flex-column min-w-0" style={{ lineHeight: 1.15 }}>
          <small
            className="text-uppercase text-muted fw-semibold text-truncate"
            style={{ letterSpacing: "0.08em", fontSize: 11 }}
          >
            {title}
          </small>
          <div className={`h3 fw-bold mb-0 ${v.valueClass}`} style={{ lineHeight: 1.1 }}>
            {value}
          </div>
          {subtitle ? (
            <small className="text-muted text-truncate" style={{ marginTop: 2, fontSize: 12 }}>
              {subtitle}
            </small>
          ) : null}
        </div>
      </div>
    </section>
  );
}
