"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Calendar, CreditCard, Dumbbell, LayoutDashboard, Menu, QrCode, User } from "lucide-react";
import { PortalSidebar } from "@/components/shared/PortalSidebar";
import { NotificationCenter } from "@/components/shared/NotificationCenter";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { LivePulse } from "@/components/app";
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
}: {
  children: React.ReactNode;
  branding?: Record<string, string>;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const gymName = branding?.["GYM_NAME"] || "GymOS";
  const gymLogo = branding?.["GYM_LOGO"];

  return (
    <div className="relative flex min-h-screen bg-background overflow-x-hidden">
      <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-0 h-120 overflow-hidden">
        <div className="absolute inset-0 bg-mesh animate-mesh-drift" />
        <div className="absolute inset-0 bg-grid" />
      </div>
      <div aria-hidden className="pointer-events-none fixed inset-0 z-0 bg-noise" />

      {/* Mobile Header */}
      <header className="fixed top-0 left-0 right-0 h-14 surface-glass border-b border-border z-50 flex items-center justify-between px-4 md:hidden">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="bg-brand shadow-glow rounded-lg overflow-hidden flex items-center justify-center size-8 relative shrink-0">
            {gymLogo ? (
              <Image src={gymLogo} alt={gymName} fill className="object-cover" sizes="32px" />
            ) : (
              <Dumbbell className="size-4 text-primary-foreground" />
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
                      <Dumbbell className="size-4 text-primary-foreground" />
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
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 surface-glass border-t border-border px-2 py-1.5 flex items-center justify-around">
        {MOBILE_TABS.map((tab) => {
          const isActive = pathname === tab.href;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={cn(
                "flex flex-col items-center justify-center gap-1 py-1.5 px-3 rounded-xl transition-colors min-w-14",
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
  );
}
