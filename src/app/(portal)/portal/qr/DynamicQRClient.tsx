"use client";

import React, { useState, useEffect } from "react";
import {
  User,
  CheckCircle2,
  Lock,
  Dumbbell
} from "lucide-react";
import Image from "next/image";
import QRCode from "qrcode";
import { ActivityRing, LivePulse, SpotlightCard } from "@/components/app";

interface MemberPortalInfo {
  id: string;
  fullName: string;
  dni?: string | null;
  email?: string | null;
  photo?: string | null;
  qrCode: string;
  status: string;
  organizationName?: string;
  planName?: string;
  endDate?: string | Date;
}

export function DynamicQRClient({ member }: { member: MemberPortalInfo }) {
  const [timeLeft, setTimeLeft] = useState(30);
  const tokenSuffixRef = React.useRef<string | null>(null);
  if (tokenSuffixRef.current === null) {
    tokenSuffixRef.current = Date.now().toString().slice(-6);
  }
  const [qrDataUrl, setQrDataUrl] = useState<string>("");

  // Regenerate token and update QR data URL
  useEffect(() => {
    const updateQR = () => {
      const suffix = Date.now().toString().slice(-6);
      tokenSuffixRef.current = suffix;
      const payload = `GYMOS:${member.id}:${member.qrCode}:${suffix}`;
      QRCode.toDataURL(payload, {
        width: 300,
        margin: 2,
        color: {
          dark: "#09090b",
          light: "#ffffff"
        }
      })
        .then((url) => setQrDataUrl(url))
        .catch((err) => console.error("Error al generar QR:", err));
    };

    updateQR();

    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [member.id, member.qrCode]);

  useEffect(() => {
    if (timeLeft === 0) {
      const suffix = Date.now().toString().slice(-6);
      tokenSuffixRef.current = suffix;
      const payload = `GYMOS:${member.id}:${member.qrCode}:${suffix}`;
      QRCode.toDataURL(payload, {
        width: 300,
        margin: 2,
        color: {
          dark: "#09090b",
          light: "#ffffff"
        }
      })
        .then((url) => {
          setQrDataUrl(url);
          setTimeLeft(30);
        })
        .catch((err) => console.error("Error al generar QR:", err));
    }
  }, [timeLeft, member.id, member.qrCode]);

  const progressPct = (timeLeft / 30) * 100;

  return (
    <div className="max-w-md mx-auto space-y-6 pb-12">
      <div className="text-center space-y-2.5">
        <div className="inline-flex items-center rounded-full border border-border bg-surface-2 px-3.5 py-1.5 ring-highlight">
          <LivePulse tone="primary" label="Credencial Digital Segura" />
        </div>
        <h1 className="font-display text-3xl font-semibold text-foreground">
          Pase de Ingreso QR
        </h1>
        <p className="text-xs text-muted-foreground max-w-xs mx-auto">
          Presenta este código en el escáner de la recepción para registrar tu acceso.
        </p>
      </div>

      <SpotlightCard className="relative overflow-hidden p-6 space-y-6 text-center animate-reveal">
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-mesh opacity-60" />

        <div className="relative flex items-center justify-between border-b border-border pb-4">
          <div className="flex items-center gap-3 text-left">
            <div className="size-10 rounded-xl bg-brand shadow-glow flex items-center justify-center shrink-0">
              <Dumbbell className="size-4 text-primary-foreground" />
            </div>
            <div>
              <p className="font-display font-semibold text-sm text-foreground leading-none">
                {member.organizationName || "GymOS"}
              </p>
              <p className="text-xs text-muted-foreground font-medium mt-1">
                Socio Activo
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-success-subtle border border-success/30 text-success text-xs font-medium">
            <CheckCircle2 className="size-3" />
            Válido
          </span>
        </div>

        <div className="relative flex items-center justify-center gap-4 py-1">
          <div className="size-16 rounded-xl bg-surface-2 border border-border ring-highlight flex items-center justify-center overflow-hidden relative shrink-0">
            {member.photo ? (
              <Image src={member.photo} alt={member.fullName} fill className="object-cover" sizes="64px" />
            ) : (
              <User className="size-7 text-muted-foreground/60" />
            )}
          </div>
          <div className="text-left space-y-1 min-w-0">
            <h3 className="font-display text-base font-semibold text-foreground truncate">
              {member.fullName}
            </h3>
            {member.dni && (
              <p className="text-xs font-mono text-muted-foreground">
                DNI: {member.dni}
              </p>
            )}
            {member.planName && (
              <p className="text-xs font-semibold text-primary truncate">
                Plan: {member.planName}
              </p>
            )}
          </div>
        </div>

        <div className="relative p-5 rounded-xl bg-surface/90 border border-border ring-highlight flex flex-col items-center justify-center space-y-4">
          <div className="relative size-56 p-3 rounded-xl bg-white border border-border flex items-center justify-center shadow-2">
            {qrDataUrl ? (
              /* eslint-disable-next-html-element-suppression */
              <img
                src={qrDataUrl}
                alt="QR de Ingreso"
                className="size-48 object-contain rounded-lg"
              />
            ) : (
              <div className="size-48 bg-surface-2 rounded-lg animate-pulse flex items-center justify-center text-xs text-muted-foreground">
                Generando QR...
              </div>
            )}
            <div className="absolute inset-0 rounded-xl ring-2 ring-primary/30 pointer-events-none" />
          </div>

          <div className="w-full flex items-center justify-between gap-3 pt-1">
            <div className="flex-1 space-y-2 text-left">
              <div className="flex items-center justify-between text-xs text-muted-foreground px-0.5">
                <span className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                  <Lock className="size-3.5 text-success" />
                  Token dinámico anti-capturas
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-surface-2 overflow-hidden">
                <div
                  className="h-full bg-primary transition-[width] duration-1000 ease-linear rounded-full"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            <ActivityRing
              value={timeLeft / 30}
              size={44}
              stroke={4}
              toneClassName={timeLeft <= 5 ? "text-warning" : "text-primary"}
              className="shrink-0"
            >
              <span className="font-mono text-xs font-semibold tabular-nums text-foreground">
                {timeLeft}
              </span>
            </ActivityRing>
          </div>
        </div>

        <p className="relative text-xs text-muted-foreground">
          El código QR se regenera automáticamente cada 30 segundos por seguridad.
        </p>
      </SpotlightCard>
    </div>
  );
}
