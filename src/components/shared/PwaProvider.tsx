"use client";

import React, { useEffect, useState } from "react";
import { Download, Share, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GymOSLogo } from "@/components/shared/GymOSLogo";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

const DISMISS_KEY = "gymos-pwa-dismissed-at";
const DISMISS_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export function PwaProvider() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isIosTip, setIsIosTip] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
        // Ignorar errores silenciosos en entornos sin HTTPS o dev restringido
      });
    }

    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (isStandalone) return;

    try {
      const dismissedRaw = localStorage.getItem(DISMISS_KEY);
      if (dismissedRaw && Date.now() - Number(dismissedRaw) < DISMISS_TTL_MS) {
        return;
      }
    } catch {
      // Continuar si storage está bloqueado
    }

    const ua = window.navigator.userAgent.toLowerCase();
    const isIos = /iphone|ipad|ipod/.test(ua);
    const isSafari = /safari/.test(ua) && !/crios|fxios|edgios|opr\//.test(ua);

    if (isIos && isSafari) {
      const timer = window.setTimeout(() => {
        setIsIosTip(true);
        setVisible(true);
      }, 2500);
      return () => window.clearTimeout(timer);
    }

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setVisible(true);
    };

    const handleInstalled = () => {
      setVisible(false);
      setDeferredPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  const dismiss = () => {
    setVisible(false);
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      // Sin almacenamiento persistente
    }
  };

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === "accepted") {
      setVisible(false);
    }
    setDeferredPrompt(null);
  };

  if (!visible || (!deferredPrompt && !isIosTip)) return null;

  return (
    <div
      role="dialog"
      aria-label="Instalar aplicación GymOS"
      className="fixed bottom-20 md:bottom-5 left-3 right-3 md:left-auto md:right-5 md:w-88 z-50 surface-glass border border-border rounded-2xl shadow-3 ring-highlight p-3.5 animate-slide-up"
    >
      <div className="flex items-start gap-3">
        <GymOSLogo variant="badge" className="size-10 shadow-glow" />

        <div className="flex-1 min-w-0">
          <p className="font-display text-sm font-semibold text-foreground leading-tight">
            Instalar GymOS
          </p>
          {isIosTip ? (
            <p className="text-xs text-muted-foreground mt-1 leading-snug">
              Toca{" "}
              <Share className="inline size-3 text-primary -mt-0.5 mx-0.5" />{" "}
              <span className="font-medium text-foreground">Compartir</span> y luego{" "}
              <span className="font-medium text-foreground">Agregar a inicio</span>.
            </p>
          ) : (
            <p className="text-xs text-muted-foreground mt-0.5 leading-snug">
              Úsala en pantalla completa como app nativa.
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={dismiss}
          aria-label="Cerrar sugerencia de instalación"
          className="size-7 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-surface-2 transition-colors shrink-0"
        >
          <X className="size-3.5" />
        </button>
      </div>

      {!isIosTip && deferredPrompt && (
        <div className="mt-3 flex items-center justify-end gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={dismiss} className="h-8 text-xs">
            Ahora no
          </Button>
          <Button type="button" size="sm" onClick={handleInstall} className="h-8 text-xs gap-1.5">
            <Download className="size-3.5" />
            Instalar app
          </Button>
        </div>
      )}
    </div>
  );
}
