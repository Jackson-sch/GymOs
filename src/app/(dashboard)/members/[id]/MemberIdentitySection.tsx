"use client";

import React from "react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Mail, Phone, User as UserIcon, KeyRound, Copy } from "lucide-react";
import { DatePicker } from "@/components/ui/date-picker";
import { StatusBadge } from "@/components/app";
import { capitalizeProperName } from "@/lib/formats";
import { toast } from "sonner";

export interface MemberFormData {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  photo: string;
  photoPosition: number;
  status: string;
  dni: string;
  birthDate: string;
}

interface MemberIdentitySectionProps {
  isEditing: boolean;
  member: any;
  formData: MemberFormData;
  setFormData: React.Dispatch<React.SetStateAction<MemberFormData>>;
}

export function MemberIdentitySection({
  isEditing,
  member,
  formData,
  setFormData,
}: MemberIdentitySectionProps) {
  if (isEditing) {
    return (
      <div className="grid gap-4">
        <div className="grid md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-muted-foreground">Nombre Completo</Label>
            <Input
              value={formData.fullName}
              onChange={(e) => setFormData((prev) => ({ ...prev, fullName: e.target.value }))}
              onBlur={() =>
                setFormData((prev) => ({
                  ...prev,
                  fullName: capitalizeProperName(prev.fullName),
                }))
              }
              className="bg-background border-border h-10 rounded-lg"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-muted-foreground">DNI / Documento</Label>
            <Input
              value={formData.dni}
              onChange={(e) => setFormData((prev) => ({ ...prev, dni: e.target.value }))}
              className="bg-background border-border h-10 rounded-lg font-mono"
            />
          </div>
        </div>
        <div className="grid md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-muted-foreground">Email</Label>
            <Input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData((prev) => ({ ...prev, email: e.target.value }))}
              className="bg-background border-border h-10 rounded-lg"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-muted-foreground">Teléfono</Label>
            <Input
              value={formData.phone}
              onChange={(e) => setFormData((prev) => ({ ...prev, phone: e.target.value }))}
              className="bg-background border-border h-10 rounded-lg font-mono"
            />
          </div>
        </div>
        <div className="grid md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-muted-foreground">
              Fecha de Nacimiento
            </Label>
            <DatePicker
              value={formData.birthDate}
              onChange={(date) =>
                setFormData((prev) => ({
                  ...prev,
                  birthDate: date ? date.toISOString().split("T")[0] : "",
                }))
              }
              placeholder="Seleccionar fecha..."
              className="h-10 rounded-lg"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-muted-foreground">Estado</Label>
            <Select
              value={formData.status}
              onValueChange={(v) => setFormData((prev) => ({ ...prev, status: v }))}
            >
              <SelectTrigger className="bg-background border-border h-10 rounded-lg">
                <SelectValue placeholder="Seleccionar estado" />
              </SelectTrigger>
              <SelectContent className="bg-popover border-border">
                <SelectItem value="ACTIVE">Activo</SelectItem>
                <SelectItem value="INACTIVE">Inactivo</SelectItem>
                <SelectItem value="SUSPENDED">Suspendido</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>
    );
  }

  const copyField = (label: string, value?: string | null) => {
    if (!value) return;
    navigator.clipboard?.writeText(value);
    toast.success(`${label} copiado`);
  };

  return (
    <div className="space-y-4 text-center md:text-left">
      <div className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground leading-tight">
          {capitalizeProperName(member.fullName || "")}
        </h1>
        <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
          <StatusBadge status={member.status || "ACTIVE"} />
          {member.pin && (
            <Badge variant="info" className="gap-1 font-mono">
              <KeyRound className="size-3" />
              PIN Kiosco Asignado
            </Badge>
          )}
        </div>
      </div>

      <div className="flex flex-wrap justify-center md:justify-start gap-2">
        {member.email && (
          <button
            type="button"
            onClick={() => copyField("Correo", member.email)}
            title="Copiar correo"
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface hover:bg-surface-2 border border-border text-xs text-muted-foreground hover:text-foreground transition-colors group cursor-pointer"
          >
            <Mail className="size-3.5 text-primary shrink-0" />
            <span className="truncate max-w-56">{member.email}</span>
            <Copy className="size-3 opacity-0 group-hover:opacity-70 transition-opacity" />
          </button>
        )}
        {member.phone && (
          <button
            type="button"
            onClick={() => copyField("Teléfono", member.phone)}
            title="Copiar teléfono"
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface hover:bg-surface-2 border border-border text-xs font-mono tabular-nums text-muted-foreground hover:text-foreground transition-colors group cursor-pointer"
          >
            <Phone className="size-3.5 text-primary shrink-0" />
            <span>{member.phone}</span>
            <Copy className="size-3 opacity-0 group-hover:opacity-70 transition-opacity" />
          </button>
        )}
        {member.dni && (
          <button
            type="button"
            onClick={() => copyField("DNI", member.dni)}
            title="Copiar DNI"
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface hover:bg-surface-2 border border-border text-xs font-mono tabular-nums text-muted-foreground hover:text-foreground transition-colors group cursor-pointer"
          >
            <UserIcon className="size-3.5 text-primary shrink-0" />
            <span>DNI: {member.dni}</span>
            <Copy className="size-3 opacity-0 group-hover:opacity-70 transition-opacity" />
          </button>
        )}
      </div>
    </div>
  );
}
