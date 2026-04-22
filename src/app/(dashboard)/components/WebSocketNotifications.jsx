'use client';

import { useEffect } from 'react';
import { useNotifications } from '@/lib/useNotifications';
import { toast } from 'react-toastify';

export default function WebSocketNotifications() {
  const { notifications } = useNotifications();

  useEffect(() => {
    // Setiap ada notifikasi baru, tampilkan toast
    if (notifications && notifications.length > 0) {
      const latestNotif = notifications[0];
      if (latestNotif) {
        toast.info(latestNotif.title + ': ' + latestNotif.message, {
          position: 'top-right',
          autoClose: 5000,
        });
      }
    }
  }, [notifications]);

  return null;
}