"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldAlert, LogOut, RefreshCw, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SpotlightCard } from "@/components/app";
import { createClient } from "@/lib/supabase/client";

interface SuspendedClientProps {
  reason: "ORG_SUSPENDED" | "USER_SUSPENDED" | "UNAUTHENTICATED";
  orgName?: string;
  userEmail?: string | null;
}

export function SuspendedClient({ reason, orgName, userEmail }: SuspendedClientProps) {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  const isOrgSuspended = reason === "ORG_SUSPENDED";

  const handleLogout = async () => {
    setSigningOut(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
    } finally {
      router.push("/login");
      router.refresh();
    }
  };

  return (
    <div className="relative overflow-hidden min-h-screen flex items-center justify-center bg-background p-4">
      <div aria-hidden className="pointer-events-none fixed inset-0 bg-mesh animate-mesh-drift" />
      <div aria-hidden className="pointer-events-none fixed inset-0 bg-grid" />
      <div aria-hidden className="pointer-events-none fixed inset-0 bg-noise" />

      <SpotlightCard className="relative z-10 w-full max-w-md p-6 sm:p-8 text-center space-y-6 animate-reveal">
        <div className="size-14 rounded-xl bg-danger-subtle border border-danger/30 flex items-center justify-center mx-auto text-danger">
          <ShieldAlert className="size-7" />
        </div>

        <div className="space-y-2">
          <p className="text-xs uppercase tracking-widest font-semibold text-danger">
            Acceso Restringido
          </p>
          <h1 className="font-display text-2xl font-semibold text-foreground">
            {isOrgSuspended ? "Gimnasio Suspendido" : "Cuenta Suspendida"}
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            {isOrgSuspended ? (
              <>
                La suscripción de{" "}
                <span className="font-semibold text-foreground">{orgName || "tu gimnasio"}</span>{" "}
                ha sido suspendida temporalmente por la administración de la plataforma.
              </>
            ) : (
              <>
                Tu cuenta de usuario ha sido desactivada temporalmente. Contacta con la
                administración de tu gimnasio para restablecer el acceso.
              </>
            )}
          </p>
        </div>

        {userEmail && (
          <div className="px-4 py-2.5 rounded-xl bg-surface-2 border border-border ring-highlight text-xs text-muted-foreground">
            Sesión actual: <span className="font-medium text-foreground">{userEmail}</span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3 pt-1">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.refresh()}
            className="flex-1 h-10 rounded-xl gap-2 text-xs font-semibold"
          >
            <RefreshCw className="size-4" />
            Verificar de nuevo
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={handleLogout}
            disabled={signingOut}
            className="flex-1 h-10 rounded-xl gap-2 text-xs font-semibold"
          >
            {signingOut ? <Loader2 className="size-4 animate-spin" /> : <LogOut className="size-4" />}
            Cerrar Sesión
          </Button>
        </div>
      </SpotlightCard>
    </div>
  );
}
