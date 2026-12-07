import React from "react";
import { Loader2, Dumbbell } from "lucide-react";

export default function PortalLoading() {
  return (
    <div className="w-full min-h-[70vh] flex flex-col items-center justify-center p-5 sm:p-8">
      <div className="bg-card p-6 sm:p-10 rounded-xl flex flex-col items-center text-center space-y-6 max-w-md w-full border border-border">
        <div className="bg-primary/10 p-4 rounded-xl border border-primary/25 animate-pulse">
          <Dumbbell className="w-8 h-8 text-primary" />
        </div>

        <div className="space-y-2.5 w-full flex flex-col items-center">
          <div className="h-7 w-48 bg-surface-2 rounded-lg animate-pulse border border-border" />
          <div className="h-4 w-64 bg-surface rounded-lg animate-pulse" />
        </div>

        <div className="flex items-center space-x-3 text-muted-foreground pt-2">
          <Loader2 className="w-4 h-4 animate-spin text-primary" />
          <span className="text-xs font-mono tracking-wider font-medium">
            Cargando Identidad & Perfil...
          </span>
        </div>
      </div>
    </div>
  );
}
