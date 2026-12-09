"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Building2,
  Calendar,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Dumbbell,
  LayoutDashboard,
  LogOut,
  MapPin,
  Megaphone,
  Package,
  Receipt,
  ScanLine,
  Settings,
  Shield,
  ShoppingBag,
  Sparkles,
  TrendingDown,
  UserCheck,
  UserPlus,
  Users,
} from "lucide-react";
import { cn, getUserRole } from "@/lib/utils";
import { GymOSLogo } from "@/components/shared/GymOSLogo";
import { useUIStore } from "@/store/use-ui-store";
import { createClient } from "@/lib/supabase/client";
import { useUser } from "@/hooks/use-user";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface MenuItem {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  href: string;
  roles: string[];
  exact?: boolean;
  mobileOnly?: boolean;
}

interface MenuGroup {
  title: string;
  items: MenuItem[];
}

const menuGroups: MenuGroup[] = [
  {
    title: "Torre SaaS",
    items: [
      { label: "Torre SaaS Global", icon: Building2, href: "/super-admin", roles: ["SUPER_ADMIN"] },
      { label: "Auditoría Global", icon: Shield, href: "/audit-log", roles: ["SUPER_ADMIN"] },
    ],
  },
  {
    title: "Operación",
    items: [
      { label: "Command Center", icon: LayoutDashboard, href: "/dashboard", roles: ["ADMIN", "RECEPTIONIST"], exact: true },
      { label: "Panel Principal", icon: LayoutDashboard, href: "/portal/trainer", roles: ["TRAINER"], exact: true },
      { label: "Socios", icon: Users, href: "/members", roles: ["ADMIN", "RECEPTIONIST"] },
      { label: "Mis Alumnos", icon: Users, href: "/portal/trainer/members", roles: ["TRAINER"] },
      { label: "Asistencia", icon: UserCheck, href: "/attendance", roles: ["ADMIN", "RECEPTIONIST", "TRAINER"] },
      { label: "Punto de Venta", icon: ShoppingBag, href: "/pos", roles: ["ADMIN", "RECEPTIONIST"] },
      { label: "Clases", icon: Calendar, href: "/classes", roles: ["ADMIN", "RECEPTIONIST"] },
      { label: "Mis Clases", icon: Calendar, href: "/portal/trainer/classes", roles: ["TRAINER"] },
      { label: "Kiosco", icon: ScanLine, href: "/kiosk", roles: ["ADMIN", "RECEPTIONIST"], mobileOnly: true },
    ],
  },
  {
    title: "Comercial y Finanzas",
    items: [
      { label: "Membresías", icon: CreditCard, href: "/memberships", roles: ["ADMIN", "RECEPTIONIST"] },
      { label: "Ingresos", icon: Receipt, href: "/payments", roles: ["ADMIN", "RECEPTIONIST"] },
      { label: "Egresos", icon: TrendingDown, href: "/expenses", roles: ["ADMIN"] },
      { label: "Prospectos", icon: UserPlus, href: "/leads", roles: ["ADMIN", "RECEPTIONIST"] },
      { label: "Campañas", icon: Megaphone, href: "/campaigns", roles: ["ADMIN"] },
      { label: "Reportes", icon: BarChart3, href: "/reports", roles: ["ADMIN"] },
    ],
  },
  {
    title: "Entrenamiento",
    items: [
      { label: "Rutinas", icon: Dumbbell, href: "/routines", roles: ["ADMIN", "TRAINER"] },
      { label: "Entrenadores", icon: Sparkles, href: "/trainers", roles: ["ADMIN"] },
    ],
  },
  {
    title: "Administración",
    items: [
      { label: "Inventario", icon: Package, href: "/inventory", roles: ["ADMIN", "RECEPTIONIST"] },
      { label: "Sedes", icon: MapPin, href: "/branches", roles: ["ADMIN"] },
      { label: "Configuración", icon: Settings, href: "/settings", roles: ["ADMIN"] },
      { label: "Auditoría", icon: Shield, href: "/audit-log", roles: ["ADMIN"] },
    ],
  },
];

export function Sidebar({
  isMobile,
  branding,
  onNavigate,
}: {
  isMobile?: boolean;
  branding?: Record<string, string>;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const { push } = useRouter();
  const { isSidebarOpen, toggleSidebar } = useUIStore();
  const { user, loading: isPending } = useUser();
  const session = user ? { user } : null;

  const gymName = branding?.["GYM_NAME"] || "GymOS";
  const gymLogo = branding?.["GYM_LOGO"];

  const handleLogout = async () => {
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
    } catch (err) {
      console.error("Error al cerrar sesión:", err);
    } finally {
      onNavigate?.();
      push("/login");
    }
  };

  const expanded = Boolean(isMobile || isSidebarOpen);
  const role = getUserRole(session);

  return (
    <aside
      className={cn(
        !isMobile &&
          "fixed top-3 bottom-3 left-3 z-40 hidden md:flex flex-col rounded-2xl bg-sidebar border border-sidebar-border shadow-2 transition-[width] duration-300 ease-out-expo",
        !isMobile && (isSidebarOpen ? "w-64" : "w-16"),
        isMobile && "w-full h-full flex flex-col min-h-0"
      )}
    >
      {!isMobile && (
        <div
          className={cn(
            "relative flex items-center shrink-0 border-b border-sidebar-border/60 mb-3",
            expanded ? "h-16 justify-between px-3.5" : "flex-col gap-2 py-3 px-2"
          )}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="bg-brand rounded-xl flex items-center justify-center size-9 relative shrink-0 overflow-hidden shadow-glow">
              {gymLogo ? (
                <Image src={gymLogo} alt={gymName} fill sizes="36px" className="object-cover" />
              ) : (
                <GymOSLogo className="size-4 text-primary-foreground" />
              )}
            </div>
            {expanded && (
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="block font-display text-base font-semibold text-sidebar-foreground truncate leading-tight">
                    {gymName}
                  </span>
                  <span className="px-1.5 py-0.5 rounded-full border border-primary/40 bg-primary/10 text-primary font-mono text-xs font-semibold leading-none tracking-wider shrink-0">
                    PULSE
                  </span>
                </div>
                <span className="block text-xs text-muted-foreground truncate">Performance OS</span>
              </div>
            )}
          </div>

          <button
            type="button"
            aria-label={isSidebarOpen ? "Colapsar menú" : "Expandir menú"}
            onClick={toggleSidebar}
            className="size-7 flex items-center justify-center rounded-lg bg-surface-2 border border-border hover:border-border-strong text-muted-foreground hover:text-foreground transition-colors shrink-0"
          >
            {isSidebarOpen ? (
              <ChevronLeft className="size-3.5" />
            ) : (
              <ChevronRight className="size-3.5" />
            )}
          </button>
        </div>
      )}

      <nav className="flex-1 px-2.5 pb-2.5 space-y-5 overflow-y-auto custom-scrollbar">
        <TooltipProvider>
          {menuGroups.map((group, groupIndex) => {
            const visibleItems = group.items.filter(
              (item) => item.roles.includes(role) && (!item.mobileOnly || Boolean(isMobile))
            );
            if (visibleItems.length === 0) return null;

            return (
              <div key={group.title} className="space-y-1">
                {expanded ? (
                  <p className="px-2.5 pb-1.5 text-xs font-medium uppercase tracking-widest text-muted-foreground/70">
                    {group.title}
                  </p>
                ) : (
                  groupIndex > 0 && <div className="mx-1.5 my-2 border-t border-sidebar-border" />
                )}

                {visibleItems.map((item) => {
                  const basePath = item.href.split("?")[0];
                  const isActive =
                    item.exact || basePath === "/"
                      ? pathname === basePath
                      : pathname === basePath || pathname.startsWith(`${basePath}/`);

                  const linkNode = (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={onNavigate}
                      className={cn(
                        "group/nav relative flex items-center rounded-xl text-sm transition-[color,background-color,border-color] duration-200",
                        expanded ? "gap-3 px-3 py-2" : "justify-center p-2.5",
                        isActive
                          ? "bg-sidebar-accent border border-primary/40 text-sidebar-accent-foreground font-medium ring-highlight"
                          : "border border-transparent text-muted-foreground hover:text-sidebar-foreground hover:bg-surface-2"
                      )}
                    >
                      <item.icon
                        className={cn(
                          "size-4 shrink-0 transition-colors",
                          isActive ? "text-sidebar-primary" : "text-muted-foreground group-hover/nav:text-sidebar-foreground"
                        )}
                      />
                      {expanded && <span className="truncate">{item.label}</span>}
                    </Link>
                  );

                  if (!expanded) {
                    return (
                      <Tooltip key={item.href} delayDuration={0}>
                        <TooltipTrigger asChild>{linkNode}</TooltipTrigger>
                        <TooltipContent align="center" side="right" className="font-medium">
                          {item.label}
                        </TooltipContent>
                      </Tooltip>
                    );
                  }

                  return linkNode;
                })}
              </div>
            );
          })}
        </TooltipProvider>
      </nav>

      <div
        className={cn(
          "p-2.5 shrink-0",
          isMobile && "border-t border-sidebar-border safe-bottom space-y-2"
        )}
      >
        <div
          className={cn(
            "rounded-xl border border-border bg-surface-2 p-2 ring-highlight",
            expanded ? "flex items-center gap-2.5" : "flex flex-col items-center gap-2"
          )}
        >
          {isPending ? (
            <>
              <div className="size-8 rounded-full bg-muted animate-pulse shrink-0" />
              {expanded && (
                <div className="flex-1 space-y-1.5 min-w-0">
                  <div className="h-3 w-20 bg-muted rounded animate-pulse" />
                  <div className="h-2.5 w-14 bg-muted rounded animate-pulse" />
                </div>
              )}
            </>
          ) : (
            <>
              <Avatar className="size-8 ring-2 ring-primary/30 ring-offset-2 ring-offset-surface-2 shrink-0">
                <AvatarImage src={session?.user?.image || ""} />
                <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
                  {session?.user?.name?.substring(0, 2).toUpperCase() ||
                    gymName.substring(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>

              {expanded && (
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-foreground truncate">
                    {session?.user?.name || "Invitado"}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {role === "SUPER_ADMIN"
                      ? "Super Admin"
                      : role === "TRAINER"
                        ? "Entrenador"
                        : role === "MEMBER"
                          ? "Socio"
                          : role === "RECEPTIONIST"
                            ? "Recepción"
                            : "Admin"}
                  </p>
                </div>
              )}

              {expanded ? (
                <button
                  type="button"
                  aria-label="Cerrar sesión"
                  onClick={handleLogout}
                  className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-danger-subtle transition-colors"
                >
                  <LogOut className="size-4" />
                </button>
              ) : (
                <TooltipProvider>
                  <Tooltip delayDuration={0}>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        aria-label="Cerrar sesión"
                        onClick={handleLogout}
                        className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-danger-subtle transition-colors"
                      >
                        <LogOut className="size-4" />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent side="right">Cerrar sesión</TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              )}
            </>
          )}
        </div>

        {isMobile && (
          <button
            type="button"
            onClick={handleLogout}
            className="w-full h-10 px-3 rounded-xl border border-danger/30 bg-danger-subtle text-danger hover:brightness-110 transition-all flex items-center justify-center gap-2 text-xs font-semibold"
          >
            <LogOut className="size-4" />
            <span>Cerrar sesión</span>
          </button>
        )}
      </div>
    </aside>
  );
}
