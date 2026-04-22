import { NextRequest, NextResponse } from "next/server";

// ─── Decode JWT tanpa library (edge runtime compatible) ───────────────────────
function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const base64 = token.split(".")[1];
    if (!base64) return null;
    const json = atob(base64.replace(/-/g, "+").replace(/_/g, "/"));
    return JSON.parse(json);
  } catch {
    return null;
  }
}

// ─── Mapping route prefix → role yang boleh akses ────────────────────────────
// Key: path prefix (harus diawali /)
// Value: array role yang diizinkan
const ROUTE_ROLES: Record<string, string[]> = {
  "/admin":            ["admin"],
  "/dashboard-admin":  ["admin"],
  "/logout-admin":     ["admin"],

  "/potensi-konflik":  ["kabkota"],

  "/situasi-daerah":   ["fkdm"],
  "/dashboard-fkdm":   ["fkdm"],

  // Bisa diakses semua role yang sudah login
  "/dashboard":        ["admin", "kabkota", "fkdm"],
  "/notifikasi":       ["admin", "kabkota", "fkdm"],
  "/ganti-password":   ["admin", "kabkota", "fkdm"],
  "/akun":             ["admin", "kabkota", "fkdm"],
};

// Route publik — tidak perlu login
const PUBLIC_PATHS = [
  "/login",
  "/register",
  "/lupa-password",
  "/reset-password",
  "/api",
  "/_next",
  "/favicon.ico",
];

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Lewati route publik
  if (PUBLIC_PATHS.some((p) => pathname.startsWith(p))) {
    return NextResponse.next();
  }

  // Ambil token dari cookie
  const token = req.cookies.get("token")?.value;

  // Belum login → redirect ke login
  if (!token) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("session", "expired");
    return NextResponse.redirect(url);
  }

  // Decode payload JWT
  const payload = decodeJwtPayload(token);

  // Token tidak valid / expired
  if (!payload) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("session", "expired");
    return NextResponse.redirect(url);
  }

  // Cek apakah token expired
  const now = Math.floor(Date.now() / 1000);
  if (typeof payload.exp === "number" && payload.exp < now) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("session", "expired");
    return NextResponse.redirect(url);
  }

  const userRole = payload.role as string;

  // Cari route yang cocok (prefix terpanjang yang match)
  const matchedPrefix = Object.keys(ROUTE_ROLES)
    .filter((prefix) => pathname.startsWith(prefix))
    .sort((a, b) => b.length - a.length)[0];

  // Kalau ada route yang match, cek role
  if (matchedPrefix) {
    const allowedRoles = ROUTE_ROLES[matchedPrefix];
    if (!allowedRoles.includes(userRole)) {
      // Role tidak sesuai → redirect ke dashboard sesuai role
      const url = req.nextUrl.clone();
      if (userRole === "admin") {
        url.pathname = "/dashboard-admin";
      } else if (userRole === "kabkota") {
        url.pathname = "/dashboard";
      } else if (userRole === "fkdm") {
        url.pathname = "/dashboard-fkdm";
      } else {
        url.pathname = "/login";
      }
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  // Jalankan middleware di semua route kecuali static files
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|uploads|logo-|images|icons).*)",
  ],
};