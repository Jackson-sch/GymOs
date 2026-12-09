"use client";

import React, { useEffect, useState } from "react";
import { BellOff, BellRing, Loader2, Send, Smartphone } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

type PushStatus =
  | "checking"
  | "ios-install-required"
  | "unsupported"
  | "denied"
  | "unconfigured"
  | "unsubscribed"
  | "subscribed";

export function PushNotificationToggle() {
  const [status, setStatus] = useState<PushStatus>("checking");
  const [publicKey, setPublicKey] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function init() {
      if (typeof window === "undefined") return;

      const ua = window.navigator.userAgent.toLowerCase();
      const isIos = /iphone|ipad|ipod/.test(ua);
      const isStandalone =
        window.matchMedia("(display-mode: standalone)").matches ||
        (window.navigator as Navigator & { standalone?: boolean }).standalone === true;

      if (isIos && !isStandalone) {
        if (!cancelled) setStatus("ios-install-required");
        return;
      }

      if (
        !("Notification" in window) ||
        !("serviceWorker" in navigator) ||
        !("PushManager" in window)
      ) {
        if (!cancelled) setStatus("unsupported");
        return;
      }

      if (Notification.permission === "denied") {
        if (!cancelled) setStatus("denied");
        return;
      }

      try {
        const reg = await navigator.serviceWorker.ready;
        const existingSub = await reg.pushManager.getSubscription();
        const endpointParam = existingSub
          ? `?endpoint=${encodeURIComponent(existingSub.endpoint)}`
          : "";
        const res = await fetch(`/api/push/subscribe${endpointParam}`);
        const info = (await res.json()) as {
          configured?: boolean;
          publicKey?: string;
          subscribed?: boolean;
        };

        if (cancelled) return;
        if (!info.configured || !info.publicKey) {
          setStatus("unconfigured");
          return;
        }
        setPublicKey(info.publicKey);
        setStatus(existingSub && info.subscribed ? "subscribed" : "unsubscribed");
      } catch {
        if (!cancelled) setStatus("unsupported");
      }
    }

    init();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleEnable = async () => {
    if (busy || !publicKey) return;
    setBusy(true);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setStatus("denied");
        toast.error("Permiso de notificaciones denegado en este navegador");
        return;
      }

      const reg = await navigator.serviceWorker.ready;
      let subscription = await reg.pushManager.getSubscription();
      if (!subscription) {
        const keyBytes = urlBase64ToUint8Array(publicKey);
        subscription = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: keyBytes.buffer as ArrayBuffer,
        });
      }

      const json = subscription.toJSON();
      const res = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          endpoint: json.endpoint,
          keys: json.keys,
        }),
      });

      if (!res.ok) {
        toast.error("No se pudo registrar este dispositivo");
        return;
      }

      setStatus("subscribed");
      toast.success("Alertas nativas activadas en este dispositivo");
    } catch {
      toast.error("Error al activar notificaciones push");
    } finally {
      setBusy(false);
    }
  };

  const handleDisable = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const reg = await navigator.serviceWorker.ready;
      const subscription = await reg.pushManager.getSubscription();
      const endpoint = subscription?.endpoint;
      if (subscription) {
        await subscription.unsubscribe();
      }
      await fetch("/api/push/subscribe", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ endpoint }),
      });
      setStatus("unsubscribed");
      toast.success("Alertas desactivadas en este dispositivo");
    } catch {
      toast.error("No se pudo desactivar el push");
    } finally {
      setBusy(false);
    }
  };

  const handleTest = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await fetch("/api/push/test", { method: "POST" });
      if (res.ok) {
        toast.success("Notificación de prueba enviada");
      } else {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        toast.error(err.error || "No se pudo enviar la prueba");
      }
    } finally {
      setBusy(false);
    }
  };

  if (status === "checking" || status === "unconfigured") {
    return null;
  }

  if (status === "ios-install-required") {
    return (
      <div className="px-3.5 py-2.5 border-b border-border bg-surface-2/60 flex items-center gap-2.5">
        <Smartphone className="size-4 text-primary shrink-0" />
        <p className="text-xs text-muted-foreground leading-snug">
          En iPhone, instala GymOS en inicio (<span className="text-foreground font-medium">Compartir → Agregar a inicio</span>) para activar alertas push.
        </p>
      </div>
    );
  }

  if (status === "unsupported") {
    return null;
  }

  if (status === "denied") {
    return (
      <div className="px-3.5 py-2.5 border-b border-border bg-danger-subtle flex items-center gap-2.5">
        <BellOff className="size-4 text-danger shrink-0" />
        <p className="text-xs text-danger leading-snug">
          Notificaciones bloqueadas. Habilítalas en la configuración de tu dispositivo o navegador.
        </p>
      </div>
    );
  }

  if (status === "subscribed") {
    return (
      <div className="px-3.5 py-2.5 border-b border-border bg-surface-2/60 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <BellRing className="size-3.5 text-primary shrink-0" />
          <span className="text-xs font-medium text-foreground truncate">
            Alertas activas
          </span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={busy}
            onClick={handleTest}
            className="h-7 px-2.5 text-xs rounded-lg gap-1"
          >
            {busy ? <Loader2 className="size-3 animate-spin" /> : <Send className="size-3" />}
            Probar
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={busy}
            onClick={handleDisable}
            className="h-7 px-2 text-xs text-muted-foreground hover:text-danger rounded-lg"
          >
            Apagar
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="px-3.5 py-2.5 border-b border-border bg-surface-2/60 flex items-center justify-between gap-2">
      <div className="flex items-center gap-2 min-w-0">
        <BellRing className="size-3.5 text-primary shrink-0" />
        <span className="text-xs text-muted-foreground truncate">
          Alertas en tu dispositivo
        </span>
      </div>
      <Button
        type="button"
        size="sm"
        disabled={busy}
        onClick={handleEnable}
        className="h-7 px-2.5 text-xs rounded-lg shrink-0"
      >
        {busy && <Loader2 className="size-3 mr-1 animate-spin" />}
        Activar
      </Button>
    </div>
  );
}
