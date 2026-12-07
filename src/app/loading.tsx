import { Loader2 } from "lucide-react";

export default function GlobalLoading() {
  return (
    <div className="flex min-h-[60vh] w-full flex-col items-center justify-center p-5 sm:p-8 bg-transparent">
      <div className="flex flex-col items-center gap-4 rounded-xl border border-border bg-card p-6 sm:p-8">
        <div className="relative flex items-center justify-center h-14 w-14">
          <div className="absolute h-full w-full rounded-full border-4 border-primary/20" />
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
        <div className="text-center space-y-1">
          <p className="text-base font-semibold text-foreground tracking-tight">Cargando GymOS...</p>
          <p className="text-xs text-muted-foreground">Preparando tu experiencia deportiva</p>
        </div>
      </div>
    </div>
  );
}
