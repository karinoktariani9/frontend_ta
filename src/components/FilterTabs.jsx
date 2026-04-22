"use client";
import React from "react";

export default function FilterTabs({ activeTab = "PK", onChangeTab, children }) {
  const tabs = [
    { key: "PK", label: "Potensi Konflik" },
    { key: "SD", label: "Situasi Daerah" },
  ];
  return (
    <div className="bg-white border rounded shadow-sm mb-3">
      <div className="d-flex align-items-center justify-content-between px-3 py-2 border-bottom">
        <div className="nav nav-tabs border-0">
          {tabs.map((t) => (
            <button
              key={t.key}
              className={`nav-link ${activeTab === t.key ? "active" : ""}`}
              onClick={() => onChangeTab && onChangeTab(t.key)}
              type="button"
              style={{ cursor: "pointer" }}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>
      <div className="p-3">
        {children}
      </div>
    </div>
  );
}
