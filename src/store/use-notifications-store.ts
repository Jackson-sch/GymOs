"use client";

import { create } from "zustand";
import {
  getNotifications,
  markNotificationAsRead,
} from "@/lib/actions/notification-actions";

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: string;
  read: boolean;
  createdAt: string | Date;
}

interface NotificationsState {
  notifications: NotificationItem[];
  unreadCount: number;
  initialized: boolean;
  inFlight: boolean;
  hydrate: (items: NotificationItem[]) => void;
  fetchNotifications: () => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
}

let inFlightPromise: Promise<void> | null = null;

export const useNotificationsStore = create<NotificationsState>((set, get) => ({
  notifications: [],
  unreadCount: 0,
  initialized: false,
  inFlight: false,

  hydrate: (items) => {
    set({
      notifications: items,
      unreadCount: items.filter((n) => !n.read).length,
      initialized: true,
    });
  },

  fetchNotifications: async () => {
    if (inFlightPromise) {
      return inFlightPromise;
    }

    set({ inFlight: true });
    inFlightPromise = (async () => {
      try {
        const res = await getNotifications();
        if (res.success) {
          const data = (res.data || []) as NotificationItem[];
          set({
            notifications: data,
            unreadCount: data.filter((n) => !n.read).length,
            initialized: true,
          });
        }
      } finally {
        set({ inFlight: false });
        inFlightPromise = null;
      }
    })();

    return inFlightPromise;
  },

  markAsRead: async (id) => {
    const res = await markNotificationAsRead(id);
    if (res.success) {
      const next = get().notifications.map((n) =>
        n.id === id ? { ...n, read: true } : n
      );
      set({
        notifications: next,
        unreadCount: next.filter((n) => !n.read).length,
      });
    }
  },
}));
