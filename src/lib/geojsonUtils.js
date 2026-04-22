/**
 * Point-in-polygon menggunakan ray casting algorithm
 * GeoJSON koordinat: [lng, lat]
 * Input point: lat, lng (Leaflet convention)
 */
// updated: 1776575381665
export function pointInPolygon(lat, lng, polygon) {
  if (!polygon || polygon.length < 3) return false;
  // Bounding box check dulu
  const lats = polygon.map(c => c[1]);
  const lngs = polygon.map(c => c[0]);
  const minLat = Math.min(...lats), maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs), maxLng = Math.max(...lngs);
  if (lat < minLat || lat > maxLat || lng < minLng || lng > maxLng) return false;
  // Ray casting
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [pLng1, pLat1] = polygon[i];
    const [pLng2, pLat2] = polygon[j];
    const intersect = ((pLat1 > lat) !== (pLat2 > lat)) &&
      (lng < (pLng2 - pLng1) * (lat - pLat1) / (pLat2 - pLat1) + pLng1);
    if (intersect) inside = !inside;
  }
  return inside;
}

export function isPointInFeature(lat, lng, feature) {
  const geom = feature.geometry;
  if (!geom) return false;
  if (geom.type === "Polygon") return pointInPolygon(lat, lng, geom.coordinates[0]);
  if (geom.type === "MultiPolygon") return geom.coordinates.some(poly => pointInPolygon(lat, lng, poly[0]));
  return false;
}

const normalize = s => String(s || "").replace(/[.]/g, "");

// Kembalikan SEMUA feature milik kabupaten ini
export function findKabupatenFeatures(geojson, kodeKab) {
  if (!geojson?.features) return [];
  const target = normalize(kodeKab);
  return geojson.features.filter(f => normalize(f.properties.KDPKAB) === target);
}

// Untuk backward compat — kembalikan satu feature (feature pertama)
export function findKabupatenFeature(geojson, kodeKab) {
  const features = findKabupatenFeatures(geojson, kodeKab);
  return features[0] || null;
}

// Centroid dari SEMUA feature kabupaten (rata-rata semua koordinat)
export function getKabupatenCentroid(geojson, kodeKab) {
  const features = findKabupatenFeatures(geojson, kodeKab);
  if (!features.length) return null;
  let sumLat = 0, sumLng = 0, count = 0;
  features.forEach(feat => {
    const geom = feat.geometry;
    if (!geom) return;
    let coords = [];
    if (geom.type === "Polygon") coords = geom.coordinates[0];
    else if (geom.type === "MultiPolygon") coords = geom.coordinates[0][0];
    coords.forEach(([lng, lat]) => { sumLng += lng; sumLat += lat; count++; });
  });
  if (!count) return null;
  return [sumLat / count, sumLng / count];
}

// Cek apakah titik ada di dalam salah satu feature kabupaten
export function isPointInKabupaten(lat, lng, geojson, kodeKab) {
  const features = findKabupatenFeatures(geojson, kodeKab);
  console.log("[isPointInKabupaten] features:", features.length, "kodeKab:", kodeKab);
  const result = features.some(f => isPointInFeature(lat, lng, f));
  console.log("[isPointInKabupaten] result:", result);
  return result;
}

export function getFeatureCentroid(feature) {
  const geom = feature.geometry;
  if (!geom) return null;
  let coords = [];
  if (geom.type === "Polygon") coords = geom.coordinates[0];
  else if (geom.type === "MultiPolygon") coords = geom.coordinates[0][0];
  if (!coords.length) return null;
  const avgLng = coords.reduce((s, c) => s + c[0], 0) / coords.length;
  const avgLat = coords.reduce((s, c) => s + c[1], 0) / coords.length;
  return [avgLat, avgLng];
}
