"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Calendar, CreditCard, Plus, QrCode, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ClassForm } from "@/components/shared/forms/ClassForm";
import { MemberForm } from "@/components/shared/forms/MemberForm";
import { PaymentForm } from "@/components/shared/forms/PaymentForm";
import { QRScanner } from "@/components/shared/QRScanner";
import { registerAttendanceAction } from "@/lib/actions/attendance-actions";
import { getMembersAction } from "@/lib/actions/members-actions";
import { getPlansAction } from "@/lib/actions/plans-actions";
import { getTrainersAction } from "@/lib/actions/trainers-actions";
import { toast } from "sonner";
import { SpotlightCard } from "@/components/app";

interface QuickActionsBarProps {
  selectedBranchId: string;
  selectedBranchName: string;
}

export function QuickActionsBar({
  selectedBranchId,
  selectedBranchName,
}: QuickActionsBarProps) {
  const router = useRouter();
  const [isQrOpen, setIsQrOpen] = useState(false);
  const [isMemberOpen, setIsMemberOpen] = useState(false);
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);
  const [isClassOpen, setIsClassOpen] = useState(false);

  const [modalData, setModalData] = useState<{
    members: any[];
    plans: any[];
    trainers: any[];
  }>({
    members: [],
    plans: [],
    trainers: [],
  });

  const loadModalData = async () => {
    if (modalData.members.length > 0 && modalData.plans.length > 0) return;
    const [mRes, pRes, tRes] = await Promise.all([
      getMembersAction({ branchId: selectedBranchId }),
      getPlansAction(),
      getTrainersAction(),
    ]);
    setModalData({
      members: mRes.success ? (mRes.data as any[]) : [],
      plans: pRes.success ? (pRes.data as any[]) : [],
      trainers: tRes.success ? (tRes.data as any[]) : [],
    });
  };

  const handleQrScan = async (memberId: string) => {
    const result = await registerAttendanceAction(memberId, "QR");
    if (result.success) {
      toast.success("Check-in con QR registrado correctamente");
      setIsQrOpen(false);
      router.refresh();
    } else {
      toast.error(result.error);
    }
  };

  return (
    <SpotlightCard className="p-4 flex flex-wrap items-center justify-between gap-3">
      <span className="text-xs font-medium text-muted-foreground flex items-center gap-2.5">
        <span className="size-8 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
          <Zap className="size-4" />
        </span>
        Acciones rápidas de recepción
      </span>
      <div className="flex flex-wrap items-center gap-2">
        <Dialog open={isQrOpen} onOpenChange={setIsQrOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="h-9 rounded-lg text-xs font-medium">
              <QrCode className="size-3.5 mr-1.5" /> Marcación QR
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-card border border-border max-w-lg rounded-2xl">
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold text-foreground">
                Escáner de acceso QR
              </DialogTitle>
              <DialogDescription className="text-sm text-muted-foreground">
                Apunta la cámara al código QR del socio para registrar su entrada en{" "}
                {selectedBranchName}.
              </DialogDescription>
            </DialogHeader>
            <div className="pt-2">
              {isQrOpen && <QRScanner onScan={handleQrScan} />}
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={isMemberOpen} onOpenChange={setIsMemberOpen}>
          <DialogTrigger asChild>
            <Button size="sm" variant="secondary" className="h-9 rounded-lg text-xs font-medium">
              <Plus className="size-3.5 mr-1.5" /> Nuevo socio
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-card border border-border w-[95vw] max-w-4xl max-h-[90vh] overflow-y-auto custom-scrollbar rounded-2xl">
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold text-foreground">
                Registrar nuevo socio
              </DialogTitle>
              <DialogDescription className="text-sm text-muted-foreground">
                Ingresa los datos personales y de membresía para dar de alta al socio.
              </DialogDescription>
            </DialogHeader>
            {isMemberOpen && (
              <MemberForm
                onSuccess={() => {
                  setIsMemberOpen(false);
                  toast.success("Socio creado exitosamente");
                  router.refresh();
                }}
              />
            )}
          </DialogContent>
        </Dialog>

        <Dialog
          open={isPaymentOpen}
          onOpenChange={(open) => {
            setIsPaymentOpen(open);
            if (open) loadModalData();
          }}
        >
          <DialogTrigger asChild>
            <Button variant="outline" size="sm" className="h-9 rounded-lg text-xs font-medium">
              <CreditCard className="size-3.5 mr-1.5 text-muted-foreground" /> Registrar pago
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-card border border-border max-w-xl rounded-2xl">
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold text-foreground">
                Registrar pago en caja
              </DialogTitle>
              <DialogDescription className="text-sm text-muted-foreground">
                Vincula un socio a un plan y registra el ingreso financiero.
              </DialogDescription>
            </DialogHeader>
            {isPaymentOpen && (
              <PaymentForm
                members={modalData.members}
                plans={modalData.plans}
                trainers={modalData.trainers}
                onSuccess={() => {
                  setIsPaymentOpen(false);
                  toast.success("Pago registrado con éxito");
                  router.refresh();
                }}
              />
            )}
          </DialogContent>
        </Dialog>

        <Dialog
          open={isClassOpen}
          onOpenChange={(open) => {
            setIsClassOpen(open);
            if (open) loadModalData();
          }}
        >
          <DialogTrigger asChild>
            <Button variant="outline" size="sm" className="h-9 rounded-lg text-xs font-medium">
              <Calendar className="size-3.5 mr-1.5 text-muted-foreground" /> Programar clase
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-card border border-border w-[95vw] max-w-2xl max-h-[90vh] overflow-y-auto custom-scrollbar rounded-2xl">
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold text-foreground">
                Programar clase grupal
              </DialogTitle>
              <DialogDescription className="text-sm text-muted-foreground">
                Define el horario, capacidad y entrenador a cargo de la sesión.
              </DialogDescription>
            </DialogHeader>
            {isClassOpen && (
              <ClassForm
                trainers={modalData.trainers}
                onSuccess={() => {
                  setIsClassOpen(false);
                  toast.success("Clase programada exitosamente");
                  router.refresh();
                }}
              />
            )}
          </DialogContent>
        </Dialog>
      </div>
    </SpotlightCard>
  );
}
