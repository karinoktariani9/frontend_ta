'use client';

import { useEffect, useRef } from 'react';
import { io } from 'socket.io-client';

// ── Singleton socket — satu koneksi untuk seluruh app ──
let socketInstance = null;
const SOCKET_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001';

export function getSocket() {
  if (typeof window === 'undefined') return null;
  if (!socketInstance) {
    socketInstance = io(SOCKET_URL, {
      withCredentials: true,
      autoConnect: false,
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 2000,
    });
  }
  return socketInstance;
}

// ── Register user ke socket room ──
export function registerSocketUser() {
  const socket = getSocket();
  if (!socket) return;
  try {
    const token = localStorage.getItem('token');
    if (!token) return;
    const payload = JSON.parse(
      atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))
    );
    socket.emit('register', {
      userId: payload.nik || payload.id,
      role: payload.role_type || payload.role,
    });
  } catch {}
}

/**
 * useSocket(eventHandlers)
 *
 * Contoh:
 *   useSocket({
 *     laporan_pk_baru:  () => refetch(),
 *     laporan_updated:  (data) => console.log(data),
 *   });
 */
export function useSocket(eventHandlers = {}) {
  const handlersRef = useRef(eventHandlers);
  useEffect(() => { handlersRef.current = eventHandlers; });

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    if (!socket.connected) socket.connect();

    const onConnect = () => registerSocketUser();
    if (socket.connected) registerSocketUser();
    socket.on('connect', onConnect);

    const events = Object.keys(handlersRef.current);
    const wrappers = {};
    events.forEach((event) => {
      wrappers[event] = (data) => handlersRef.current[event]?.(data);
      socket.on(event, wrappers[event]);
    });

    return () => {
      socket.off('connect', onConnect);
      events.forEach((event) => socket.off(event, wrappers[event]));
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
}

/**
 * useAutoRefresh(fetchFn, socketEvents)
 *
 * Shorthand: setiap event Socket.IO masuk → auto-call fetchFn
 *
 * Contoh:
 *   useAutoRefresh(loadData, ['laporan_pk_baru', 'laporan_updated', 'laporan_deleted']);
 */
export function useAutoRefresh(fetchFn, socketEvents = []) {
  const fetchRef = useRef(fetchFn);
  useEffect(() => { fetchRef.current = fetchFn; });

  useEffect(() => {
    const socket = getSocket();
    if (!socket || socketEvents.length === 0) return;

    if (!socket.connected) socket.connect();

    const handler = () => fetchRef.current?.();
    socketEvents.forEach((event) => socket.on(event, handler));
    return () => socketEvents.forEach((event) => socket.off(event, handler));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
}