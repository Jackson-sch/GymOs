"use client";

import React from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Camera, Trash2, Loader2, ShieldCheck, Crown } from "lucide-react";
import { cn } from "@/lib/utils";

interface PortalProfileAvatarCardProps {
  member: any;
  user: any;
  photo: string;
  fullName: string;
  uploading: boolean;
  onTriggerUpload: () => void;
  onDeletePhotoClick: () => void;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  onPhotoUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export function PortalProfileAvatarCard({
  member,
  user,
  photo,
  fullName,
  uploading,
  onTriggerUpload,
  onDeletePhotoClick,
  fileInputRef,
  onPhotoUpload,
}: PortalProfileAvatarCardProps) {
  const currentMembership = member?.memberships?.[0];
  const planName = currentMembership?.plan?.name || "";
  const isVip = /vip|premium/i.test(planName);
  const isStandard = /est[aá]ndar/i.test(planName);
  const isBasic = /b[aá]sico/i.test(planName);

  return (
    <div className="lg:col-span-1 bg-card p-6 rounded-xl border border-border flex flex-col items-center text-center space-y-5">
      <div className="relative">
        <Avatar className={cn(
          "w-32 h-32 border-2 p-1 relative z-10",
          isVip
            ? "border-warning ring-2 ring-warning/25"
            : isStandard
              ? "border-success ring-1 ring-success/25"
              : "border-border"
        )}>
          <AvatarImage src={photo || ""} className="rounded-full object-cover" />
          <AvatarFallback className="bg-primary/10 text-primary text-3xl sm:text-4xl font-semibold">
            {fullName?.substring(0, 2).toUpperCase() || "JA"}
          </AvatarFallback>
        </Avatar>

        {/* VIP Crown Badge */}
        {isVip && (
          <div className="absolute -top-1 -right-1 z-30 bg-warning-subtle text-warning rounded-full p-1.5 border border-warning/40">
            <Crown className="w-3.5 h-3.5" />
          </div>
        )}

        <button type="button"
          onClick={onTriggerUpload}
          disabled={uploading}
          className="absolute bottom-1 right-1 z-20 bg-primary hover:bg-primary/90 text-primary-foreground p-2.5 rounded-full border-2 border-card transition-colors flex items-center justify-center cursor-pointer disabled:opacity-50"
          title="Cambiar Foto"
        >
          {uploading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Camera className="w-4 h-4" />
          )}
        </button>
        <input
          type="file"
          ref={fileInputRef}
          onChange={onPhotoUpload}
          accept="image/*"
          className="hidden"
        />
      </div>

      <div className="space-y-1">
        <h2 className="text-lg font-semibold tracking-tight text-foreground">{fullName}</h2>
        <p className="text-xs text-muted-foreground">{user?.email}</p>
      </div>

      {photo && (
        <Button
          variant="ghost"
          size="sm"
          type="button"
          onClick={onDeletePhotoClick}
          className="text-xs text-danger hover:text-danger hover:bg-danger-subtle gap-1.5"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Eliminar Foto
        </Button>
      )}

      <div className="pt-4 border-t border-border w-full space-y-3">
        <div className="flex justify-between items-center text-xs">
          <span className="text-muted-foreground">Rol del Sistema</span>
          <span className="font-semibold px-2.5 py-0.5 rounded-full bg-primary/10 text-primary font-mono">
            Socio
          </span>
        </div>
        <div className="flex justify-between items-center text-xs">
          <span className="text-muted-foreground">Estado de Portal</span>
          <span className="font-semibold text-success flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5" />
            Habilitado
          </span>
        </div>
      </div>
    </div>
  );
}
