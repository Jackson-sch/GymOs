"use client";

import React, { useState, useTransition, useMemo, useCallback } from "react";
import {
  Bell,
  Mail,
  Smartphone,
  Search,
  RefreshCw,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Info,
  AlertTriangle,
  ArrowLeft,
  Filter,
  MessageSquare,
  Sparkles,
  Send,
  Eye,
  LayoutList,
  Grid,
  User,
  ArrowUpDown,
} from "lucide-react";
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  useReactTable,
  getPaginationRowModel,
  SortingState,
  getSortedRowModel,
} from "@tanstack/react-table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { useQueryState, parseAsString } from "nuqs";
import {
  getAllAppNotificationsAction,
  deleteNotificationAction,
} from "@/lib/actions/notification-actions";
import { formatDate, formatTime } from "@/lib/formats";
import { toast } from "sonner";
import Link from "next/link";
import { cn } from "@/lib/utils";
import {
  PageHeader,
  StatCard,
  FilterBar,
  Section,
  EmptyState,
} from "@/components/app";

// Helper to determine icon
const getIcon = (item: NotificationItem) => {
  const title = item.title?.toLowerCase() || "";
  if (title.includes("email") || title.includes("correo") || title.includes("bienvenida") ||
      title.includes("membresía") || title.includes("recibo") || title.includes("pago") || title.includes("reserva")) {
    return { icon: Mail, bg: "bg-info-subtle text-info border-info/30", label: "Correo / Email" };
  }
  if (title.includes("whatsapp") || title.includes("sms")) {
    return { icon: Smartphone, bg: "bg-success-subtle text-success border-success/30", label: "Móvil / WhatsApp" };
  }
  return { icon: Bell, bg: "bg-primary/10 text-primary border-primary/30", label: "Sistema" };
};

// Helper for type badges
const getTypeBadge = (type: string) => {
  switch (type) {
    case "SUCCESS": return { label: "Éxito", className: "bg-success-subtle text-success border-success/30" };
    case "WARNING": return { label: "Aviso", className: "bg-warning-subtle text-warning border-warning/30" };
    case "ERROR": return { label: "Error", className: "bg-danger-subtle text-danger border-danger/30" };
    default: return { label: "Info", className: "bg-info-subtle text-info border-info/30" };
  }
};

interface NotificationItem {
  id: string;
  memberId: string;
  title: string;
  message: string;
  type: string;
  read: boolean;
  createdAt: string | Date;
  member?: {
    fullName: string;
    email: string | null;
    phone: string;
  };
}

export function NotificationsClient({
  initialNotifications,
}: {
  initialNotifications: NotificationItem[];
}) {
  const [notifications, setNotifications] =
    useState<NotificationItem[]>(initialNotifications);
  const [isPending, startTransition] = useTransition();
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // View Mode: "table" (TanStack Data-Grid) or "cards"
  const [viewMode, setViewMode] = useState<"table" | "cards">("table");

  // Selected Notification for Detail Dialog Inspection
  const [selectedNotification, setSelectedNotification] =
    useState<NotificationItem | null>(null);

  // TanStack Sorting state
  const [sorting, setSorting] = useState<SortingState>([]);

  // nuqs query state for search and filter
  const [filterType, setFilterType] = useQueryState(
    "type",
    parseAsString.withDefault("ALL").withOptions({ shallow: false }),
  );
  const [searchQuery, setSearchQuery] = useQueryState(
    "search",
    parseAsString.withDefault("").withOptions({ shallow: false }),
  );

  const fetchNotifications = async (
    type = filterType,
    search = searchQuery,
  ) => {
    startTransition(async () => {
      const res = await getAllAppNotificationsAction(type, search);
      if (res.success && res.data) {
        setNotifications(res.data);
      } else {
        toast.error(res.error || "Error al actualizar notificaciones");
      }
    });
  };

  const handleFilterChange = (newType: string) => {
    setFilterType(newType);
    fetchNotifications(newType, searchQuery);
  };

  const handleSearchChange = (val: string) => {
    setSearchQuery(val);
    fetchNotifications(filterType, val);
  };

  const handleDelete = useCallback(async (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setDeletingId(id);
    const res = await deleteNotificationAction(id);
    if (res.success) {
      toast.success("Notificación eliminada del registro");
      setNotifications((prev) => prev.filter((item) => item.id !== id));
      if (selectedNotification?.id === id) {
        setSelectedNotification(null);
      }
    } else {
      toast.error(res.error || "Error al eliminar");
    }
    setDeletingId(null);
  }, [selectedNotification]);



  // Define TanStack Columns
  const columns = useMemo<ColumnDef<NotificationItem>[]>(
    () => [
      {
        accessorKey: "type",
        header: "Canal / Tipo",
        cell: ({ row }) => {
          const item = row.original;
          const { icon: Icon, bg, label } = getIcon(item);
          return (
            <div className="flex items-center gap-2.5 py-1">
              <div
                className={cn(
                  "size-8 rounded-lg border flex items-center justify-center shrink-0",
                  bg,
                )}
              >
                <Icon className="size-4" />
              </div>
              <span className="text-xs font-medium text-foreground">
                {label}
              </span>
            </div>
          );
        },
      },
      {
        id: "recipient",
        header: "Socio / Destinatario",
        cell: ({ row }) => {
          const member = row.original.member;
          return member ? (
            <div className="flex items-center gap-2.5">
              <Avatar className="size-7 border border-border">
                <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
                  {member.fullName.substring(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="text-xs font-semibold text-foreground leading-tight">
                  {member.fullName}
                </p>
                <p className="text-xs text-muted-foreground font-mono">
                  {member.email || member.phone}
                </p>
              </div>
            </div>
          ) : (
            <span className="text-xs text-muted-foreground italic">
              Sistema General
            </span>
          );
        },
      },
      {
        accessorKey: "title",
        header: "Asunto & Mensaje",
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div className="max-w-xs">
              <p className="text-xs font-semibold text-foreground truncate">
                {item.title}
              </p>
              <p className="text-xs text-muted-foreground truncate">
                {item.message}
              </p>
            </div>
          );
        },
      },
      {
        accessorKey: "type_status",
        header: "Estado",
        cell: ({ row }) => {
          const badge = getTypeBadge(row.original.type);
          return (
            <Badge
              variant="outline"
              className={cn(
                "text-xs font-medium py-0.5 px-2.5",
                badge.className,
              )}
            >
              {badge.label}
            </Badge>
          );
        },
      },
      {
        accessorKey: "createdAt",
        header: ({ column }) => (
          <button
            type="button"
            className="flex items-center gap-1 cursor-pointer select-none appearance-none bg-transparent border-none p-0 text-inherit font-inherit"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          >
            Fecha & Hora
            <ArrowUpDown className="size-3 opacity-60" />
          </button>
        ),
        cell: ({ row }) => {
          const date = row.original.createdAt;
          return (
            <div className="flex flex-col">
              <span className="font-medium text-foreground text-xs">
                {formatDate(date)}
              </span>
              <span className="text-xs font-mono text-muted-foreground">
                {formatTime(date)}
              </span>
            </div>
          );
        },
      },
      {
        id: "actions",
        header: () => <div className="text-right pr-4">Acciones</div>,
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div className="flex items-center justify-end gap-1.5 pr-2">
              <Button
                size="icon"
                variant="ghost"
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedNotification(item);
                }}
                className="size-8 rounded-lg text-muted-foreground hover:text-primary hover:bg-primary/10"
                title="Ver contenido completo"
              >
                <Eye className="size-3.5" />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                onClick={(e) => handleDelete(item.id, e)}
                disabled={deletingId === item.id}
                className="size-8 rounded-lg text-muted-foreground hover:text-danger hover:bg-danger-subtle"
                title="Eliminar notificación"
              >
                <Trash2
                  className={cn(
                    "size-3.5",
                    deletingId === item.id && "animate-spin",
                  )}
                />
              </Button>
            </div>
          );
        },
      },
    ],
    [deletingId, handleDelete],
  );

  // TanStack Table Instance
  const table = useReactTable({
    data: notifications,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    onSortingChange: setSorting,
    getSortedRowModel: getSortedRowModel(),
    initialState: {
      pagination: {
        pageSize: 10,
      },
    },
    state: {
      sorting,
    },
  });

  // Calculate stats
  const totalCount = notifications.length;
  const emailsCount = notifications.filter((n) => {
    const t = (n.title || "").toLowerCase();
    return (
      t.includes("email") ||
      t.includes("correo") ||
      t.includes("bienvenida") ||
      t.includes("membresía") ||
      t.includes("recibo") ||
      t.includes("pago") ||
      t.includes("reserva")
    );
  }).length;
  const smsCount = notifications.filter((n) => {
    const t = (n.title || "").toLowerCase();
    return t.includes("sms") || t.includes("whatsapp");
  }).length;

  return (
    <div className="space-y-6 w-full pb-8">
      {/* Header */}
      <PageHeader
        title="Centro de Control de Comunicaciones"
        description="Supervisión en tiempo real de correos electrónicos, SMS y alertas de sistema enviadas a los socios."
        badge="TanStack Data-Grid v8"
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <Button asChild variant="outline" size="sm" className="gap-1.5">
              <Link href="/settings?tab=notifications">
                <ArrowLeft className="size-4" />
                Volver
              </Link>
            </Button>
            <Button
              onClick={() => fetchNotifications()}
              disabled={isPending}
              variant="outline"
              size="sm"
              className="gap-2"
            >
              <RefreshCw
                className={cn("size-4 text-primary", isPending && "animate-spin")}
              />
              Sincronizar Datos
            </Button>
          </div>
        }
      />

      {/* KPI Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard
          label="Total Mensajes"
          value={totalCount}
          icon={MessageSquare}
          hint="100% procesado correctamente"
          deltaTone="success"
        />
        <StatCard
          label="Correos / Emails"
          value={emailsCount}
          icon={Mail}
          hint="Bienvenida, pagos y facturas"
          deltaTone="info"
        />
        <StatCard
          label="Móvil / WhatsApp"
          value={smsCount}
          icon={Smartphone}
          hint="Alertas de vencimiento enviadas"
          deltaTone="success"
        />
      </div>

      {/* Filter & Search Bar + View Mode Toggle */}
      <FilterBar
        searchValue={searchQuery}
        onSearchChange={handleSearchChange}
        searchPlaceholder="Buscar por nombre de socio..."
        filters={
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
            <Filter className="size-4 text-muted-foreground mr-1 hidden sm:block shrink-0" />
            {[
              { id: "ALL", label: "Todas" },
              { id: "INFO", label: "Informativas" },
              { id: "SUCCESS", label: "Éxito" },
              { id: "WARNING", label: "Avisos" },
              { id: "ERROR", label: "Errores" },
            ].map((tab) => (
              <Button
                key={tab.id}
                onClick={() => handleFilterChange(tab.id)}
                variant={filterType === tab.id ? "default" : "ghost"}
                size="sm"
                className="text-xs font-medium whitespace-nowrap"
              >
                {tab.label}
              </Button>
            ))}
          </div>
        }
        actions={
          <div className="flex items-center p-1 rounded-lg bg-surface-2 border border-border shrink-0">
            <Button
              size="sm"
              variant={viewMode === "table" ? "default" : "ghost"}
              onClick={() => setViewMode("table")}
              className="h-7 px-2.5 text-xs gap-1.5 font-medium"
              title="TanStack Table (Data-Grid)"
            >
              <LayoutList className="size-3.5" />
              <span className="hidden sm:inline">Tabla</span>
            </Button>
            <Button
              size="sm"
              variant={viewMode === "cards" ? "default" : "ghost"}
              onClick={() => setViewMode("cards")}
              className="h-7 px-2.5 text-xs gap-1.5 font-medium"
              title="Vista de Tarjetas"
            >
              <Grid className="size-3.5" />
              <span className="hidden sm:inline">Tarjetas</span>
            </Button>
          </div>
        }
      />

      {/* Main Content Area */}
      {isPending && notifications.length === 0 ? (
        <Section className="py-12 flex flex-col items-center justify-center text-center">
          <RefreshCw className="size-8 text-primary animate-spin mb-3" />
          <h3 className="text-base font-semibold">Sincronizando notificaciones...</h3>
          <p className="text-xs text-muted-foreground mt-1">
            Conectando con la base de datos de GymOS
          </p>
        </Section>
      ) : notifications.length === 0 ? (
        <Section>
          <EmptyState
            icon={Bell}
            title="No se encontraron registros"
            description={
              searchQuery || filterType !== "ALL"
                ? "Ningún registro coincide con los criterios de búsqueda actuales."
                : "Aún no se han registrado envíos de correos o alertas automáticas."
            }
            action={
              searchQuery || filterType !== "ALL" ? (
                <Button
                  onClick={() => {
                    setSearchQuery("");
                    setFilterType("ALL");
                    fetchNotifications("ALL", "");
                  }}
                  variant="outline"
                  size="sm"
                >
                  Limpiar Filtros
                </Button>
              ) : undefined
            }
          />
        </Section>
      ) : viewMode === "table" ? (
        /* TANSTACK TABLE V8 DATA-GRID VIEW */
        <Section noPadding>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border bg-surface">
                  {table.getHeaderGroups().map((headerGroup) => (
                    <React.Fragment key={headerGroup.id}>
                      {headerGroup.headers.map((header) => (
                        <th
                          key={header.id}
                          className="px-6 py-3.5 text-xs font-medium text-muted-foreground"
                        >
                          {header.isPlaceholder
                            ? null
                            : flexRender(
                                header.column.columnDef.header,
                                header.getContext(),
                              )}
                        </th>
                      ))}
                    </React.Fragment>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {table.getRowModel().rows.map((row) => (
                  <tr
                    key={row.id}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } }}
                    onClick={() => setSelectedNotification(row.original)}
                    className="hover:bg-surface/60 transition-colors cursor-pointer group"
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className="px-6 py-3.5 text-xs">
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext(),
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* TanStack Native Pagination Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between px-6 py-3.5 border-t border-border bg-surface gap-4">
            <div className="text-xs text-muted-foreground font-medium">
              Página{" "}
              <span className="font-semibold text-foreground font-mono">
                {table.getState().pagination.pageIndex + 1}
              </span>{" "}
              de{" "}
              <span className="font-semibold text-foreground font-mono">
                {table.getPageCount()}
              </span>{" "}
              • {notifications.length} registros totales
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
                className="h-8 text-xs font-medium"
              >
                Anterior
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
                className="h-8 text-xs font-medium"
              >
                Siguiente
              </Button>
            </div>
          </div>
        </Section>
      ) : (
        /* CARDS VIEW (ALTERNATIVE) */
        <div className="space-y-3">
          {table.getRowModel().rows.map((row) => {
            const item = row.original;
            const { icon: Icon, bg, label } = getIcon(item);
            const badge = getTypeBadge(item.type);

            return (
              <div
                key={item.id}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } }}
                onClick={() => setSelectedNotification(item)}
                className="bg-card border border-border rounded-xl p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 hover:border-primary/40 transition-colors cursor-pointer"
              >
                <div className="flex items-start sm:items-center gap-4 flex-1 min-w-0">
                  <div
                    className={cn(
                      "size-10 rounded-xl border flex items-center justify-center shrink-0",
                      bg,
                    )}
                  >
                    <Icon className="size-5" />
                  </div>

                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant="outline"
                        className={cn("text-xs font-medium", badge.className)}
                      >
                        {badge.label}
                      </Badge>
                      <span className="text-xs font-medium text-primary">
                        • {label}
                      </span>
                    </div>

                    <h4 className="text-sm font-semibold text-foreground">
                      {item.title}
                    </h4>
                    <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                      {item.message}
                    </p>

                    {item.member && (
                      <div className="flex items-center gap-2 pt-1">
                        <Avatar className="size-5 border border-border">
                          <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
                            {item.member.fullName.substring(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <span className="text-xs font-medium text-foreground">
                          {item.member.fullName}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          • {item.member.email || item.member.phone}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex md:flex-col items-center md:items-end justify-between w-full md:w-auto gap-3 pt-3 md:pt-0 border-t md:border-t-0 border-border">
                  <div className="text-left md:text-right">
                    <p className="text-xs font-semibold text-foreground">
                      {formatDate(item.createdAt)}
                    </p>
                    <p className="text-xs text-muted-foreground font-mono">
                      {formatTime(item.createdAt)}
                    </p>
                  </div>
                  <Button
                    onClick={(e) => handleDelete(item.id, e)}
                    disabled={deletingId === item.id}
                    variant="ghost"
                    size="icon"
                    className="rounded-lg size-8 text-muted-foreground hover:text-danger hover:bg-danger-subtle transition-colors"
                    title="Eliminar registro"
                  >
                    <Trash2
                      className={cn(
                        "size-4",
                        deletingId === item.id && "animate-spin",
                      )}
                    />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ========================================== */}
      {/* DIALOG FOR NOTIFICATION DETAIL INSPECTION */}
      {/* ========================================== */}
      <Dialog
        open={!!selectedNotification}
        onOpenChange={(open) => !open && setSelectedNotification(null)}
      >
        <DialogContent className="bg-popover border-border text-foreground max-w-lg rounded-xl">
          {selectedNotification && (
            <>
              <DialogHeader className="space-y-2 border-b border-border pb-4">
                <div className="flex items-center gap-3">
                  <div
                    className={cn(
                      "size-10 rounded-xl border flex items-center justify-center",
                      getIcon(selectedNotification).bg,
                    )}
                  >
                    {React.createElement(getIcon(selectedNotification).icon, {
                      className: "size-5",
                    })}
                  </div>
                  <div>
                    <DialogTitle className="text-lg font-semibold tracking-tight text-foreground">
                      {selectedNotification.title}
                    </DialogTitle>
                    <DialogDescription className="text-xs text-muted-foreground flex items-center gap-2">
                      <span>{getIcon(selectedNotification).label}</span>
                      <span>•</span>
                      <span>{formatDate(selectedNotification.createdAt)}</span>
                      <span>{formatTime(selectedNotification.createdAt)}</span>
                    </DialogDescription>
                  </div>
                </div>
              </DialogHeader>

              <div className="space-y-4 py-2">
                {/* Recipient Details */}
                {selectedNotification.member && (
                  <div className="p-4 rounded-xl bg-surface border border-border space-y-2">
                    <div className="flex items-center gap-2 text-xs font-semibold text-primary">
                      <User className="size-3.5" /> Destinatario / Socio
                    </div>
                    <div className="flex items-center gap-3">
                      <Avatar className="size-8 border border-border">
                        <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
                          {selectedNotification.member.fullName
                            .substring(0, 2)
                            .toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="text-xs font-semibold text-foreground">
                          {selectedNotification.member.fullName}
                        </p>
                        <p className="text-xs text-muted-foreground font-mono">
                          {selectedNotification.member.email ||
                            selectedNotification.member.phone}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Full Message Body */}
                <div className="space-y-2">
                  <span className="text-xs font-medium text-muted-foreground">
                    Cuerpo Completo del Mensaje
                  </span>
                  <div className="p-4 rounded-xl bg-surface-2 border border-border text-xs leading-relaxed text-foreground whitespace-pre-wrap">
                    {selectedNotification.message}
                  </div>
                </div>
              </div>

              <DialogFooter className="border-t border-border pt-4 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDelete(selectedNotification.id)}
                  disabled={deletingId === selectedNotification.id}
                  className="w-full sm:w-auto text-danger hover:bg-danger-subtle hover:text-danger text-xs font-medium"
                >
                  Eliminar Registro
                </Button>
                <Button
                  size="sm"
                  onClick={() => setSelectedNotification(null)}
                  className="w-full sm:w-auto"
                >
                  Cerrar
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
