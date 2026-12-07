"use client";

import { useEffect } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Global Application Error:", error);
  }, [error]);

  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center bg-background p-6 text-foreground">
      <div className="mx-auto flex max-w-md flex-col items-center rounded-xl border border-border bg-card p-6 sm:p-8 text-center">
        <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-xl bg-danger-subtle text-danger border border-danger/30">
          <AlertTriangle className="h-7 w-7" />
        </div>
        <h2 className="mb-2 text-xl font-semibold tracking-tight text-foreground">
          Ha ocurrido un error inesperado
        </h2>
        <p className="mb-6 text-sm leading-relaxed text-muted-foreground">
          Hemos detectado un problema al cargar esta vista en GymOS. Nuestro equipo ha sido notificado del incidente.
        </p>
        <button
          type="button"
          onClick={() => reset()}
          className="flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
        >
          <RotateCcw className="h-4 w-4" />
          <span>Intentar de nuevo</span>
        </button>
      </div>
    </div>
  );
}
