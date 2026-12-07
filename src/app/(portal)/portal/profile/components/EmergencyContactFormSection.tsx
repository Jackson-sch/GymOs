"use client";

import React from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { HeartHandshake } from "lucide-react";

interface EmergencyContactFormSectionProps {
  isEditing: boolean;
  member: any;
  emergencyContact: string;
  setEmergencyContact: (val: string) => void;
  emergencyPhone: string;
  setEmergencyPhone: (val: string) => void;
}

export function EmergencyContactFormSection({
  isEditing,
  member,
  emergencyContact,
  setEmergencyContact,
  emergencyPhone,
  setEmergencyPhone,
}: EmergencyContactFormSectionProps) {
  return (
    <div className="space-y-5 pt-2">
      <div className="flex items-center gap-2.5 border-b border-border pb-3">
        <div className="p-2 bg-primary/10 rounded-lg text-primary">
          <HeartHandshake className="w-4 h-4" />
        </div>
        <h3 className="text-base font-semibold tracking-tight">Contacto de Emergencia</h3>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Emergency Contact Name */}
        <div className="space-y-1.5">
          <Label htmlFor="emergencyContact" className="text-xs font-medium text-muted-foreground">
            Nombre del Contacto
          </Label>
          {isEditing ? (
            <Input
              id="emergencyContact"
              value={emergencyContact}
              onChange={(e) => setEmergencyContact(e.target.value)}
              placeholder="Nombre del familiar o contacto"
              className="h-10 bg-background border-border rounded-lg"
            />
          ) : (
            <p className="text-sm font-medium h-10 flex items-center bg-surface border border-border rounded-lg px-3 text-foreground">
              {member?.emergencyContact || "No especificado"}
            </p>
          )}
        </div>

        {/* Emergency Contact Phone */}
        <div className="space-y-1.5">
          <Label htmlFor="emergencyPhone" className="text-xs font-medium text-muted-foreground">
            Teléfono de Emergencia
          </Label>
          {isEditing ? (
            <Input
              id="emergencyPhone"
              value={emergencyPhone}
              onChange={(e) => setEmergencyPhone(e.target.value)}
              placeholder="Teléfono del contacto"
              className="h-10 bg-background border-border rounded-lg"
            />
          ) : (
            <p className="text-sm font-medium h-10 flex items-center bg-surface border border-border rounded-lg px-3 text-foreground">
              {member?.emergencyPhone || "No especificado"}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
