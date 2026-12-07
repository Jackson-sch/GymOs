"use client";

import React, { useMemo, useState, useReducer, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  ChevronsUpDown,
  QrCode,
  UserCheck,
  Download,
  RotateCcw,
  Ticket,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  registerAttendanceAction,
  registerCheckoutAction,
  registerDayPassAction,
} from "@/lib/actions/attendance-actions";
import { toast } from "sonner";
import { QRScanner } from "@/components/shared/QRScanner";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { LiveStatusMonitor } from "./components/LiveStatusMonitor";
import AttendanceFeed from "./components/AttendanceFeed";
import { DateRangePicker } from "@/components/shared/DateRangePicker";
import { PaginationBar } from "@/components/shared/PaginationBar";
import { useQueryState, parseAsInteger } from "nuqs";
import { LivePulse, PageHeader, FilterBar, Section } from "@/components/app";

const emptySubscribe = () => () => {};

const initialState = {
  isCheckInOpen: false,
  isQRScannerOpen: false,
  loading: false,
  selectedMember: "",
  open: false,
};

function attendanceReducer(state: typeof initialState, action: { type: string; payload?: any }) {
  switch (action.type) {
    case "SET_CHECKIN_OPEN":
      return { ...state, isCheckInOpen: action.payload };
    case "SET_QR_OPEN":
      return { ...state, isQRScannerOpen: action.payload };
    case "SET_LOADING":
      return { ...state, loading: action.payload };
    case "SET_SELECTED_MEMBER":
      return { ...state, selectedMember: action.payload };
    case "SET_OPEN":
      return { ...state, open: action.payload };
    case "RESET_FORMS":
      return {
        ...state,
        isCheckInOpen: false,
        isQRScannerOpen: false,
        selectedMember: "",
      };
    default:
      return state;
  }
}

export function AttendanceClient({
  history,
  members,
  occupancy,
  stats,
}: {
  history: any[];
  members: any[];
  occupancy: number;
  stats: any;
}) {
  const router = useRouter();
  const [state, dispatch] = useReducer(attendanceReducer, initialState);
  const { isCheckInOpen, isQRScannerOpen, loading, selectedMember, open } = state;
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const [search, setSearch] = useState("");
  const [methodFilter, setMethodFilter] = useState<string>("ALL");
  const [onlyToday, setOnlyToday] = useState(false);
  const [dateFrom, setDateFrom] = useState<string | null>(null);
  const [dateTo, setDateTo] = useState<string | null>(null);
  const [checkingOutId, setCheckingOutId] = useState<string | null>(null);

  const [isDayPassOpen, setIsDayPassOpen] = useState(false);
  const [dayPassName, setDayPassName] = useState("");
  const [dayPassDni, setDayPassDni] = useState("");
  const [dayPassPhone, setDayPassPhone] = useState("");
  const [dayPassAmount, setDayPassAmount] = useState("15");
  const [dayPassMethod, setDayPassMethod] = useState("CASH");
  const [dayPassLoading, setDayPassLoading] = useState(false);

  const handleCheckIn = async (
    memberId: string,
    method: "QR" | "MANUAL" = "MANUAL",
  ) => {
    dispatch({ type: "SET_LOADING", payload: true });
    const result = await registerAttendanceAction(memberId, method);
    if (result.success) {
      toast.success("Check-in exitoso");
      dispatch({ type: "RESET_FORMS" });
      router.refresh();
    } else {
      toast.error(result.error);
    }
    dispatch({ type: "SET_LOADING", payload: false });
  };

  const handleCheckout = async (attendanceId: string) => {
    setCheckingOutId(attendanceId);
    const res = await registerCheckoutAction(attendanceId);
    if (res.success) {
      toast.success("Salida registrada");
      router.refresh();
    } else {
      toast.error(res.error || "No se pudo registrar la salida");
    }
    setCheckingOutId(null);
  };

  const handleDayPassSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (dayPassLoading) return;
    setDayPassLoading(true);
    try {
      const res = await registerDayPassAction({
        fullName: dayPassName,
        dni: dayPassDni || undefined,
        phone: dayPassPhone || undefined,
        amount: Number(dayPassAmount),
        method: dayPassMethod,
      });
      if (res.success) {
        toast.success(`Pase diario registrado (${res.data?.invoiceNumber || "OK"})`, {
          description: `${res.data?.memberName} ya ingresó a sala`,
        });
        setIsDayPassOpen(false);
        setDayPassName("");
        setDayPassDni("");
        setDayPassPhone("");
        router.refresh();
      } else {
        toast.error(res.error || "No se pudo registrar el pase diario");
      }
    } finally {
      setDayPassLoading(false);
    }
  };

  // Pagination state
  const [page, setPage] = useQueryState("page", parseAsInteger.withDefault(1));
  const [pageSize, setPageSize] = useQueryState("pageSize", parseAsInteger.withDefault(12));

  // Filtered dataset
  const filteredHistory = useMemo(() => {
    return history
      .filter((entry: any) => {
        const query = search.trim().toLowerCase();
        const memberName = entry.member?.fullName?.toLowerCase() || "";
        const planName = entry.member?.memberships?.[0]?.plan?.name?.toLowerCase() || "";
        const methodStr = (entry.method || "").toLowerCase();

        const matchesSearch =
          !query || memberName.includes(query) || planName.includes(query) || methodStr.includes(query);

        const matchesMethod =
          methodFilter === "ALL" || (entry.method || "").toUpperCase() === methodFilter.toUpperCase();

        let matchesDate = true;
        if (entry.checkIn) {
          const checkInDate = new Date(entry.checkIn);
          if (onlyToday && !dateFrom && !dateTo) {
            const todayStart = new Date();
            todayStart.setHours(0, 0, 0, 0);
            if (checkInDate < todayStart) matchesDate = false;
          }
          if (dateFrom) {
            const fromD = new Date(`${dateFrom}T00:00:00`);
            if (checkInDate < fromD) matchesDate = false;
          }
          if (dateTo) {
            const toD = new Date(`${dateTo}T23:59:59`);
            if (checkInDate > toD) matchesDate = false;
          }
        }

        return matchesSearch && matchesMethod && matchesDate;
      })
      .toSorted((a: any, b: any) => new Date(b.checkIn).getTime() - new Date(a.checkIn).getTime());
  }, [history, search, methodFilter, onlyToday, dateFrom, dateTo]);

  const hasActiveFilters = Boolean(search.trim() || methodFilter !== "ALL" || onlyToday || dateFrom || dateTo);

  const resetFilters = () => {
    setSearch("");
    setMethodFilter("ALL");
    setOnlyToday(false);
    setDateFrom(null);
    setDateTo(null);
    setPage(1);
  };

  const exportCsv = () => {
    const headers = ["Socio", "Plan", "Metodo", "FechaHora"];
    const rows = filteredHistory.map((entry: any) => [
      entry.member?.fullName || "Socio",
      entry.member?.memberships?.[0]?.plan?.name || "Membresía",
      entry.method || "MANUAL",
      entry.checkIn ? new Date(entry.checkIn).toLocaleString("es-PE") : "",
    ]);
    const csv = [headers, ...rows]
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `gymos-asistencias-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Paginated dataset
  const totalPages = Math.ceil(filteredHistory.length / (pageSize || 12));
  const paginatedHistory = useMemo(() => {
    const p = page || 1;
    const s = pageSize || 12;
    return filteredHistory.slice((p - 1) * s, p * s);
  }, [filteredHistory, page, pageSize]);

  return (
    <div className="space-y-6 w-full">
      <PageHeader
        eyebrow="Control de Acceso"
        title="Asistencia"
        description="Supervisa el flujo de ingresos y el aforo en sala en tiempo real."
        badge={
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center rounded-full border border-border bg-surface-2 px-3 py-1 ring-highlight">
              <LivePulse tone="primary" label="Monitor en vivo" />
            </span>
            <Badge variant="neutral" className="font-mono tabular-nums">
              {filteredHistory.length} marcaciones
            </Badge>
          </div>
        }
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={exportCsv}
              disabled={filteredHistory.length === 0}
              title="Exportar CSV"
              aria-label="Exportar CSV"
              className="gap-1.5"
            >
              <Download className="size-4 text-muted-foreground" />
              <span>Exportar CSV</span>
            </Button>

            <Dialog open={isDayPassOpen} onOpenChange={setIsDayPassOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm" className="gap-1.5">
                  <Ticket className="size-4 text-primary" />
                  <span>Pase del día</span>
                </Button>
              </DialogTrigger>
              <DialogContent className="bg-popover border-border w-[95vw] max-w-md rounded-2xl">
                <DialogHeader>
                  <DialogTitle className="text-lg font-semibold text-foreground">
                    Pase diario (Full Day)
                  </DialogTitle>
                  <DialogDescription className="text-xs text-muted-foreground">
                    Registra visitante, cobra el pase y marca su ingreso a sala en 1 paso.
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleDayPassSubmit} className="space-y-4 pt-2">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-muted-foreground">
                      Nombre completo *
                    </Label>
                    <Input
                      value={dayPassName}
                      onChange={(e) => setDayPassName(e.target.value)}
                      placeholder="Ej. Luis Paredes"
                      required
                      className="h-10"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-medium text-muted-foreground">
                        DNI (opcional)
                      </Label>
                      <Input
                        value={dayPassDni}
                        onChange={(e) => setDayPassDni(e.target.value)}
                        placeholder="87654321"
                        className="h-10 font-mono"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-medium text-muted-foreground">
                        Teléfono (opcional)
                      </Label>
                      <Input
                        value={dayPassPhone}
                        onChange={(e) => setDayPassPhone(e.target.value)}
                        placeholder="999888777"
                        className="h-10"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-medium text-muted-foreground">
                        Monto S/ *
                      </Label>
                      <Input
                        type="number"
                        min="1"
                        step="0.01"
                        value={dayPassAmount}
                        onChange={(e) => setDayPassAmount(e.target.value)}
                        required
                        className="h-10 font-mono"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-medium text-muted-foreground">
                        Método de pago
                      </Label>
                      <Select value={dayPassMethod} onValueChange={setDayPassMethod}>
                        <SelectTrigger className="h-10 w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-popover border-border">
                          <SelectItem value="CASH">Efectivo</SelectItem>
                          <SelectItem value="YAPE">Yape</SelectItem>
                          <SelectItem value="PLIN">Plin</SelectItem>
                          <SelectItem value="CARD">Tarjeta</SelectItem>
                          <SelectItem value="TRANSFER">Transferencia</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <Button type="submit" disabled={dayPassLoading} className="w-full h-10 gap-2">
                    {dayPassLoading && <Loader2 className="size-4 animate-spin" />}
                    Cobrar e Ingresar
                  </Button>
                </form>
              </DialogContent>
            </Dialog>

            <Dialog
              open={isCheckInOpen}
              onOpenChange={(val) => dispatch({ type: "SET_CHECKIN_OPEN", payload: val })}
            >
              <DialogTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  title="Check-in Manual"
                  aria-label="Check-in Manual"
                  className="gap-1.5"
                >
                  <UserCheck className="size-4 text-primary" />
                  <span>Check-in Manual</span>
                </Button>
              </DialogTrigger>
              <DialogContent className="bg-popover border-border w-[95vw] max-w-md max-h-[90vh] overflow-y-auto rounded-xl">
                <DialogHeader>
                  <DialogTitle className="text-lg font-semibold text-foreground">
                    Marcación Manual
                  </DialogTitle>
                  <DialogDescription className="text-xs text-muted-foreground">
                    Selecciona el socio para confirmar su ingreso a sala.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-5 pt-2">
                  <div className="space-y-2">
                    <Label className="text-xs font-medium text-foreground">
                      Socio a Registrar
                    </Label>
                    <Popover
                      open={open}
                      onOpenChange={(val) => dispatch({ type: "SET_OPEN", payload: val })}
                    >
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          role="combobox"
                          aria-expanded={open}
                          className="w-full justify-between h-10 bg-background border-border rounded-lg text-sm font-normal"
                        >
                          {selectedMember
                            ? members.find((m) => m.id === selectedMember)?.fullName
                            : "Buscar socio por nombre..."}
                          <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-[var(--radix-popover-trigger-width)] max-w-[92vw] p-0 bg-popover border-border rounded-xl">
                        <Command>
                          <CommandInput placeholder="Buscar socio..." className="h-10 text-sm" />
                          <CommandList>
                            <CommandEmpty className="text-xs py-4 text-center text-muted-foreground">
                              No se encontraron socios.
                            </CommandEmpty>
                            <CommandGroup>
                              {members.map((member) => (
                                <CommandItem
                                  key={member.id}
                                  value={member.fullName}
                                  onSelect={() => {
                                    dispatch({ type: "SET_SELECTED_MEMBER", payload: member.id });
                                    dispatch({ type: "SET_OPEN", payload: false });
                                  }}
                                  className="text-sm"
                                >
                                  <Check
                                    className={cn(
                                      "mr-2 size-4 text-primary",
                                      selectedMember === member.id ? "opacity-100" : "opacity-0",
                                    )}
                                  />
                                  {member.fullName}
                                </CommandItem>
                              ))}
                            </CommandGroup>
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                  </div>

                  <Button
                    onClick={() => selectedMember && handleCheckIn(selectedMember, "MANUAL")}
                    disabled={!selectedMember || loading}
                    className="w-full h-10"
                  >
                    {loading ? "Procesando..." : "Confirmar Check-in"}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>

            <Dialog
              open={isQRScannerOpen}
              onOpenChange={(val) => dispatch({ type: "SET_QR_OPEN", payload: val })}
            >
              <DialogTrigger asChild>
                <Button size="sm" title="Escanear QR" aria-label="Escanear QR" className="gap-1.5">
                  <QrCode className="size-4" />
                  <span>Escanear QR</span>
                </Button>
              </DialogTrigger>
              <DialogContent className="bg-popover border-border w-[95vw] max-w-lg max-h-[90vh] overflow-y-auto rounded-xl">
                <DialogHeader>
                  <DialogTitle className="text-lg font-semibold text-foreground">
                    Escáner de Acceso QR
                  </DialogTitle>
                  <DialogDescription className="text-xs text-muted-foreground">
                    Apunta la cámara al código QR del socio para validar su entrada.
                  </DialogDescription>
                </DialogHeader>
                <div className="pt-2">
                  {isQRScannerOpen && <QRScanner onScan={(id) => handleCheckIn(id, "QR")} />}
                </div>
              </DialogContent>
            </Dialog>
          </>
        }
      />

      {/* Filter Bar */}
      <FilterBar
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        searchPlaceholder="Buscar por socio, plan o método..."
        filters={
          <>
            <DateRangePicker
              from={dateFrom}
              to={dateTo}
              onSelectRange={({ from, to }) => {
                setDateFrom(from);
                setDateTo(to);
                setPage(1);
              }}
              placeholder="Filtrar por fechas"
              showPresets={false}
              align="start"
            />

            <div className="flex flex-wrap items-center gap-1 bg-surface-2 p-1 rounded-lg border border-border">
              <button
                type="button"
                onClick={() => {
                  setOnlyToday((prev) => !prev);
                  setDateFrom(null);
                  setDateTo(null);
                  setPage(1);
                }}
                className={cn(
                  "px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap",
                  onlyToday && !dateFrom && !dateTo
                    ? "bg-success text-success-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground hover:bg-card",
                )}
              >
                Solo Hoy
              </button>
              {[
                { id: "ALL", label: "Todos" },
                { id: "QR", label: "Acceso QR" },
                { id: "MANUAL", label: "Manual" },
              ].map((m) => (
                <button
                  type="button"
                  key={m.id}
                  onClick={() => {
                    setMethodFilter(m.id);
                    setPage(1);
                  }}
                  className={cn(
                    "px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap",
                    methodFilter === m.id
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground hover:bg-card",
                  )}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </>
        }
        actions={
          hasActiveFilters ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={resetFilters}
              className="h-9 gap-1.5 text-muted-foreground hover:text-foreground"
            >
              <RotateCcw className="size-3.5" />
              Limpiar
            </Button>
          ) : undefined
        }
      />

      {/* Main Grid: Live Feed + Status Monitor */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8">
          <Section
            title="Registro de Marcaciones en Vivo"
            description="Historial en tiempo real de entradas al gimnasio"
            action={
              <Badge variant="success" className="font-mono tabular-nums">
                {filteredHistory.length} Marcaciones
              </Badge>
            }
          >
            <div className="space-y-5">
              <AttendanceFeed
                history={paginatedHistory}
                mounted={mounted}
                onCheckout={handleCheckout}
                checkingOutId={checkingOutId}
              />

              <PaginationBar
                currentPage={page || 1}
                totalPages={totalPages}
                pageSize={pageSize || 12}
                totalItems={filteredHistory.length}
                onPageChange={(p: number) => setPage(p)}
                onPageSizeChange={(s: number) => setPageSize(s)}
                pageSizeOptions={[8, 12, 24, 48]}
                itemLabel="marcaciones"
              />
            </div>
          </Section>
        </div>

        <LiveStatusMonitor occupancy={occupancy} stats={stats} />
      </div>
    </div>
  );
}
