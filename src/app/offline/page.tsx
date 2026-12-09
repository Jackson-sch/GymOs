"use client";

import React from "react";
import { RefreshCw, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SpotlightCard } from "@/components/app";
import { GymOSLogo } from "@/components/shared/GymOSLogo";

export default function OfflinePage() {
  const handleRetry = () => {
    window.location.assign("/dashboard");
  };

  return (
    <div className="relative overflow-hidden min-h-screen flex items-center justify-center p-4 bg-background">
      <div aria-hidden className="pointer-events-none fixed inset-0 bg-mesh" />
      <div aria-hidden className="pointer-events-none fixed inset-0 bg-noise" />

      <SpotlightCard className="relative z-10 w-full max-w-md p-6 sm:p-8 text-center space-y-6 animate-reveal">
        <div className="flex flex-col items-center gap-3">
          <GymOSLogo variant="badge" className="size-12 shadow-glow" />
          <div className="inline-flex items-center gap-1.5 rounded-full border border-warning/30 bg-warning-subtle px-3 py-1 text-xs font-medium text-warning">
            <WifiOff className="size-3.5" />
            <span>Sin conexión</span>
          </div>
        </div>

        <div className="space-y-2">
          <h1 className="font-display text-2xl font-semibold text-foreground">
            Sin conexión a internet
          </h1>
          <p className="text-sm text-muted-foreground">
            Verifica tu red Wi-Fi o datos móviles para continuar usando GymOS en tiempo real.
          </p>
        </div>

        <Button onClick={handleRetry} className="w-full h-11 rounded-xl font-semibold">
          <RefreshCw className="size-4 mr-2" />
          Reintentar conexión
        </Button>
      </SpotlightCard>
    </div>
  );
}
