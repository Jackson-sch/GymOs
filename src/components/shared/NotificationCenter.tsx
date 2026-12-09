"use client";

import React, { useEffect } from "react";
import { Bell, Info, AlertTriangle, CheckCircle, XCircle } from "lucide-react";
import {
  useNotificationsStore,
  type NotificationItem,
} from "@/store/use-notifications-store";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import { PushNotificationToggle } from "@/components/shared/PushNotificationToggle";

let activeMounts = 0;
let pollTimer: ReturnType<typeof setInterval> | null = null;
let lastHydratedRef: NotificationItem[] | undefined;

const getTypeIcon = (type: string) => {
  switch (type) {
    case "SUCCESS": return <CheckCircle className="w-4 h-4 text-success" />;
    case "WARNING": return <AlertTriangle className="w-4 h-4 text-warning" />;
    case "ERROR": return <XCircle className="w-4 h-4 text-danger" />;
    default: return <Info className="w-4 h-4 text-primary" />;
  }
};

export function NotificationCenter({
  initialNotifications,
}: {
  initialNotifications?: NotificationItem[];
} = {}) {
  const {
    notifications: storeNotifications,
    unreadCount: storeUnreadCount,
    initialized,
    hydrate,
    fetchNotifications,
    markAsRead,
  } = useNotificationsStore();

  useEffect(() => {
    if (initialNotifications !== undefined) {
      if (initialNotifications !== lastHydratedRef) {
        lastHydratedRef = initialNotifications;
        hydrate(initialNotifications);
      }
    } else if (!useNotificationsStore.getState().initialized) {
      void fetchNotifications();
    }

    activeMounts++;
    if (!pollTimer) {
      pollTimer = setInterval(() => {
        void useNotificationsStore.getState().fetchNotifications();
      }, 30000);
    }

    return () => {
      activeMounts = Math.max(0, activeMounts - 1);
      if (activeMounts === 0 && pollTimer) {
        clearInterval(pollTimer);
        pollTimer = null;
      }
    };
  }, [initialNotifications, hydrate, fetchNotifications]);

  const notifications = initialized
    ? storeNotifications
    : (initialNotifications ?? storeNotifications);
  const unreadCount = initialized
    ? storeUnreadCount
    : notifications.filter((n) => !n.read).length;

  const handleMarkRead = async (id: string) => {
    await markAsRead(id);
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative size-9 rounded-xl bg-surface-2/80 hover:bg-surface-3 border border-border hover:border-border-strong ring-highlight text-muted-foreground hover:text-foreground transition-colors"
        >
          <Bell className="size-4" />
          {unreadCount > 0 && (
            <span className="absolute top-2 right-2 size-2 bg-primary shadow-glow rounded-full animate-pulse" />
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0 border-border bg-popover rounded-xl">
        <div className="p-3.5 border-b border-border flex justify-between items-center">
          <h3 className="text-xs font-semibold uppercase tracking-wider">Notificaciones</h3>
          {unreadCount > 0 && (
            <Badge variant="secondary" className="text-xs bg-primary/10 text-primary border-none">
              {unreadCount} nuevas
            </Badge>
          )}
        </div>
        <PushNotificationToggle />
        <div className="max-h-[400px] overflow-y-auto">
          {notifications.length > 0 ? (
            notifications.map((n) => (
              <div
                key={n.id}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } }}
                onClick={() => !n.read && handleMarkRead(n.id)}
                className={cn(
                  "p-3.5 border-b border-border hover:bg-surface-2 transition-colors cursor-pointer flex gap-3",
                  !n.read && "bg-surface"
                )}
              >
                <div className="shrink-0 mt-0.5">
                  {getTypeIcon(n.type)}
                </div>
                <div className="space-y-1 min-w-0">
                  <p className={cn("text-xs leading-none font-semibold", !n.read ? "text-foreground" : "text-muted-foreground")}>
                    {n.title}
                  </p>
                  <p className="text-xs text-muted-foreground line-clamp-2">
                    {n.message}
                  </p>
                  <p className="text-xs text-muted-foreground/80">
                    {formatDistanceToNow(new Date(n.createdAt), { locale: es, addSuffix: true })}
                  </p>
                </div>
                {!n.read && (
                  <div className="shrink-0 flex items-center">
                    <div className="w-1.5 h-1.5 bg-primary rounded-full" />
                  </div>
                )}
              </div>
            ))
          ) : (
            <div className="py-10 flex flex-col items-center justify-center text-center text-muted-foreground">
              <Bell className="w-7 h-7 mb-2 opacity-50" />
              <p className="text-xs font-medium">Sin notificaciones</p>
            </div>
          )}
        </div>
        <div className="p-2 border-t border-border">
          <Button variant="ghost" size="sm" className="w-full text-xs font-medium hover:bg-surface-2 h-8">
            Ver todas
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
