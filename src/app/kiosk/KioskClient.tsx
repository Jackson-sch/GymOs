"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import { processKioskCheckInAction } from "@/lib/actions/attendance-actions";
import { CheckCircle2, Dumbbell, ScanLine, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import Avatar from "boring-avatars";
import { QRScanner } from "@/components/shared/QRScanner";
import { Badge } from "@/components/ui/badge";
import { LivePulse, SpotlightCard } from "@/components/app";

const playAudio = (path: string) => {
  try {
    const audio = new Audio(path);
    audio.play().catch((e) => console.log("Audio play prevented:", e));
  } catch {
    // ignore
  }
};

export function KioskClient() {
  const [code, setCode] = useState("");
  const [status, setStatus] = useState<"IDLE" | "LOADING" | "GRANTED" | "DENIED" | "NOT_FOUND">("IDLE");
  const [memberInfo, setMemberInfo] = useState<any>(null);
  const [reason, setReason] = useState("");
  const [isScanning, setIsScanning] = useState(false);
  const [clock, setClock] = useState(() =>
    new Date().toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit", second: "2-digit" })
  );
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const timer = setInterval(() => {
      setClock(
        new Date().toLocaleTimeString("es-PE", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      );
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Keep focus on input for barcode scanners
  useEffect(() => {
    const keepFocus = () => {
      if (status === "IDLE" && inputRef.current) {
        inputRef.current.focus();
      }
    };

    keepFocus();
    const interval = setInterval(keepFocus, 2000);
    return () => clearInterval(interval);
  }, [status]);

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!code.trim() || status === "LOADING") return;
    await submitCheckIn(code);
  };

  const handleScan = (decodedText: string) => {
    setIsScanning(false);
    setCode(decodedText);
    submitCheckIn(decodedText);
  };

  const submitCheckIn = async (scanCode: string) => {
    setStatus("LOADING");
    const res = await processKioskCheckInAction(scanCode.trim());

    if (res.success && res.status === "GRANTED") {
      setStatus("GRANTED");
      setMemberInfo(res.member);
      playAudio("/sounds/success.mp3");
    } else if (res.success && res.status === "DENIED") {
      setStatus("DENIED");
      setMemberInfo(res.member);
      setReason(res.reason || "");
      playAudio("/sounds/error.mp3");
    } else {
      setStatus("NOT_FOUND");
      setReason("Código o DNI no reconocido");
      playAudio("/sounds/error.mp3");
    }

    setTimeout(() => {
      setStatus("IDLE");
      setCode("");
      setMemberInfo(null);
      setReason("");
      setIsScanning(false);
    }, 4000);
  };

  const handleKeypad = (num: string) => {
    setCode((prev) => prev + num);
  };

  const handleBackspace = () => {
    setCode((prev) => prev.slice(0, -1));
  };

  const isAmbient = status === "IDLE" || status === "LOADING";

  return (
    <div
      className={cn(
        "relative overflow-hidden w-full min-h-screen flex flex-col items-center justify-center transition-colors duration-300 p-4",
        status === "GRANTED"
          ? "bg-success-subtle"
          : status === "DENIED" || status === "NOT_FOUND"
            ? "bg-danger-subtle"
            : "bg-background"
      )}
    >
      {isAmbient && (
        <>
          <div aria-hidden className="pointer-events-none fixed inset-0 bg-mesh animate-mesh-drift" />
          <div aria-hidden className="pointer-events-none fixed inset-0 bg-grid" />
          <div aria-hidden className="pointer-events-none fixed inset-0 bg-noise" />
        </>
      )}

      {/* Hidden input for physical scanners */}
      <form onSubmit={handleSubmit} className="opacity-0 absolute top-0 left-0">
        <input
          ref={inputRef}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          aria-label="Scanner input"
          className="opacity-0 w-1 h-1"
        />
      </form>

      {/* Top floating status bar */}
      <div className="relative z-10 w-full max-w-2xl flex items-center justify-between mb-6 px-4 py-2.5 rounded-2xl surface-glass border border-border shadow-2 ring-highlight">
        <div className="flex items-center gap-2.5">
          <div className="bg-brand shadow-glow size-8 rounded-lg flex items-center justify-center shrink-0">
            <Dumbbell className="size-4 text-primary-foreground" />
          </div>
          <span className="font-display text-sm font-semibold text-foreground">GymOS Kiosk</span>
        </div>

        <div className="flex items-center gap-4">
          <span
            suppressHydrationWarning
            className="font-mono text-sm font-semibold tabular-nums text-foreground"
          >
            {clock}
          </span>
          <LivePulse tone="primary" label="Terminal activa" />
        </div>
      </div>

      <div className="relative z-10 max-w-lg w-full flex flex-col items-center justify-center">
        {status === "IDLE" && (
          <SpotlightCard className="w-full p-6 sm:p-8 text-center space-y-7 animate-reveal">
            <div className="space-y-4">
              <div>
                {isScanning ? (
                  <div className="w-full max-w-[300px] mx-auto overflow-hidden rounded-2xl border-2 border-primary bg-surface">
                    <QRScanner onScan={handleScan} />
                    <button
                      type="button"
                      onClick={() => setIsScanning(false)}
                      className="w-full py-3 bg-danger-subtle text-danger text-xs font-semibold border-t border-danger/20 hover:bg-danger/15 transition-colors cursor-pointer"
                    >
                      Cancelar Escaneo
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    aria-label="Start scanning"
                    onClick={() => setIsScanning(true)}
                    className="size-24 bg-primary/10 border border-primary/30 shadow-glow hover:bg-primary/15 rounded-2xl flex items-center justify-center mx-auto transition-colors cursor-pointer"
                  >
                    <ScanLine className="size-10 text-primary" />
                  </button>
                )}
              </div>
              <div className="space-y-1">
                <h1 className="font-display text-3xl font-semibold text-foreground">
                  Bienvenido
                </h1>
                <p className="text-muted-foreground text-xs font-medium uppercase tracking-widest">
                  Escanea tu código QR o ingresa tu DNI
                </p>
              </div>
            </div>

            {/* Visual display of entered code */}
            <div className="rounded-xl bg-surface-2 border border-border py-3.5 px-4 flex items-center justify-center text-3xl font-mono tabular-nums tracking-widest font-semibold text-foreground ring-highlight">
              {code || <span className="text-muted-foreground/40">------</span>}
            </div>

            {/* Keypad for manual entry (Touch friendly) */}
            <div className="grid grid-cols-3 gap-3 mx-auto">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
                <button
                  type="button"
                  key={num}
                  onClick={() => handleKeypad(num.toString())}
                  className="h-14 text-xl font-semibold font-mono tabular-nums bg-surface-2 hover:bg-surface-3 border border-border hover:border-border-strong ring-highlight text-foreground rounded-xl transition-colors active:scale-95 cursor-pointer"
                >
                  {num}
                </button>
              ))}
              <button
                type="button"
                onClick={handleBackspace}
                className="h-14 text-sm font-semibold bg-danger-subtle hover:bg-danger/20 border border-danger/30 text-danger rounded-xl transition-colors active:scale-95 cursor-pointer"
              >
                DEL
              </button>
              <button
                type="button"
                onClick={() => handleKeypad("0")}
                className="h-14 text-xl font-semibold font-mono tabular-nums bg-surface-2 hover:bg-surface-3 border border-border hover:border-border-strong ring-highlight text-foreground rounded-xl transition-colors active:scale-95 cursor-pointer"
              >
                0
              </button>
              <button
                type="button"
                onClick={() => handleSubmit()}
                className="h-14 text-sm font-semibold bg-primary text-primary-foreground shadow-glow hover:brightness-110 rounded-xl transition-all active:scale-95 cursor-pointer"
              >
                OK
              </button>
            </div>
          </SpotlightCard>
        )}

        {status === "LOADING" && (
          <SpotlightCard className="flex flex-col items-center justify-center space-y-4 p-10 w-full animate-reveal">
            <div className="size-12 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
            <h2 className="font-display text-xl font-semibold text-foreground">
              Validando acceso...
            </h2>
          </SpotlightCard>
        )}

        {status === "GRANTED" && memberInfo && (
          <div className="w-full surface-elevated border-2 border-success/40 rounded-2xl p-8 text-center space-y-6 animate-reveal">
            <div className="size-20 bg-success-subtle border border-success/30 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle2 className="size-10 text-success" />
            </div>
            <div className="space-y-4 flex flex-col items-center">
              <div className="size-36 rounded-full border-4 border-success/50 ring-4 ring-success/20 overflow-hidden bg-surface relative">
                {memberInfo.photo ? (
                  <Image src={memberInfo.photo} fill sizes="144px" className="object-cover" alt="Socio" />
                ) : (
                  <Avatar size={144} name={memberInfo.fullName} variant="beam" />
                )}
              </div>
              <div className="space-y-2">
                <h1 className="font-display text-3xl font-semibold text-foreground">
                  ¡Hola, {memberInfo.fullName.split(" ")[0]}!
                </h1>
                <p className="text-sm font-medium text-muted-foreground">
                  Plan {memberInfo.planName}
                </p>
                <div className="pt-2">
                  <Badge variant="success" className="px-4 py-1.5 text-sm font-semibold">
                    ACCESO PERMITIDO
                  </Badge>
                </div>
              </div>
            </div>
          </div>
        )}

        {(status === "DENIED" || status === "NOT_FOUND") && (
          <div className="w-full surface-elevated border-2 border-danger/40 rounded-2xl p-8 text-center space-y-6 animate-reveal">
            <div className="size-20 bg-danger-subtle border border-danger/30 rounded-full flex items-center justify-center mx-auto">
              <XCircle className="size-10 text-danger" />
            </div>
            <div className="space-y-4 flex flex-col items-center">
              {memberInfo && (
                <div className="size-32 rounded-full border-4 border-danger/50 ring-4 ring-danger/20 overflow-hidden bg-surface grayscale relative">
                  {memberInfo.photo ? (
                    <Image src={memberInfo.photo} fill sizes="128px" className="object-cover" alt="Socio" />
                  ) : (
                    <Avatar size={128} name={memberInfo.fullName} variant="beam" />
                  )}
                </div>
              )}
              <div className="space-y-2">
                <h1 className="font-display text-3xl font-semibold text-foreground">
                  {memberInfo ? memberInfo.fullName : "No Encontrado"}
                </h1>
                <div className="pt-1">
                  <Badge variant="destructive" className="px-4 py-1.5 text-sm font-semibold">
                    ACCESO DENEGADO
                  </Badge>
                </div>
                <p className="text-muted-foreground pt-2 text-base">{reason}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
