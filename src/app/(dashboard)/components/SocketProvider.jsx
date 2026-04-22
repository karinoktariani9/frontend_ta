"use client";
import { useEffect } from "react";
import { getSocket, registerSocketUser } from "@/lib/useSocket";
export default function SocketProvider({ children }) {
  useEffect(() => {
    const token = typeof window !== "undefined"
      ? localStorage.getItem("token") || sessionStorage.getItem("token")
      : null;
    const socket = getSocket();
    if (socket && token) {
      if (!socket.connected) socket.connect();
      socket.on("connect", () => registerSocketUser());
      if (socket.connected) registerSocketUser();
    }
  }, []);
  return <>{children}</>;
}