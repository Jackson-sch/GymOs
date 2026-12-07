"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Mail, Megaphone, Send, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  EmptyState,
  PageHeader,
  Section,
  StatCard,
  StatusBadge,
} from "@/components/app";
import { createAndSendCampaignAction } from "@/lib/actions/campaigns-actions";
import { formatDate } from "@/lib/formats";

const SEGMENT_LABELS: Record<string, string> = {
  EXPIRING_7D: "Por vencer (próximos 7 días)",
  EXPIRED: "Membresías vencidas (últimos 30 días)",
  INACTIVE_30D: "Socios inactivos (sin visita en 30d)",
  BIRTHDAYS_MONTH: "Cumpleaños del mes",
  ALL_ACTIVE: "Todos los socios activos",
};

interface CampaignsClientProps {
  initialCampaigns: any[];
  segmentCounts: Record<string, number>;
  totalDelivered: number;
}

export function CampaignsClient({
  initialCampaigns,
  segmentCounts,
  totalDelivered,
}: CampaignsClientProps) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [channel, setChannel] = useState<"EMAIL" | "SMS">("EMAIL");
  const [segment, setSegment] = useState("EXPIRING_7D");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);

  const selectedAudience = segmentCounts[segment] ?? 0;

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await createAndSendCampaignAction({
        name,
        channel,
        segment,
        subject: channel === "EMAIL" ? subject : undefined,
        body,
      });

      if (res.success) {
        toast.success(
          `Campaña procesada: ${res.summary?.sentCount ?? 0} enviados, ${res.summary?.failedCount ?? 0} fallidos`
        );
        setName("");
        setSubject("");
        setBody("");
        router.refresh();
      } else {
        toast.error(res.error || "No se pudo enviar la campaña");
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6 w-full">
      <PageHeader
        eyebrow="Retención y Marketing"
        title="Campañas Masivas"
        description="Segmentación automática de socios y envío multicanal (Email / SMS) con registro en NotificationLog"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Campañas enviadas"
          value={initialCampaigns.length}
          icon={Megaphone}
        />
        <StatCard
          label="Mensajes entregados"
          value={totalDelivered}
          icon={Mail}
          deltaTone="success"
        />
        <StatCard
          label="Por vencer (7d)"
          value={segmentCounts["EXPIRING_7D"] ?? 0}
          icon={Users}
          deltaTone="warning"
        />
        <StatCard
          label="Inactivos (+30d)"
          value={segmentCounts["INACTIVE_30D"] ?? 0}
          icon={Users}
          deltaTone="info"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <Section
          title="Nueva campaña"
          description="Usa {{nombre}} dentro del mensaje para personalizar cada envío"
          className="lg:col-span-5"
        >
          <form onSubmit={handleSend} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="camp-name" className="text-xs font-medium text-muted-foreground">
                Nombre interno
              </Label>
              <Input
                id="camp-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Reactivación Diciembre"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-muted-foreground">Canal</Label>
                <Select
                  value={channel}
                  onValueChange={(v) => setChannel(v as "EMAIL" | "SMS")}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="EMAIL">Email (Resend)</SelectItem>
                    <SelectItem value="SMS">SMS (Twilio)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-muted-foreground">
                  Segmento
                </Label>
                <Select value={segment} onValueChange={setSegment}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(SEGMENT_LABELS).map(([key, label]) => (
                      <SelectItem key={key} value={key}>
                        {label} ({segmentCounts[key] ?? 0})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="rounded-lg border border-border bg-surface p-3 flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Audiencia estimada</span>
              <Badge variant="info" className="font-mono tabular-nums">
                {selectedAudience} socios
              </Badge>
            </div>

            {channel === "EMAIL" && (
              <div className="space-y-1.5">
                <Label htmlFor="camp-subject" className="text-xs font-medium text-muted-foreground">
                  Asunto del correo
                </Label>
                <Input
                  id="camp-subject"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="¡Te extrañamos en el gimnasio!"
                  required
                />
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="camp-body" className="text-xs font-medium text-muted-foreground">
                Mensaje
              </Label>
              <Textarea
                id="camp-body"
                rows={4}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Hola {{nombre}}, renueva tu plan esta semana y recibe 15% de descuento..."
                required
              />
            </div>

            <Button type="submit" disabled={sending} className="w-full gap-2">
              {sending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Send className="size-4" />
              )}
              Enviar campaña ahora
            </Button>
          </form>
        </Section>

        <Section
          title="Historial de campañas"
          description="Resultados de entrega y trazabilidad de campañas enviadas"
          className="lg:col-span-7"
        >
          {initialCampaigns.length === 0 ? (
            <EmptyState
              icon={Megaphone}
              title="Sin campañas registradas"
              description="Envía tu primera campaña segmentada desde el formulario lateral."
            />
          ) : (
            <div className="space-y-2.5">
              {initialCampaigns.map((camp) => (
                <div
                  key={camp.id}
                  className="rounded-xl border border-border bg-surface p-3.5 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-foreground">
                        {camp.name}
                      </span>
                      <StatusBadge status={camp.status} />
                      <Badge variant="neutral">{camp.channel}</Badge>
                    </div>
                    <span className="text-xs font-mono text-muted-foreground tabular-nums">
                      {formatDate(camp.sentAt || camp.createdAt, "d MMM, HH:mm")}
                    </span>
                  </div>

                  <p className="text-xs text-muted-foreground">
                    Segmento: {SEGMENT_LABELS[camp.segment] || camp.segment}
                  </p>

                  <div className="flex flex-wrap items-center gap-2 text-xs font-mono tabular-nums">
                    <Badge variant="neutral">{camp.recipientCount} destinatarios</Badge>
                    <Badge variant="success">{camp.sentCount} enviados</Badge>
                    {camp.failedCount > 0 && (
                      <Badge variant="destructive">{camp.failedCount} fallidos</Badge>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Section>
      </div>
    </div>
  );
}
