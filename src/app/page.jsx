"use client";
import { Suspense } from "react";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import NotificationCenter from "@/components/NotificationCenter";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

function RootRedirectPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    // Jalankan hanya di client
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
      if (!token) {
        router.replace("/login");
        return;
      }

      let userRole = "";
      try {
        const rawUser = localStorage.getItem("user");
        if (rawUser) {
          const u = JSON.parse(rawUser);
          userRole = (u?.role || "").toString().toLowerCase();
        }
      } catch {}

      // Fallback: coba decode role dari token jika belum ada
      if (!userRole) {
        try {
          const payloadPart = token.split(".")[1];
          const json = JSON.parse(atob(payloadPart.replace(/-/g, "+").replace(/_/g, "/")));
          userRole = (json?.role || "").toString().toLowerCase();
        } catch {}
      }

      const roleRouteMap = {
        admin: "/dashboard-admin",
        kementerian_provinsi: "/dashboard-admin",
        fkdm: "/dashboard-fkdm",
        forumda: "/dashboard-fkdm",
        ksb: "/dashboard",
        kesbangpol_kabupaten_kota: "/dashboard",
        kecamatan_kabupaten: "/dashboard",
      };

      const nextFromQuery = searchParams?.get("next");
      let redirectPath = roleRouteMap[userRole] || "/dashboard";

      if (nextFromQuery) {
        const nextPath = nextFromQuery.toString();
        const isForumdaRole = userRole === "fkdm" || userRole === "forumda";
        const isForumdaPath = nextPath.startsWith("/dashboard-fkdm");
        if (isForumdaRole && isForumdaPath) {
          redirectPath = nextPath;
        }
      }

      router.replace(redirectPath);
    } catch {
      router.replace("/login");
    }
  }, [router, searchParams]);

  return (
    <>
      {/* ⭐ Notification Center - untuk real-time notifications */}
      <NotificationCenter />

      {/* ⭐ Toast Container - untuk toast notifications */}
      <ToastContainer
        position="top-right"
        autoClose={5000}
        hideProgressBar={false}
        newestOnTop={true}
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="light"
      />
    </>
  );
}

export default function Page(props) { return <Suspense fallback={null}><RootRedirectPageInner {...props} /></Suspense>; }
