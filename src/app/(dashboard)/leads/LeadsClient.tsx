"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  LayoutGrid,
  List,
  Loader2,
  Phone,
  Plus,
  Search,
  Ticket,
  UserPlus,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { LeadStage } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  EmptyState,
  NumberTicker,
  PageHeader,
  Section,
  StatCard,
  StatusBadge,
} from "@/components/app";
import {
  convertLeadToMemberAction,
  createLeadAction,
  issueTrialPassAction,
  updateLeadStageAction,
} from "@/lib/actions/leads-actions";
import { formatDate } from "@/lib/formats";
import { cn } from "@/lib/utils";

const STAGE_OPTIONS: Array<{ value: string; label: string }> = [
  { value: "ALL", label: "Todos" },
  { value: "NEW", label: "Nuevo" },
  { value: "CONTACTED", label: "Contactado" },
  { value: "TRIAL_SCHEDULED", label: "Pase de prueba" },
  { value: "NEGOTIATION", label: "Negociación" },
  { value: "CONVERTED", label: "Convertido" },
  { value: "LOST", label: "Perdido" },
];

const SOURCE_LABELS: Record<string, string> = {
  WALK_IN: "Presencial",
  INSTAGRAM: "Instagram",
  WHATSAPP: "WhatsApp",
  REFERRAL: "Referido",
  WEB: "Web",
};

interface LeadsClientProps {
  initialLeads: any[];
  stats: {
    total: number;
    activePipeline: number;
    trialCount: number;
    convertedCount: number;
    conversionRate: number;
  };
}

const KANBAN_COLUMNS = [
  { id: "NEW", title: "Nuevo", stages: ["NEW"] },
  { id: "CONTACTED", title: "Contactado", stages: ["CONTACTED"] },
  {
    id: "TRIAL",
    title: "En Prueba / Cierre",
    stages: ["TRIAL_SCHEDULED", "NEGOTIATION"],
  },
  { id: "CONVERTED", title: "Convertido", stages: ["CONVERTED"] },
] as const;

export function LeadsClient({ initialLeads, stats }: LeadsClientProps) {
  const router = useRouter();
  const [viewMode, setViewMode] = useState<"list" | "kanban">("list");
  const [stageFilter, setStageFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [source, setSource] = useState("WALK_IN");
  const [notes, setNotes] = useState("");

  const filteredLeads = useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialLeads.filter((lead) => {
      if (stageFilter !== "ALL" && lead.stage !== stageFilter) return false;
      if (!q) return true;
      return (
        (lead.fullName || "").toLowerCase().includes(q) ||
        (lead.phone || "").toLowerCase().includes(q) ||
        (lead.email || "").toLowerCase().includes(q)
      );
    });
  }, [initialLeads, stageFilter, search]);

  const handleCreateLead = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await createLeadAction({
        fullName,
        phone,
        email,
        source,
        notes,
      });
      if (res.success) {
        toast.success("Prospecto registrado");
        setCreateOpen(false);
        setFullName("");
        setPhone("");
        setEmail("");
        setNotes("");
        router.refresh();
      } else {
        toast.error(res.error || "No se pudo registrar el prospecto");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleStageChange = async (leadId: string, stage: LeadStage) => {
    setBusyId(leadId);
    try {
      const res = await updateLeadStageAction({ leadId, stage });
      if (res.success) {
        toast.success("Etapa actualizada");
        router.refresh();
      } else {
        toast.error(res.error || "Error al actualizar etapa");
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleIssueTrial = async (leadId: string) => {
    setBusyId(leadId);
    try {
      const res = await issueTrialPassAction({ leadId, days: 3 });
      if (res.success) {
        toast.success("Pase de prueba de 3 días emitido");
        router.refresh();
      } else {
        toast.error(res.error || "No se pudo emitir el pase");
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleConvert = async (leadId: string) => {
    setBusyId(leadId);
    try {
      const res = await convertLeadToMemberAction(leadId);
      if (res.success) {
        toast.success("Prospecto convertido en socio activo");
        router.refresh();
      } else {
        toast.error(res.error || "No se pudo convertir el prospecto");
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6 w-full">
      <PageHeader
        eyebrow="Embudo Comercial"
        title="CRM & Prospectos"
        description="Embudo de captación, pases de prueba y conversión de prospectos a socios"
        badge={
          <Badge variant="neutral" className="font-mono tabular-nums">
            {stats.total} leads
          </Badge>
        }
        actions={
          <Button onClick={() => setCreateOpen(true)} size="sm" className="gap-1.5">
            <Plus className="size-4" />
            Nuevo prospecto
          </Button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 stagger">
        <StatCard
          label="En seguimiento"
          value={<NumberTicker value={stats.activePipeline} />}
          icon={Users}
          hint="Pipeline abierto"
        />
        <StatCard
          label="Pases de prueba"
          value={<NumberTicker value={stats.trialCount} />}
          icon={Ticket}
          deltaTone="info"
          hint="Invitados activos"
        />
        <StatCard
          label="Convertidos"
          value={<NumberTicker value={stats.convertedCount} />}
          icon={CheckCircle2}
          deltaTone="success"
          hint="Altas cerradas"
        />
        <StatCard
          label="Tasa de conversión"
          value={
            <NumberTicker
              value={stats.conversionRate}
              format={(n) => `${n}%`}
            />
          }
          icon={UserPlus}
          deltaTone={stats.conversionRate >= 25 ? "success" : "neutral"}
          hint="Sobre total histórico"
        />
      </div>

      <Section
        title="Embudo comercial"
        description="Filtra por etapa, emite pases de prueba o convierte directamente a socio"
        icon={Users}
        action={
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-surface-2 border border-border">
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={cn(
                "px-2.5 py-1 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer",
                viewMode === "list"
                  ? "bg-card text-foreground shadow-1 ring-highlight"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <List className="size-3.5" />
              Lista
            </button>
            <button
              type="button"
              onClick={() => setViewMode("kanban")}
              className={cn(
                "px-2.5 py-1 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer",
                viewMode === "kanban"
                  ? "bg-card text-foreground shadow-1 ring-highlight"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <LayoutGrid className="size-3.5" />
              Kanban
            </button>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1 bg-surface-2 p-1 rounded-lg border border-border">
              {STAGE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setStageFilter(opt.value)}
                  className={cn(
                    "px-2.5 py-1 rounded-md text-xs font-medium transition-colors",
                    stageFilter === opt.value
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="relative w-full lg:w-72">
              <Search className="size-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por nombre o teléfono..."
                className="pl-9 h-9"
              />
            </div>
          </div>

          {filteredLeads.length === 0 ? (
            <EmptyState
              icon={Users}
              title="Sin prospectos en esta vista"
              description="Registra un nuevo prospecto o ajusta los filtros del embudo."
            />
          ) : viewMode === "kanban" ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
              {KANBAN_COLUMNS.map((col) => {
                const colLeads = filteredLeads.filter((l) =>
                  (col.stages as readonly string[]).includes(l.stage)
                );
                return (
                  <div
                    key={col.id}
                    className="rounded-xl border border-border bg-surface-2/50 p-3 space-y-3"
                  >
                    <div className="flex items-center justify-between px-1">
                      <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        {col.title}
                      </span>
                      <Badge variant="neutral" className="font-mono tabular-nums">
                        {colLeads.length}
                      </Badge>
                    </div>

                    <div className="space-y-2.5">
                      {colLeads.length === 0 ? (
                        <p className="text-xs text-muted-foreground text-center py-6">
                          Sin prospectos
                        </p>
                      ) : (
                        colLeads.map((lead) => {
                          const isBusy = busyId === lead.id;
                          const isConverted =
                            lead.stage === "CONVERTED" ||
                            Boolean(lead.convertedMemberId);
                          return (
                            <div
                              key={lead.id}
                              className="rounded-xl border border-border bg-card p-3.5 ring-highlight space-y-2.5 hover:border-border-strong transition-colors"
                            >
                              <div className="space-y-1">
                                <div className="flex items-start justify-between gap-2">
                                  <p className="text-sm font-semibold text-foreground leading-tight">
                                    {lead.fullName}
                                  </p>
                                  <Badge variant="neutral" className="text-xs shrink-0">
                                    {SOURCE_LABELS[lead.source] || lead.source}
                                  </Badge>
                                </div>
                                <p className="text-xs font-mono text-muted-foreground flex items-center gap-1">
                                  <Phone className="size-3" />
                                  {lead.phone}
                                </p>
                              </div>

                              <Select
                                value={lead.stage}
                                disabled={isBusy || isConverted}
                                onValueChange={(val) =>
                                  handleStageChange(lead.id, val as LeadStage)
                                }
                              >
                                <SelectTrigger className="h-8 w-full text-xs">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  {STAGE_OPTIONS.filter((s) => s.value !== "ALL").map((s) => (
                                    <SelectItem key={s.value} value={s.value}>
                                      {s.label}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>

                              {!isConverted && (
                                <div className="flex items-center gap-1.5 pt-1">
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    disabled={isBusy}
                                    onClick={() => handleIssueTrial(lead.id)}
                                    className="flex-1 h-7 text-xs gap-1 px-2"
                                  >
                                    <Ticket className="size-3 text-info" />
                                    Prueba 3d
                                  </Button>
                                  <Button
                                    type="button"
                                    size="sm"
                                    disabled={isBusy}
                                    onClick={() => handleConvert(lead.id)}
                                    className="flex-1 h-7 text-xs gap-1 px-2"
                                  >
                                    {isBusy ? (
                                      <Loader2 className="size-3 animate-spin" />
                                    ) : (
                                      <UserPlus className="size-3" />
                                    )}
                                    Convertir
                                  </Button>
                                </div>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredLeads.map((lead) => {
                const isBusy = busyId === lead.id;
                const isConverted = lead.stage === "CONVERTED" || Boolean(lead.convertedMemberId);
                return (
                  <div
                    key={lead.id}
                    className="surface-elevated rounded-xl hover:border-border-strong transition-colors p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <span className="text-sm font-semibold text-foreground">
                          {lead.fullName}
                        </span>
                        <StatusBadge status={lead.stage} />
                        <Badge variant="neutral" className="text-xs">
                          {SOURCE_LABELS[lead.source] || lead.source}
                        </Badge>
                        {lead.trialPassExpiresAt && (
                          <Badge variant="info" className="font-mono text-xs">
                            Prueba hasta {formatDate(lead.trialPassExpiresAt)}
                          </Badge>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground font-mono">
                        <span className="inline-flex items-center gap-1">
                          <Phone className="size-3" />
                          {lead.phone}
                        </span>
                        {lead.email && <span>{lead.email}</span>}
                        <span>Captado: {formatDate(lead.createdAt)}</span>
                      </div>

                      {lead.notes && (
                        <p className="text-xs text-muted-foreground">{lead.notes}</p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <Select
                        value={lead.stage}
                        disabled={isBusy || isConverted}
                        onValueChange={(val) => handleStageChange(lead.id, val as LeadStage)}
                      >
                        <SelectTrigger className="h-8 w-40 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {STAGE_OPTIONS.filter((s) => s.value !== "ALL").map((s) => (
                            <SelectItem key={s.value} value={s.value}>
                              {s.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>

                      {!isConverted && (
                        <>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={isBusy}
                            onClick={() => handleIssueTrial(lead.id)}
                            className="h-8 text-xs gap-1.5"
                          >
                            <Ticket className="size-3.5 text-info" />
                            Pase prueba (3d)
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            disabled={isBusy}
                            onClick={() => handleConvert(lead.id)}
                            className="h-8 text-xs gap-1.5"
                          >
                            {isBusy ? (
                              <Loader2 className="size-3.5 animate-spin" />
                            ) : (
                              <UserPlus className="size-3.5" />
                            )}
                            Convertir a socio
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </Section>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="bg-card border border-border rounded-2xl max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold text-foreground">
              Nuevo prospecto
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Registra un interesado para dar seguimiento y programar su pase de prueba.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateLead} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="lead-name" className="text-xs font-medium text-muted-foreground">
                Nombre completo
              </Label>
              <Input
                id="lead-name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Ej. Carlos Mendoza"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="lead-phone" className="text-xs font-medium text-muted-foreground">
                  Teléfono / WhatsApp
                </Label>
                <Input
                  id="lead-phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="987654321"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-muted-foreground">Origen</Label>
                <Select value={source} onValueChange={setSource}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="WALK_IN">Presencial</SelectItem>
                    <SelectItem value="INSTAGRAM">Instagram</SelectItem>
                    <SelectItem value="WHATSAPP">WhatsApp</SelectItem>
                    <SelectItem value="REFERRAL">Referido</SelectItem>
                    <SelectItem value="WEB">Web</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="lead-email" className="text-xs font-medium text-muted-foreground">
                Correo electrónico (opcional)
              </Label>
              <Input
                id="lead-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="prospecto@correo.com"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="lead-notes" className="text-xs font-medium text-muted-foreground">
                Notas de interés
              </Label>
              <Textarea
                id="lead-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Objetivo: hipertrofia / horario tarde..."
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateOpen(false)}
                disabled={saving}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={saving} className="gap-2">
                {saving && <Loader2 className="size-4 animate-spin" />}
                Guardar prospecto
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
