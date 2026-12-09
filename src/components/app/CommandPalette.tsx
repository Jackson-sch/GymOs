"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  Building2,
  Calendar,
  CreditCard,
  Dumbbell,
  LayoutDashboard,
  Loader2,
  MapPin,
  Megaphone,
  Package,
  Receipt,
  ScanLine,
  Search,
  Settings,
  Shield,
  ShoppingBag,
  Sparkles,
  TrendingDown,
  UserCheck,
  UserPlus,
  Users,
} from "lucide-react";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { searchMembersAction } from "@/lib/actions/members-actions";
import { useUser } from "@/hooks/use-user";
import { getUserRole } from "@/lib/utils";
import { Kbd } from "./Kbd";

interface NavCommandItem {
  label: string;
  href: string;
  group: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: string[];
  keywords?: string;
}

interface MemberSearchResult {
  id: string;
  fullName: string;
  dni?: string | null;
  phone?: string | null;
}

const NAV_COMMANDS: NavCommandItem[] = [
  {
    label: "Command Center",
    href: "/dashboard",
    group: "Operación",
    icon: LayoutDashboard,
    roles: ["ADMIN", "RECEPTIONIST"],
    keywords: "dashboard inicio vista general",
  },
  {
    label: "Panel Principal",
    href: "/portal/trainer",
    group: "Operación",
    icon: LayoutDashboard,
    roles: ["TRAINER"],
    keywords: "dashboard entrenador",
  },
  {
    label: "Torre SaaS Global",
    href: "/super-admin",
    group: "Administración",
    icon: Building2,
    roles: ["SUPER_ADMIN"],
  },
  {
    label: "Socios",
    href: "/members",
    group: "Operación",
    icon: Users,
    roles: ["ADMIN", "RECEPTIONIST"],
    keywords: "miembros clientes",
  },
  {
    label: "Mis Alumnos",
    href: "/portal/trainer/members",
    group: "Operación",
    icon: Users,
    roles: ["TRAINER"],
    keywords: "socios alumnos entrenador",
  },
  {
    label: "Registrar nuevo socio",
    href: "/members/new",
    group: "Operación",
    icon: UserPlus,
    roles: ["ADMIN", "RECEPTIONIST"],
    keywords: "alta crear miembro",
  },
  {
    label: "Asistencia",
    href: "/attendance",
    group: "Operación",
    icon: UserCheck,
    roles: ["ADMIN", "RECEPTIONIST", "TRAINER"],
    keywords: "check-in entradas",
  },
  {
    label: "Punto de Venta (POS)",
    href: "/pos",
    group: "Operación",
    icon: ShoppingBag,
    roles: ["ADMIN", "RECEPTIONIST"],
    keywords: "tienda productos stock venta",
  },
  {
    label: "Clases",
    href: "/classes",
    group: "Operación",
    icon: Calendar,
    roles: ["ADMIN", "RECEPTIONIST"],
    keywords: "horarios sesiones reservas",
  },
  {
    label: "Mis Clases",
    href: "/portal/trainer/classes",
    group: "Operación",
    icon: Calendar,
    roles: ["TRAINER"],
    keywords: "clases sesiones asistencia",
  },
  {
    label: "Kiosco de Check-in",
    href: "/kiosk",
    group: "Operación",
    icon: ScanLine,
    roles: ["ADMIN", "RECEPTIONIST"],
  },
  {
    label: "Membresías y Planes",
    href: "/memberships",
    group: "Comercial y Finanzas",
    icon: CreditCard,
    roles: ["ADMIN", "RECEPTIONIST"],
  },
  {
    label: "Ingresos y Pagos",
    href: "/payments",
    group: "Comercial y Finanzas",
    icon: Receipt,
    roles: ["ADMIN", "RECEPTIONIST"],
    keywords: "cobros facturas",
  },
  {
    label: "Egresos",
    href: "/expenses",
    group: "Comercial y Finanzas",
    icon: TrendingDown,
    roles: ["ADMIN"],
    keywords: "gastos caja",
  },
  {
    label: "Prospectos (CRM)",
    href: "/leads",
    group: "Comercial y Finanzas",
    icon: UserPlus,
    roles: ["ADMIN", "RECEPTIONIST"],
    keywords: "crm leads embudo",
  },
  {
    label: "Campañas Masivas",
    href: "/campaigns",
    group: "Comercial y Finanzas",
    icon: Megaphone,
    roles: ["ADMIN"],
    keywords: "marketing email sms",
  },
  {
    label: "Reportes",
    href: "/reports",
    group: "Comercial y Finanzas",
    icon: BarChart3,
    roles: ["ADMIN"],
  },
  {
    label: "Rutinas y Ejercicios",
    href: "/routines",
    group: "Entrenamiento",
    icon: Dumbbell,
    roles: ["ADMIN", "TRAINER"],
  },
  {
    label: "Entrenadores",
    href: "/trainers",
    group: "Entrenamiento",
    icon: Sparkles,
    roles: ["ADMIN"],
  },
  {
    label: "Inventario",
    href: "/inventory",
    group: "Administración",
    icon: Package,
    roles: ["ADMIN", "RECEPTIONIST"],
    keywords: "equipos mantenimiento",
  },
  {
    label: "Sedes y Sucursales",
    href: "/branches",
    group: "Administración",
    icon: MapPin,
    roles: ["ADMIN"],
  },
  {
    label: "Configuración",
    href: "/settings",
    group: "Administración",
    icon: Settings,
    roles: ["ADMIN"],
  },
  {
    label: "Auditoría",
    href: "/audit-log",
    group: "Administración",
    icon: Shield,
    roles: ["ADMIN", "SUPER_ADMIN"],
  },
];

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [memberResults, setMemberResults] = useState<MemberSearchResult[]>([]);
  const [searchingMembers, setSearchingMembers] = useState(false);
  const router = useRouter();
  const { user } = useUser();
  const role = getUserRole(user ? { user } : null);
  const canSearchMembers = ["ADMIN", "RECEPTIONIST", "TRAINER"].includes(role);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    const clean = query.trim();
    if (!open || !canSearchMembers || clean.length < 2) {
      setMemberResults([]);
      setSearchingMembers(false);
      return;
    }

    let cancelled = false;
    setSearchingMembers(true);
    const timer = setTimeout(async () => {
      const res = await searchMembersAction(clean);
      if (cancelled) return;
      if (res.success && Array.isArray(res.data)) {
        setMemberResults(res.data as MemberSearchResult[]);
      } else {
        setMemberResults([]);
      }
      setSearchingMembers(false);
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [open, query, canSearchMembers]);

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen) {
      setQuery("");
      setMemberResults([]);
      setSearchingMembers(false);
    }
  };

  const grouped = useMemo(() => {
    const allowed = NAV_COMMANDS.filter((item) => item.roles.includes(role));
    return allowed.reduce<Record<string, NavCommandItem[]>>((acc, item) => {
      if (!acc[item.group]) acc[item.group] = [];
      acc[item.group].push(item);
      return acc;
    }, {});
  }, [role]);

  return (
    <>
      <button
        type="button"
        onClick={() => handleOpenChange(true)}
        className="group hidden md:inline-flex items-center gap-2.5 h-9 w-full max-w-md rounded-xl border border-border bg-surface-2/80 px-3 text-xs text-muted-foreground ring-highlight hover:text-foreground hover:border-border-strong hover:bg-card transition-[color,background-color,border-color] duration-200"
      >
        <Search className="size-3.5 shrink-0 transition-colors group-hover:text-primary" />
        <span className="flex-1 text-left truncate">Buscar módulo o socio...</span>
        <span className="pointer-events-none hidden lg:flex items-center gap-1">
          <Kbd>Ctrl</Kbd>
          <Kbd>K</Kbd>
        </span>
      </button>

      <button
        type="button"
        aria-label="Buscar módulo"
        onClick={() => handleOpenChange(true)}
        className="md:hidden size-9 inline-flex items-center justify-center rounded-xl border border-border bg-surface-2/80 text-muted-foreground hover:text-foreground hover:bg-surface-3 transition-colors"
      >
        <Search className="size-4" />
      </button>

      <CommandDialog
        open={open}
        onOpenChange={handleOpenChange}
        title="Navegación rápida"
        description="Busca un módulo o un socio de GymOS"
        className="rounded-2xl! shadow-3 border border-border"
      >
        <Command className="rounded-2xl">
          <CommandInput
            value={query}
            onValueChange={setQuery}
            placeholder={
              canSearchMembers
                ? "Buscar módulo o socio por nombre / DNI..."
                : "Buscar módulo (socios, pagos, clases...)"
            }
          />
          <CommandList>
            <CommandEmpty>
              {searchingMembers ? "Buscando socios..." : "No se encontraron resultados."}
            </CommandEmpty>

            {canSearchMembers && (searchingMembers || memberResults.length > 0) && (
              <CommandGroup heading="Socios encontrados">
                {searchingMembers && memberResults.length === 0 ? (
                  <div className="flex items-center gap-2 px-3 py-2 text-xs text-muted-foreground">
                    <Loader2 className="size-3.5 animate-spin text-primary" />
                    Buscando socios...
                  </div>
                ) : (
                  memberResults.map((member) => (
                    <CommandItem
                      key={member.id}
                      value={`${query} ${member.fullName} ${member.dni || ""} ${member.phone || ""}`}
                      onSelect={() => {
                        handleOpenChange(false);
                        router.push(`/members/${member.id}`);
                      }}
                      className="group/cmd rounded-lg py-2.5 data-[selected=true]:bg-sidebar-accent data-[selected=true]:text-sidebar-accent-foreground"
                    >
                      <span className="size-7 rounded-lg border border-border bg-surface-2 flex items-center justify-center shrink-0 group-data-[selected=true]/cmd:border-primary/40 group-data-[selected=true]/cmd:text-primary">
                        <Users className="size-3.5" />
                      </span>
                      <div className="flex flex-1 items-center justify-between gap-2 min-w-0">
                        <span className="font-medium truncate">{member.fullName}</span>
                        {(member.dni || member.phone) && (
                          <span className="text-xs font-mono text-muted-foreground shrink-0">
                            {member.dni ? `DNI ${member.dni}` : member.phone}
                          </span>
                        )}
                      </div>
                    </CommandItem>
                  ))
                )}
              </CommandGroup>
            )}

            {Object.entries(grouped).map(([groupName, items]) => (
              <CommandGroup key={groupName} heading={groupName}>
                {items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <CommandItem
                      key={item.href}
                      value={`${item.label} ${item.keywords || ""}`}
                      onSelect={() => {
                        handleOpenChange(false);
                        router.push(item.href);
                      }}
                      className="group/cmd rounded-lg py-2.5 data-[selected=true]:bg-sidebar-accent data-[selected=true]:text-sidebar-accent-foreground"
                    >
                      <span className="size-7 rounded-lg border border-border bg-surface-2 flex items-center justify-center shrink-0 group-data-[selected=true]/cmd:border-primary/40 group-data-[selected=true]/cmd:text-primary">
                        <Icon className="size-3.5" />
                      </span>
                      <span className="font-medium">{item.label}</span>
                    </CommandItem>
                  );
                })}
              </CommandGroup>
            ))}
          </CommandList>
        </Command>
      </CommandDialog>
    </>
  );
}
