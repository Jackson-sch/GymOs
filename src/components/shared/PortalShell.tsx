"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Calendar, CreditCard, LayoutDashboard, Menu, QrCode, User } from "lucide-react";
import { PortalSidebar } from "@/components/shared/PortalSidebar";
import { NotificationCenter } from "@/components/shared/NotificationCenter";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { UserProvider } from "@/components/shared/UserProvider";
import { GymOSLogo } from "@/components/shared/GymOSLogo";
import { LivePulse } from "@/components/app";
import type { SessionUser } from "@/lib/security";
import { cn } from "@/lib/utils";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

const MOBILE_TABS = [
  { label: "Resumen", icon: LayoutDashboard, href: "/portal" },
  { label: "QR", icon: QrCode, href: "/portal/qr" },
  { label: "Clases", icon: Calendar, href: "/portal/classes" },
  { label: "Pagos", icon: CreditCard, href: "/portal/payments" },
  { label: "Perfil", icon: User, href: "/portal/profile" },
];

export function PortalShell({
  children,
  branding,
  initialUser = null,
}: {
  children: React.ReactNode;
  branding?: Record<string, string>;
  initialUser?: SessionUser | null;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const gymName = branding?.["GYM_NAME"] || "GymOS";
  const gymLogo = branding?.["GYM_LOGO"];

  return (
    <UserProvider initialUser={initialUser}>
      <div className="relative flex min-h-screen bg-background overflow-x-hidden">
      <div aria-hidden className="pointer-events-none fixed inset-0 z-0 bg-mesh" />
      <div aria-hidden className="pointer-events-none fixed inset-0 z-0 bg-noise" />

      {/* Mobile Header */}
      <header className="fixed top-0 left-0 right-0 safe-top min-h-14 surface-glass border-b border-border z-50 flex items-center justify-between px-4 py-2 md:hidden">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="bg-brand shadow-glow rounded-lg overflow-hidden flex items-center justify-center size-8 relative shrink-0">
            {gymLogo ? (
              <Image src={gymLogo} alt={gymName} fill className="object-cover" sizes="32px" />
            ) : (
              <GymOSLogo className="size-4 text-primary-foreground" />
            )}
          </div>
          <span className="font-display text-sm font-semibold truncate max-w-36">
            {gymName}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <ThemeToggle />
          <NotificationCenter />
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <button
                type="button"
                aria-label="Abrir menú del portal"
                className="size-9 flex items-center justify-center rounded-xl border border-border bg-surface-2/80 hover:bg-surface-3 transition-colors"
              >
                <Menu className="size-4" />
              </button>
            </SheetTrigger>
            <SheetContent
              side="left"
              className="w-72 bg-sidebar border-sidebar-border p-0 flex flex-col"
            >
              <SheetHeader className="p-4 text-left border-b border-sidebar-border">
                <SheetTitle className="flex items-center gap-2.5">
                  <div className="bg-brand shadow-glow rounded-lg overflow-hidden flex items-center justify-center size-8 relative shrink-0">
                    {gymLogo ? (
                      <Image src={gymLogo} alt={gymName} fill className="object-cover" sizes="32px" />
                    ) : (
                      <GymOSLogo className="size-4 text-primary-foreground" />
                    )}
                  </div>
                  <span className="font-display text-base font-semibold truncate">{gymName}</span>
                </SheetTitle>
              </SheetHeader>
              <div className="flex-1 overflow-y-auto p-2">
                <PortalSidebar
                  isMobile
                  branding={branding}
                  onNavigate={() => setMobileOpen(false)}
                />
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </header>

      <PortalSidebar branding={branding} />

      <main className="relative z-10 flex-1 md:ml-70 min-w-0 overflow-x-hidden">
        <div className="hidden md:block sticky top-3 z-30 px-4 sm:px-6 lg:px-8 pt-3">
          <header className="max-w-7xl mx-auto h-14 px-4 rounded-2xl surface-glass border border-border shadow-2 ring-highlight flex items-center justify-between gap-3">
            <div className="inline-flex items-center rounded-xl border border-border bg-surface-2/80 px-3 py-1.5 ring-highlight">
              <LivePulse tone="primary" label="Portal del Socio" />
            </div>
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <NotificationCenter />
            </div>
          </header>
        </div>
        <div className="w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-6 pt-20 pb-24 md:pt-7 md:pb-10 mx-auto">
          {children}
        </div>
      </main>

      {/* Mobile Quick Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 surface-glass border-t border-border safe-bottom px-2 pt-1.5 pb-1.5 flex items-end justify-around">
        {MOBILE_TABS.map((tab) => {
          const isActive =
            tab.href === "/portal"
              ? pathname === "/portal"
              : pathname === tab.href || pathname.startsWith(`${tab.href}/`);
          const isQrCenter = tab.href === "/portal/qr";

          if (isQrCenter) {
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className="flex flex-col items-center justify-center gap-1 min-w-14 active:scale-95 transition-transform"
              >
                <span
                  className={cn(
                    "size-11 -mt-4 rounded-2xl flex items-center justify-center shadow-glow ring-highlight transition-colors",
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "bg-brand text-primary-foreground"
                  )}
                >
                  <tab.icon className="size-5" />
                </span>
                <span className={cn("text-xs tracking-tight", isActive ? "text-primary font-semibold" : "text-muted-foreground")}>
                  {tab.label}
                </span>
              </Link>
            );
          }

          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={cn(
                "flex flex-col items-center justify-center gap-1 py-1.5 px-3 rounded-xl transition-[color,background-color,transform] active:scale-95 min-w-14",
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
      </nav>
    </div>
    </UserProvider>
  );
}
