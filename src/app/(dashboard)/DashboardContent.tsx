"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  Calendar,
  LayoutDashboard,
  Menu,
  MoreHorizontal,
  ScanLine,
  Shield,
  ShoppingBag,
  UserCheck,
  Users,
} from "lucide-react";
import { Sidebar } from "@/components/shared/Sidebar";
import { GymOSLogo } from "@/components/shared/GymOSLogo";
import { NotificationCenter } from "@/components/shared/NotificationCenter";
import { BranchSwitcher } from "@/components/shared/BranchSwitcher";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { UserProvider } from "@/components/shared/UserProvider";
import { CommandPalette, LivePulse } from "@/components/app";
import type { SessionUser } from "@/lib/security";
import type { Branch } from "@/store/use-branch-store";
import type { NotificationItem } from "@/store/use-notifications-store";
import { cn } from "@/lib/utils";
import { useUIStore } from "@/store/use-ui-store";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

export function DashboardContent({
  children,
  branding,
  userRole,
  initialUser = null,
  initialBranches,
  initialNotifications,
}: {
  children: React.ReactNode;
  branding?: Record<string, string>;
  userRole?: string;
  initialUser?: SessionUser | null;
  initialBranches?: Branch[];
  initialNotifications?: NotificationItem[];
}) {
  const pathname = usePathname();
  const { isSidebarOpen } = useUIStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const showBranchSwitcher = userRole !== "SUPER_ADMIN";
  const showKioskShortcut = userRole === "ADMIN" || userRole === "RECEPTIONIST";

  const mobileTabs =
    userRole === "SUPER_ADMIN"
      ? [
          { label: "Torre", href: "/super-admin", icon: Building2, exact: false },
          { label: "Auditoría", href: "/audit-log", icon: Shield, exact: false },
        ]
      : userRole === "TRAINER"
        ? [
            { label: "Panel", href: "/portal/trainer", icon: LayoutDashboard, exact: true },
            { label: "Alumnos", href: "/portal/trainer/members", icon: Users, exact: false },
            { label: "Clases", href: "/portal/trainer/classes", icon: Calendar, exact: false },
            { label: "Asistencia", href: "/attendance", icon: UserCheck, exact: false },
          ]
        : [
            { label: "Inicio", href: "/dashboard", icon: LayoutDashboard, exact: true },
            { label: "Socios", href: "/members", icon: Users, exact: false },
            { label: "Asistencia", href: "/attendance", icon: UserCheck, exact: false },
            { label: "POS", href: "/pos", icon: ShoppingBag, exact: false },
          ];

  const gymName = branding?.["GYM_NAME"] || "GymOS";
  const gymLogo = branding?.["GYM_LOGO"];

  return (
    <UserProvider initialUser={initialUser}>
      <div className="relative flex min-h-screen bg-background overflow-x-hidden">
      <div aria-hidden className="pointer-events-none fixed inset-0 z-0 bg-mesh" />
      <div aria-hidden className="pointer-events-none fixed inset-0 z-0 bg-noise" />

      {/* Mobile Header */}
      <header className="fixed top-0 left-0 right-0 safe-top min-h-14 surface-glass border-b border-border z-50 flex items-center justify-between gap-2 px-3 py-2 sm:px-4 md:hidden">
        <div className="flex items-center gap-2 min-w-0">
          <div className="bg-brand shadow-glow rounded-lg overflow-hidden flex items-center justify-center size-8 shrink-0 relative">
            {gymLogo ? (
              <Image src={gymLogo} alt={gymName} fill className="object-cover" sizes="32px" />
            ) : (
              <GymOSLogo className="size-4 text-primary-foreground" />
            )}
          </div>
          <span className="font-display text-sm font-semibold truncate max-w-32">
            {gymName}
          </span>
        </div>

        <div className="flex items-center gap-1.5 min-w-0 shrink-0">
          <CommandPalette />
          {showBranchSwitcher && <BranchSwitcher initialBranches={initialBranches} />}
          <ThemeToggle />
          <NotificationCenter initialNotifications={initialNotifications} />
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <button
                type="button"
                aria-label="Abrir menú"
                className="size-9 flex items-center justify-center rounded-lg border border-border bg-card hover:bg-muted transition-colors shrink-0"
              >
                <Menu className="size-4" />
              </button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 bg-sidebar border-sidebar-border p-0 flex flex-col">
              <SheetHeader className="p-4 text-left border-b border-sidebar-border shrink-0">
                <SheetTitle className="flex items-center gap-2.5">
                  <div className="bg-brand shadow-glow rounded-lg overflow-hidden flex items-center justify-center size-8 shrink-0 relative">
                    {gymLogo ? (
                      <Image src={gymLogo} alt={gymName} fill className="object-cover" sizes="32px" />
                    ) : (
                      <GymOSLogo className="size-4 text-primary-foreground" />
                    )}
                  </div>
                  <span className="font-display text-base font-semibold truncate">{gymName}</span>
                </SheetTitle>
              </SheetHeader>
              <div className="flex-1 min-h-0 flex flex-col p-2">
                <Sidebar
                  isMobile
                  branding={branding}
                  onNavigate={() => setMobileOpen(false)}
                />
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </header>

      <Sidebar branding={branding} />

      <main
        className={cn(
          "relative z-10 flex-1 min-w-0 overflow-x-hidden transition-[margin] duration-300 ease-out-expo ml-0",
          isSidebarOpen ? "md:ml-70" : "md:ml-22"
        )}
      >
        {/* Desktop Floating Navbar */}
        <div className="hidden md:block sticky top-3 z-30 px-4 sm:px-6 lg:px-8 pt-3">
          <header className="max-w-7xl mx-auto h-14 px-3.5 rounded-2xl surface-glass border border-border shadow-2 ring-highlight flex items-center justify-between gap-2 lg:grid lg:grid-cols-[1fr_minmax(0,24rem)_1fr] lg:gap-3">
            <div className="flex items-center gap-2 min-w-0 shrink-0">
              {showBranchSwitcher ? (
                <BranchSwitcher
                  initialBranches={initialBranches}
                  fallback={
                    <div className="inline-flex items-center rounded-xl border border-border bg-surface-2/80 px-3 py-1.5 ring-highlight max-w-44">
                      <LivePulse tone="primary" label={gymName} />
                    </div>
                  }
                />
              ) : (
                <div className="inline-flex items-center rounded-xl border border-border bg-surface-2/80 px-3 py-1.5 ring-highlight">
                  <LivePulse tone="primary" label="Torre SaaS Global" />
                </div>
              )}
            </div>

            <div className="flex-1 min-w-0 flex justify-center">
              <CommandPalette />
            </div>

            <div className="flex items-center justify-end gap-2 shrink-0">
              {showKioskShortcut && (
                <Link
                  href="/kiosk"
                  title="Modo Kiosco"
                  className="inline-flex items-center gap-1.5 h-9 px-2.5 lg:px-3 rounded-xl border border-border bg-surface-2/80 hover:border-border-strong hover:text-foreground text-xs font-medium text-muted-foreground transition-colors"
                >
                  <ScanLine className="size-3.5 text-primary" />
                  <span className="hidden lg:inline">Kiosk</span>
                </Link>
              )}
              <ThemeToggle />
              <NotificationCenter initialNotifications={initialNotifications} />
            </div>
          </header>
        </div>

        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pt-20 pb-24 md:pt-7 md:pb-8 min-w-0 overflow-x-hidden">
          {children}
        </div>
      </main>

      {/* Native Mobile Bottom Tab Bar */}
      <nav
        aria-label="Navegación inferior"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 surface-glass border-t border-border safe-bottom px-1.5 py-1.5 flex items-center justify-around"
      >
        {mobileTabs.map((tab) => {
          const isActive = tab.exact
            ? pathname === tab.href
            : pathname === tab.href || pathname.startsWith(`${tab.href}/`);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={cn(
                "flex flex-col items-center justify-center gap-1 py-1.5 px-2.5 rounded-xl transition-[color,background-color,transform] active:scale-95 min-w-14",
                isActive
                  ? "text-primary bg-primary/10 font-medium"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <tab.icon className="size-4" />
              <span className="text-xs tracking-tight">{tab.label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="flex flex-col items-center justify-center gap-1 py-1.5 px-2.5 rounded-xl text-muted-foreground hover:text-foreground transition-[color,transform] active:scale-95 min-w-14"
        >
          <MoreHorizontal className="size-4" />
          <span className="text-xs tracking-tight">Más</span>
        </button>
      </nav>
    </div>
    </UserProvider>
  );
}
