"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { KeyRound, Activity } from "lucide-react";

interface MemberPinDialogProps {
  member: any;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  newPin: string;
  onPinChange: (pin: string) => void;
  onAssignPin: () => void;
  isAssigningPin: boolean;
}

export function MemberPinDialog({
  member,
  open,
  onOpenChange,
  newPin,
  onPinChange,
  onAssignPin,
  isAssigningPin,
}: MemberPinDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="h-9 px-3.5 gap-1.5">
          <KeyRound className="size-3.5 text-primary" />
          <span>{member.pin ? "Cambiar PIN Kiosco" : "Asignar PIN Kiosco"}</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="bg-popover border-border max-w-sm p-6 rounded-xl">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold flex items-center gap-2 text-foreground">
            <KeyRound className="size-4 text-primary" />
            PIN de Kiosco
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 pt-2">
          <p className="text-xs text-muted-foreground leading-relaxed">
            Asigna un código de 4 a 6 dígitos para que{" "}
            <strong className="text-foreground">{member.fullName}</strong> pueda hacer check-in
            rápidamente desde el Kiosco.
          </p>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-muted-foreground">
              Código PIN Numérico
            </Label>
            <Input
              type="password"
              maxLength={6}
              placeholder="Ej: 12345"
              value={newPin}
              onChange={(e) => onPinChange(e.target.value.replace(/\D/g, ""))}
              className="bg-background border-border h-11 rounded-lg text-center font-mono tracking-widest text-lg placeholder:tracking-normal placeholder:text-xs"
            />
          </div>
          <Button
            onClick={onAssignPin}
            disabled={isAssigningPin || newPin.length < 4}
            className="w-full h-10"
          >
            {isAssigningPin ? <Activity className="size-4 mr-2 animate-spin" /> : null}
            {isAssigningPin ? "Guardando..." : "Guardar PIN"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
