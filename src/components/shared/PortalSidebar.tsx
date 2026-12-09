"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Calendar,
  CreditCard,
  Dumbbell,
  LayoutDashboard,
  LogOut,
  QrCode,
  TrendingUp,
  User,
  Users,
} from "lucide-react";
import { cn, getUserRole } from "@/lib/utils";
import { GymOSLogo } from "@/components/shared/GymOSLogo";
import { createClient } from "@/lib/supabase/client";
import { useUser } from "@/hooks/use-user";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface PortalNavItem {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  href: string;
  exact?: boolean;
}

const MEMBER_ITEMS: PortalNavItem[] = [
  { label: "Mi Resumen", icon: LayoutDashboard, href: "/portal", exact: true },
  { label: "Mi Tarjeta Virtual", icon: QrCode, href: "/portal/qr" },
  { label: "Mis Clases", icon: Calendar, href: "/portal/classes" },
  { label: "Mis Rutinas", icon: Dumbbell, href: "/portal/routines" },
  { label: "Pagos y Recibos", icon: CreditCard, href: "/portal/payments" },
  { label: "Mi Progreso", icon: TrendingUp, href: "/portal/progress" },
  { label: "Mi Perfil", icon: User, href: "/portal/profile" },
];

const TRAINER_ITEMS: PortalNavItem[] = [
  { label: "Panel Principal", icon: LayoutDashboard, href: "/portal/trainer", exact: true },
  { label: "Mis Alumnos", icon: Users, href: "/portal/trainer/members" },
  { label: "Gestión de Clases", icon: Calendar, href: "/portal/trainer/classes" },
];

function isPortalItemActive(pathname: string, item: PortalNavItem) {
  return item.exact
    ? pathname === item.href
    : pathname === item.href || pathname.startsWith(`${item.href}/`);
}

export function PortalSidebar({
  branding,
  isMobile,
  onNavigate,
}: {
  branding?: Record<string, string>;
  isMobile?: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const { push } = useRouter();
  const { user } = useUser();
  const session = user ? { user } : null;

  const gymName = branding?.["GYM_NAME"] || "GymOS";
  const gymLogo = branding?.["GYM_LOGO"];

  const userRole = getUserRole(session);
  const isTrainer =
    userRole === "TRAINER" || userRole === "ADMIN" || userRole === "SUPER_ADMIN";

  const handleLogout = async () => {
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
    } catch (err) {
      console.error("Error al cerrar sesión:", err);
    } finally {
      push("/login");
    }
  };

  return (
    <aside
      className={cn(
        !isMobile &&
          "fixed top-3 bottom-3 left-3 w-64 z-40 rounded-2xl bg-sidebar border border-sidebar-border shadow-2 hidden md:flex flex-col",
        isMobile && "flex flex-col w-full h-full"
      )}
    >
      {!isMobile && (
        <div className="h-16 px-4 flex items-center gap-3 border-b border-sidebar-border/60 shrink-0">
          <div className="bg-brand shadow-glow rounded-xl size-9 flex items-center justify-center relative overflow-hidden shrink-0">
            {gymLogo ? (
              <Image src={gymLogo} alt={gymName} fill sizes="36px" className="object-cover" />
            ) : (
              <GymOSLogo className="size-4 text-primary-foreground" />
            )}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="font-display text-base font-semibold truncate block leading-tight text-sidebar-foreground">
                {gymName}
              </span>
              <span className="px-1.5 py-0.5 rounded-full border border-primary/40 bg-primary/10 text-primary font-mono text-xs font-semibold leading-none tracking-wider shrink-0">
                PULSE
              </span>
            </div>
            <span className="text-xs text-muted-foreground block leading-tight">
              Portal de Socio
            </span>
          </div>
        </div>
      )}

      <nav className="flex-1 p-3 space-y-5 overflow-y-auto custom-scrollbar">
        {isTrainer && (
          <div className="space-y-1">
            <p className="px-2.5 pb-1 text-xs font-medium uppercase tracking-widest text-muted-foreground/70">
              Gestión Técnica
            </p>
            <div className="space-y-1">
              {TRAINER_ITEMS.map((item) => {
                const isActive = isPortalItemActive(pathname, item);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onNavigate}
                    className={cn(
                      "group/nav relative flex items-center gap-3 px-3 py-2 rounded-xl text-sm transition-[color,background-color,border-color] duration-200",
                      isActive
                        ? "bg-sidebar-accent border border-primary/40 text-sidebar-accent-foreground font-medium ring-highlight"
                        : "border border-transparent text-muted-foreground hover:bg-surface-2 hover:text-sidebar-foreground"
                    )}
                  >
                    <item.icon
                      className={cn(
                        "size-4 shrink-0 transition-colors",
                        isActive
                          ? "text-sidebar-primary"
                          : "text-muted-foreground group-hover/nav:text-sidebar-foreground"
                      )}
                    />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        <div className="space-y-1">
          <p className="px-2.5 pb-1 text-xs font-medium uppercase tracking-widest text-muted-foreground/70">
            Mi Espacio
          </p>
          <div className="space-y-1">
            {MEMBER_ITEMS.map((item) => {
              const isActive = isPortalItemActive(pathname, item);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  className={cn(
                    "group/nav relative flex items-center gap-3 px-3 py-2 rounded-xl text-sm transition-[color,background-color,border-color] duration-200",
                    isActive
                      ? "bg-sidebar-accent border border-primary/40 text-sidebar-accent-foreground font-medium ring-highlight"
                      : "border border-transparent text-muted-foreground hover:bg-surface-2 hover:text-sidebar-foreground"
                  )}
                >
                  <item.icon
                    className={cn(
                      "size-4 shrink-0 transition-colors",
                      isActive
                        ? "text-sidebar-primary"
                        : "text-muted-foreground group-hover/nav:text-sidebar-foreground"
                    )}
                  />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </nav>

      <div
        className={cn(
          "p-3 shrink-0",
          isMobile && "border-t border-sidebar-border safe-bottom"
        )}
      >
        <div className="p-2.5 rounded-xl bg-surface-2 border border-border ring-highlight flex items-center gap-2.5">
          <Avatar className="size-8 ring-2 ring-primary/30 ring-offset-2 ring-offset-surface-2 shrink-0">
            <AvatarImage src={session?.user?.image || ""} />
            <AvatarFallback className="bg-primary/10 text-primary font-semibold text-xs">
              {session?.user?.name?.substring(0, 2).toUpperCase() ||
                gymName.substring(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold truncate text-foreground">
              {session?.user?.name || "Usuario"}
            </p>
            <p className="text-xs text-muted-foreground truncate">
              {isTrainer ? "Entrenador" : "Socio Activo"}
            </p>
          </div>
          <button
            type="button"
            aria-label="Cerrar sesión"
            onClick={handleLogout}
            className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-danger-subtle transition-colors"
          >
            <LogOut className="size-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
