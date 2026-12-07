"use client";

import React from "react";
import { QRScanner } from "@/components/shared/QRScanner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { StatCard } from "@/components/app";
import Image from "next/image";
import { Dumbbell, User, LogIn, LogOut, Camera, Search, KeyRound, Users, Activity, CheckCircle2, XCircle } from "lucide-react";
import { getCheckInStats } from "@/lib/actions/checkin-actions";
import { cn } from "@/lib/utils";

export default function CheckInPage({ initialStats }: { initialStats?: any }) {
  const [isQRScannerOpen, setIsQRScannerOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [pinInput, setPinInput] = React.useState("");
  const [isScanning, setIsScanning] = React.useState(false);
  const [result, setResult] = React.useState<any>(null);
  const [stats, setStats] = React.useState(
    initialStats || { checkedIn: 0, totalActive: 0, occupancyRate: 0 },
  );

  React.useEffect(() => {
    let isMounted = true;
    const refreshStats = async () => {
      try {
        const data = await getCheckInStats();
        if (isMounted && data.checkedIn !== undefined) {
          setStats((prev: any) => ({
            ...prev,
            checkedIn: data.checkedIn,
            totalActive: data.totalActive,
            occupancyRate: data.occupancyRate ?? prev.occupancyRate,
          }));
        }
      } catch {
        // silent poll failure
      }
    };

    const interval = setInterval(refreshStats, 30000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  const handleScan = async (qrCode: string) => {
    if (isScanning) return;
    setIsScanning(true);
    try {
      setResult(null);
      const res = await fetch("/api/checkin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ qrCode, method: "QR" }),
      });
      if (!res.ok) {
        setResult({ success: false, error: "Error en el servidor de accesos" });
        return;
      }
      const data = await res.json();
      setResult(data);

      if (data.success) {
        setTimeout(() => setResult(null), 5000);
      }
    } catch {
      setResult({ success: false, error: "Error al procesar QR" });
    } finally {
      setIsScanning(false);
    }
  };

  const isScanningRef = React.useRef(false);

  const handlePinSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isScanningRef.current || isScanning) return;
    if (!pinInput.trim() || pinInput.length < 4) return;

    isScanningRef.current = true;
    setIsScanning(true);
    try {
      setResult(null);
      const res = await fetch("/api/checkin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: pinInput.trim(), method: "PIN" }),
      });
      if (!res.ok) {
        setResult({ success: false, error: "Error en la verificación de PIN" });
        return;
      }
      const data = await res.json();
      setResult(data);
      if (data.success) {
        setPinInput("");
        setTimeout(() => setResult(null), 5000);
      }
    } catch {
      setResult({ success: false, error: "Error al verificar PIN" });
    } finally {
      isScanningRef.current = false;
      setIsScanning(false);
    }
  };

  const handleManualSearch = async () => {
    if (isScanning) return;
    if (!searchQuery.trim()) return;

    try {
      setIsScanning(true);
      setResult(null);
      const res = await fetch(`/api/checkin/manual?q=${encodeURIComponent(searchQuery)}`);
      if (!res.ok) {
        setResult({ success: false, error: "Error en la búsqueda de miembros" });
        return;
      }
      const data = await res.json();
      setResult(data);
    } catch {
      setResult({ success: false, error: "Error al buscar" });
    } finally {
      setIsScanning(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground pb-16">
      <div className="max-w-lg mx-auto p-4 sm:p-6 space-y-6">
        <div className="text-center py-6 space-y-2">
          <div className="inline-flex items-center justify-center size-12 rounded-xl bg-primary/10 border border-primary/20 mb-2">
            <Dumbbell className="size-6 text-primary" />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Recepción & Control
          </h1>
          <p className="text-xs font-medium text-muted-foreground">
            Verificación de identidad y control de accesos
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <StatCard label="Asistencias Hoy" value={stats.checkedIn} icon={CheckCircle2} />
          <StatCard label="Socios Activos" value={stats.totalActive} icon={Users} />
          <StatCard
            label="Aforo Actual"
            value={`${stats.occupancyRate}%`}
            icon={Activity}
          />
        </div>

        {result && (
          <Card
            className={cn(
              "rounded-xl border shadow-xs",
              result.success
                ? "border-success/40 bg-success-subtle"
                : "border-danger/40 bg-danger-subtle",
            )}
          >
            <CardContent className="p-6 text-center">
              {result.success ? (
                <>
                  <div
                    className={cn(
                      "mb-3 flex justify-center",
                      result.type === "checkin" ? "text-success" : "text-warning",
                    )}
                  >
                    {result.type === "checkin" ? (
                      <LogIn className="size-10" />
                    ) : (
                      <LogOut className="size-10" />
                    )}
                  </div>
                  <h3 className="text-lg font-semibold text-foreground mb-1">
                    {result.message}
                  </h3>
                  {result.member && (
                    <div className="flex items-center justify-center gap-3 mt-4 p-3 rounded-xl bg-card border border-border max-w-xs mx-auto">
                      {result.member.photo ? (
                        <Image
                          src={result.member.photo}
                          alt=""
                          width={44}
                          height={44}
                          className="size-11 rounded-full object-cover border border-primary/40"
                        />
                      ) : (
                        <div className="size-11 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center">
                          <User className="size-5 text-primary" />
                        </div>
                      )}
                      <div className="text-left min-w-0">
                        <span className="font-semibold text-sm block text-foreground truncate">
                          {result.member.fullName}
                        </span>
                        <span className="text-xs font-medium text-success">
                          Acceso Autorizado
                        </span>
                      </div>
                    </div>
                  )}
                  {result.daysLeft !== undefined && result.daysLeft !== null && (
                    <p className="text-xs font-medium text-muted-foreground mt-4 tabular-nums">
                      {result.daysLeft} días restantes de vigencia
                    </p>
                  )}
                </>
              ) : (
                <div className="space-y-2">
                  <XCircle className="size-10 text-danger mx-auto" />
                  <h3 className="text-lg font-semibold text-danger">Acceso Denegado</h3>
                  <p className="text-sm text-foreground">{result.error}</p>
                  {result.member && (
                    <p className="text-xs font-medium text-muted-foreground mt-1">
                      {result.member.fullName}
                    </p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        <Button
          className="w-full h-14 rounded-xl text-sm font-semibold"
          onClick={() => setIsQRScannerOpen(true)}
          disabled={isScanning}
        >
          <Camera className="mr-2.5 size-5" />
          Escanear Código QR
        </Button>

        <Card className="bg-card border-border rounded-xl shadow-xs overflow-hidden">
          <CardHeader className="bg-surface pb-3 border-b border-border">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider flex items-center gap-2 text-primary">
              <KeyRound className="size-4" />
              Ingreso por PIN de Kiosco
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <form onSubmit={handlePinSubmit} className="flex gap-2">
              <Input
                type="password"
                maxLength={6}
                placeholder="PIN (4-6 dígitos)"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ""))}
                className="bg-background border-border h-11 rounded-lg text-center font-mono tracking-widest text-base placeholder:tracking-normal placeholder:text-xs"
              />
              <Button
                type="submit"
                disabled={isScanning || pinInput.length < 4}
                className="h-11 px-5 rounded-lg text-xs font-semibold"
              >
                Validar
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="bg-card border-border rounded-xl shadow-xs overflow-hidden">
          <CardHeader className="bg-surface pb-3 border-b border-border">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider flex items-center gap-2 text-muted-foreground">
              <Search className="size-4 text-primary" />
              Búsqueda Manual
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="flex gap-2">
              <Input
                placeholder="Buscar por Nombre o DNI"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleManualSearch()}
                className="bg-background border-border h-11 rounded-lg placeholder:text-xs"
              />
              <Button
                onClick={handleManualSearch}
                disabled={isScanning}
                variant="outline"
                className="h-11 px-5 rounded-lg text-xs font-semibold"
              >
                Buscar
              </Button>
            </div>
          </CardContent>
        </Card>

        {isQRScannerOpen && (
          <div className="fixed inset-0 bg-background z-50 p-6">
            <div className="flex flex-col h-full max-w-md mx-auto justify-center space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-semibold text-foreground">Escanear QR</h2>
                  <p className="text-xs text-muted-foreground">
                    Ubica el código frente a la cámara
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsQRScannerOpen(false)}
                >
                  Cerrar
                </Button>
              </div>
              <div className="relative aspect-square rounded-2xl overflow-hidden border border-border bg-card shadow-xs">
                <QRScanner onScan={handleScan} />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
