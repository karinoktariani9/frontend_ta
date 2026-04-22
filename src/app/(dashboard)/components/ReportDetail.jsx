"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

export default function ReportDetail({
  type, // 'PK' | 'SD'
  data, // detail object with lokasi, fields
  files = [],
  role = "fkdm", // 'fkdm' | 'ksb'
  canEdit = false,
  onEdit, // () => void
  onSave, // () => void (optional)
  onCancel, // () => void (optional)
  onPrint, // () => void (optional)
  onDelete, // () => void (optional)
  isEditing = false,
  form = null,
  setForm = () => {},
  extraRightTop = null, // node for right-top extra actions (e.g., tindak lanjut button)
}) {
  const [mapOpen, setMapOpen] = useState(false);
  const mapRef = useRef(null);
  const mapContainerRef = useRef(null);

  const judul = isEditing ? (form?.judul ?? "") : (data?.judul || "-");
  const subjudul = type === 'PK' ? 'Potensi Konflik' : 'Situasi Daerah';

  const tanggalStr = useMemo(() => {
    const t = isEditing ? (form?.tanggal || data?.tanggal) : data?.tanggal;
    return t ? new Date(t).toLocaleDateString('id-ID') : '-';
  }, [data, form, isEditing]);

  const kabupaten = data?.lokasi?.kabupaten?.nama_kabupaten
    || data?.lokasi?.nagari?.kecamatan?.kabupaten?.nama_kabupaten
    || data?.lokasi?.kabupaten_nama
    || null;

  const lokasiLabel = useMemo(() => {
    const raw = data?.lokasi;
    if (typeof raw === 'string') return raw || '-';
    if (!raw) return '-';

    const l = raw;
    const kab = l?.nagari?.kecamatan?.kabupaten?.nama_kabupaten
      || l?.kabupaten?.nama_kabupaten
      || l?.kabupaten_nama
      || l?.nama_kabupaten;
    const kec = l?.nagari?.kecamatan?.nama_kecamatan
      || l?.kecamatan?.nama_kecamatan
      || l?.nama_kecamatan;
    const nag = l?.nagari?.nama_nagari
      || l?.nama_nagari;
    const alamat = l?.nama_lokasi || l?.alamat_lengkap || l?.alamat;

    // Prefer explicit alamat; otherwise show "Nagari, Kec. ..." if available
    if (alamat && alamat.trim() !== '') return alamat;
    if (nag || kec) {
      const parts = [];
      if (nag) parts.push(nag);
      if (kec) parts.push(`Kec. ${kec}`);
      return parts.join(', ');
    }
    return kab || '-';
  }, [data]);

  const lat = data?.lokasi?.latitude;
  const lng = data?.lokasi?.longitude;
  const hasCoord = lat != null || lng != null;

  const loadScript = useCallback((src) => {
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.onload = resolve;
      s.onerror = reject;
      document.body.appendChild(s);
    });
  }, []);

  const loadCss = useCallback((href) => {
    return new Promise((resolve, reject) => {
      const l = document.createElement('link');
      l.rel = 'stylesheet';
      l.href = href;
      l.onload = resolve;
      l.onerror = reject;
      document.head.appendChild(l);
    });
  }, []);

  // On-demand load Leaflet when modal opens
  useEffect(() => {
    if (!mapOpen) return;
    let cancelled = false;
    async function setup() {
      try {
        if (!window.L) {
          await Promise.all([
            loadCss('https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'),
            loadScript('https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'),
          ]);
        }
        if (cancelled || !mapContainerRef.current || !window.L) return;
        const center = [Number(lat) || 0, Number(lng) || 0];
        mapRef.current = window.L.map(mapContainerRef.current).setView(center, 12);
        window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 19,
          attribution: '&copy; OpenStreetMap'
        }).addTo(mapRef.current);
        if (Number.isFinite(Number(lat)) && Number.isFinite(Number(lng))) {
          window.L.marker(center).addTo(mapRef.current);
        }
        setTimeout(() => { try { mapRef.current?.invalidateSize(); } catch {} }, 100);
      } catch {}
    }
    setup();
    return () => { cancelled = true; try { mapRef.current?.remove(); } catch{} };
  }, [mapOpen, lat, lng, loadCss, loadScript]);

  const ker = isEditing ? (form?.kerawanan ?? data?.kerawanan ?? data?.tingkat_rawan) : (data?.kerawanan || data?.tingkat_rawan || '-');
  const kerClass = ker === '-' ? 'text-bg-secondary' : (/tinggi/i.test(String(ker)) ? 'text-bg-danger' : /sedang/i.test(String(ker)) ? 'text-bg-warning' : 'text-bg-success');

  const statusValidasi = data?.status_validasi || '-';
  const statusValidasiClass = /valid|diterima/i.test(statusValidasi) ? 'text-bg-success' : (/tolak|ditolak/i.test(statusValidasi) ? 'text-bg-danger' : 'text-bg-secondary');

  const feedbackAdmin = (data?.feedback_admin ?? '').toString().trim();

  const statusTL = data?.status_laporan || '-';
  const statusTLClass = /selesai/i.test(statusTL) ? 'text-bg-success' : (/proses/i.test(statusTL) ? 'text-bg-warning' : 'text-bg-secondary');

  // Helper to normalize attachment URL (prefix backend baseURL if needed)
  const resolveFileUrl = (f) => {
    try {
      const api = require('@/lib/axios').default || require('@/lib/axios');
      const base = api?.defaults?.baseURL || '';
      let href = f.url || f.link || f.file_url || f.path || '#';
      if (href && href.startsWith('/') && base) {
        return base.replace(/\/$/, '') + href;
      }
      return href;
    } catch {
      return f.url || f.link || f.file_url || f.path || '#';
    }
  };

  return (
    <div className="report-detail">
      <style jsx>{`
        .report-detail { max-width: 100%; font-size: 16px; }
        .summary-card { background: #f8fafc; border: 1px solid #e5e7eb; }
        .pill { border-radius: 9999px; }
        .info-row { align-items: flex-start; gap: 8px; }
        .label { color: #111827; flex: 0 0 34%; max-width: 220px; }
        .value { color: #111827 !important; flex: 1; min-width: 0; white-space: pre-wrap; overflow-wrap: anywhere; word-break: break-word; }
        .value * { color: #111827 !important; white-space: inherit; overflow-wrap: inherit; word-break: inherit; }
        .value pre {
          display: block;
          white-space: pre-wrap !important;
          overflow-wrap: anywhere !important;
          word-break: break-word !important;
          max-width: 100%;
          overflow-x: hidden !important;
        }
        .small-muted { font-size: 13px; color: #6b7280; }

        /* Prevent horizontal scroll without clipping shadows */
        .summary-card,
        .border.rounded { max-width: 100%; }

        /* Flex children in summary must be allowed to shrink */
        .summary-left { min-width: 0; }

        /* Links/long tokens shouldn't force page width */
        a { overflow-wrap: anywhere; word-break: break-word; }

        /* Responsif: pada layar sempit, tumpuk label di atas nilai agar teks lebih mudah dibaca */
        @media (max-width: 576px) {
          .info-row { flex-direction: column; align-items: flex-start; }
          .label { flex: 0 0 auto; max-width: 100%; width: 100%; }
          .value { width: 100%; }
        }
      `}</style>

      {/* A) Summary Card */}
      <div className="summary-card rounded p-3 p-md-4 mb-3 d-flex align-items-start justify-content-between gap-3">
        <div className="summary-left">
          <div className="fw-bold text-dark" style={{ fontSize: 20 }}>
            {isEditing ? (
              <input
                type="text"
                className="form-control form-control-sm"
                value={form?.judul ?? ''}
                onChange={(e) => setForm((prev) => ({ ...prev, judul: e.target.value }))}
                placeholder={type === 'PK' ? 'Objek konflik' : 'Judul laporan'}
              />
            ) : (
              judul
            )}
          </div>
          <div className="small-muted text-dark">{subjudul}</div>
          <div className="small-muted mt-2">
            {isEditing ? (
              <input
                type="date"
                className="form-control form-control-sm d-inline-block"
                style={{ maxWidth: 180 }}
                value={form?.tanggal || (data?.tanggal ? new Date(data.tanggal).toISOString().slice(0, 10) : '')}
                onChange={(e) => setForm((prev) => ({ ...prev, tanggal: e.target.value }))}
              />
            ) : (
              <span>{tanggalStr}</span>
            )}
            {kabupaten ? <span>{" \u2022 "}{kabupaten}</span> : null}
            {data?.pelapor || data?.fkdm?.nama || data?.ksb?.nama ? <span>{" \u2022 "}{data?.pelapor || data?.fkdm?.nama || data?.ksb?.nama}</span> : null}
          </div>
        </div>
        <div className="d-flex flex-wrap gap-1 justify-content-end">
          {ker && ker !== '-' ? <span className={`badge fw-semibold pill ${kerClass}`}>{ker}</span> : null}
          {statusValidasi ? <span className={`badge fw-semibold pill ${statusValidasiClass}`}>{statusValidasi}</span> : null}
          {statusTL && type === 'PK' ? <span className={`badge fw-semibold pill ${statusTLClass}`}>{statusTL}</span> : null}
        </div>
      </div>

      {/* B) Detail konten: ditumpuk vertikal agar lebih lega */}
      <div className="border rounded p-3 bg-white mb-3">
        <div className="fw-semibold mb-2 text-dark">Informasi</div>
        <div className="d-flex py-1 border-bottom info-row">
          <div className="label">Jenis Laporan</div>
          <div className="value">{subjudul}</div>
        </div>
        <div className="d-flex py-1 border-bottom info-row">
          <div className="label">Tanggal</div>
          <div className="value">{tanggalStr}</div>
        </div>
        <div className="d-flex py-1 border-bottom info-row">
          <div className="label">Kabupaten/Kota</div>
          <div className="value">{data?.wilayah_kerja || kabupaten || '-'}</div>
        </div>

        <div className="d-flex py-1 border-bottom info-row">
          <div className="label">Status Validasi</div>
          <div className="value">
            <span className={`badge fw-semibold pill ${statusValidasiClass}`}>{statusValidasi}</span>
          </div>
        </div>

        <div className="fw-semibold mt-3 mb-1 text-dark">Lokasi</div>
        <div className="d-flex py-1 info-row">
          <div className="label">Alamat/Nama</div>
          <div className="value">{lokasiLabel}</div>
        </div>
        <div className="d-flex py-1 info-row">
          <div className="label">Kecamatan</div>
          <div className="value">{data?.lokasi?.nagari?.kecamatan?.nama_kecamatan || data?.lokasi?.kecamatan?.nama_kecamatan || data?.lokasi?.nama_kecamatan || '-'}</div>
        </div>
        <div className="d-flex py-1 info-row">
          <div className="label">Nagari/Desa</div>
          <div className="value">{data?.lokasi?.nagari?.nama_nagari || data?.lokasi?.nama_nagari || '-'}</div>
        </div>
        {hasCoord ? (
          <div className="d-flex align-items-center justify-content-between mt-1">
            <div className="small-muted">Lat: {lat ?? '-'}  b7 Lng: {lng ?? '-'}</div>
            <button type="button" className="btn btn-light btn-sm" onClick={()=>setMapOpen(true)}>Lihat di Peta</button>
          </div>
        ) : null}
      </div>

      <div className="border rounded p-3 bg-white mb-3">
        <div className="fw-semibold mb-2 text-dark">Isi Laporan</div>
        {type === 'PK' ? (
          <div className="d-flex flex-column gap-2">
            <Field label="Jenis Potensi" value={isEditing ? (
              <input className="form-control form-control-sm" value={form?.jenis_potensi || ''} onChange={(e)=>setForm(prev=>({...prev, jenis_potensi:e.target.value}))} />
            ) : (data?.jenis_potensi || '-')} />
            <Field label="Kerawanan" value={isEditing ? (
              <input className="form-control form-control-sm" value={form?.kerawanan || ''} onChange={(e)=>setForm(prev=>({...prev, kerawanan:e.target.value}))} />
            ) : (data?.kerawanan || '-')} />
            <Field label="Kronologis" value={isEditing ? (
              <textarea className="form-control form-control-sm" rows={4} value={form?.kronologis ?? form?.kronologi ?? ''} onChange={(e)=>setForm(prev=>({...prev, kronologis:e.target.value}))} />
            ) : (
              <div
                className="mb-0"
                style={{
                  whiteSpace: 'pre-wrap',
                  overflowWrap: 'anywhere',
                  wordBreak: 'break-word',
                  overflowX: 'hidden',
                }}
              >
                {data?.kronologis || data?.kronologi || '-'}
              </div>
            )} />
            <Field label="Pihak yang Berkonflik" value={isEditing ? (
              <input className="form-control form-control-sm" value={form?.pihak_berkonflik || ''} onChange={(e)=>setForm(prev=>({...prev, pihak_berkonflik:e.target.value}))} />
            ) : (data?.pihak_berkonflik || '-')} />
            <Field label="Upaya Penyelesaian" value={isEditing ? (
              <textarea className="form-control form-control-sm" rows={3} value={form?.upaya_penyelesaian || ''} onChange={(e)=>setForm(prev=>({...prev, upaya_penyelesaian:e.target.value}))} />
            ) : (
              <div
                className="mb-0"
                style={{
                  whiteSpace: 'pre-wrap',
                  overflowWrap: 'anywhere',
                  wordBreak: 'break-word',
                  overflowX: 'hidden',
                }}
              >
                {data?.upaya_penyelesaian || '-'}
              </div>
            )} />
          </div>
        ) : (
          <div className="d-flex flex-column gap-2">
            <Field label="Klasifikasi" value={isEditing ? (
              <input className="form-control form-control-sm" value={form?.klasifikasi || ''} onChange={(e)=>setForm(prev=>({...prev, klasifikasi:e.target.value}))} />
            ) : (data?.klasifikasi || '-')} />
            {ker && ker !== '-' ? (
              <Field label="Kerawanan" value={isEditing ? (
                <input className="form-control form-control-sm" value={form?.kerawanan || ''} onChange={(e)=>setForm(prev=>({...prev, kerawanan:e.target.value}))} />
              ) : (ker)} />
            ) : null}
            <Field label="Deskripsi/Uraian" value={isEditing ? (
              <textarea className="form-control form-control-sm" rows={4} value={form?.deskripsi_laporan || ''} onChange={(e)=>setForm(prev=>({...prev, deskripsi_laporan:e.target.value}))} />
            ) : (
              <div
                className="mb-0"
                style={{
                  whiteSpace: 'pre-wrap',
                  overflowWrap: 'anywhere',
                  wordBreak: 'break-word',
                  overflowX: 'hidden',
                }}
              >
                {data?.deskripsi_laporan || '-'}
              </div>
            )} />
            <Field label="Catatan" value={isEditing ? (
              <textarea className="form-control form-control-sm" rows={2} value={form?.catatan || ''} onChange={(e)=>setForm(prev=>({...prev, catatan:e.target.value}))} />
            ) : (
              <div
                className="mb-0"
                style={{
                  whiteSpace: 'pre-wrap',
                  overflowWrap: 'anywhere',
                  wordBreak: 'break-word',
                  overflowX: 'hidden',
                }}
              >
                {data?.catatan || '-'}
              </div>
            )} />
          </div>
        )}

        {/* Feedback admin (ditampilkan untuk laporan yang ditolak) */}
        {data?.feedback_admin && /tolak|ditolak/i.test(statusValidasi) && !isEditing && (
          <Field
            label="Feedback Admin"
            value={(
              <div
                className="mb-0"
                style={{
                  whiteSpace: 'pre-wrap',
                  overflowWrap: 'anywhere',
                  wordBreak: 'break-word',
                  overflowX: 'hidden',
                }}
              >
                {data.feedback_admin}
              </div>
            )}
          />
        )}
      </div>

      <div className="d-flex gap-2 flex-wrap mt-3">
        {isEditing ? (
          <>
            {onSave ? <button className="btn btn-primary btn-sm" onClick={onSave}>Simpan</button> : null}
            {onCancel ? <button className="btn btn-light btn-sm" onClick={onCancel}>Batal</button> : null}
          </>
        ) : (
          <>
            {canEdit ? <button className="btn btn-outline-primary btn-sm" onClick={onEdit}>Ubah</button> : null}
            {onDelete ? <button className="btn btn-outline-danger btn-sm" onClick={onDelete}>Hapus</button> : null}
          </>
        )}
      </div>

      {/* C) Attachments & History (hanya untuk non-admin). Untuk admin, bagian ini digambar di halaman detail sendiri di paling bawah. */}
      {role !== 'admin' && (
        <div className="mt-3 row g-3">
          <div className="col-12 col-lg-7 order-2 order-lg-1" style={{ minWidth: 0 }}>
            <div className="border rounded p-3 bg-white">
              <div className="fw-semibold mb-2 text-dark">Lampiran</div>
              {Array.isArray(files) && files.length ? (
                <ul className="mb-0">
                  {files.map((f, i) => {
                    const name = f.nama || f.nama_file || f.filename || `Berkas ${i+1}`;
                    const href = resolveFileUrl(f);
                    return (
                      <li key={i} className="small"><a href={href} target="_blank" rel="noreferrer">{name}</a></li>
                    );
                  })}
                </ul>
              ) : (
                <div className="small text-muted">Tidak ada lampiran</div>
              )}
            </div>
          </div>
          <div className="col-12 col-lg-5 order-1 order-lg-2" style={{ minWidth: 0 }}>
            <div className="border rounded p-3 bg-white">
              {extraRightTop ? (
                // Jika halaman menyediakan komponen Riwayat kustom (mis. kartu lengkap), gunakan itu saja
                extraRightTop
              ) : (
                <>
                  <div className="d-flex align-items-center justify-content-between mb-2">
                    <div className="fw-semibold text-dark">Riwayat</div>
                  </div>
                  <div className="small text-muted">Dibuat: {data?.created_at ? new Date(data.created_at).toLocaleString('id-ID') : '-'}</div>
                  <div className="small text-muted">Diperbarui: {data?.updated_at ? new Date(data.updated_at).toLocaleString('id-ID') : '-'}</div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Map Modal */}
      {mapOpen && (
        <div className="position-fixed top-0 start-0 w-100 h-100" style={{ background: 'rgba(0,0,0,.35)', zIndex: 1060 }} onClick={()=>setMapOpen(false)}>
          <div className="position-absolute top-50 start-50 translate-middle bg-white rounded shadow" style={{ width: 640, maxWidth: '95vw' }} onClick={(e) => e.stopPropagation()}>
            <div className="p-2 border-bottom d-flex align-items-center justify-content-between">
              <div className="fw-semibold">Lokasi pada Peta</div>
              <button className="btn btn-light btn-sm" onClick={()=>setMapOpen(false)}>Tutup</button>
            </div>
            <div className="p-2">
              <div ref={mapContainerRef} style={{ width: '100%', height: 360, borderRadius: 8, overflow: 'hidden', background: '#f1f5f9' }} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Field({ label, value }) {
  return (
    <div>
      <div className="small fw-semibold text-dark">{label}</div>
      <div className="value">{value}</div>
      <hr className="my-2" />
    </div>
  );
}
