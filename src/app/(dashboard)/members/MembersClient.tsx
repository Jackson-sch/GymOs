"use client";

import React, { useState, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import { DataTable } from "@/components/shared/DataTable";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { MemberForm } from "@/components/shared/forms/MemberForm";
import { RenewalForm } from "@/components/shared/forms/RenewalForm";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { deleteMemberAction, toggleMemberStatusAction } from "@/lib/actions/members-actions";
import { toast } from "sonner";
import { getColumns } from "./columns";
import { type MemberStatus } from "@prisma/client";
import { MemberStatsCards } from "./components/MemberStatsCards";
import { MemberControlBar } from "./components/MemberControlBar";
import { PageHeader } from "@/components/app";

interface MembersClientProps {
  data: any[];
  plans: any[];
  serverStats?: {
    total: number;
    active: number;
    newThisMonth: number;
  };
}

export function MembersClient({ data, plans, serverStats }: MembersClientProps) {
  const router = useRouter();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<any | null>(null);
  const [renewingMember, setRenewingMember] = useState<any | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isDeleteLoading, setIsDeleteLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [search, setSearch] = useState("");

  const handleDelete = useCallback((id: string) => {
    setDeletingId(id);
  }, []);

  const handleDeleteConfirm = async () => {
    if (!deletingId) return;
    setIsDeleteLoading(true);
    try {
      const result = await deleteMemberAction(deletingId);
      if (result.success) {
        toast.success("Socio eliminado con éxito");
        setDeletingId(null);
        router.refresh();
      } else {
        toast.error(result.error);
      }
    } catch (error) {
      toast.error("Error al eliminar el socio");
    } finally {
      setIsDeleteLoading(false);
    }
  };

  const handleStatusChange = useCallback(async (id: string, status: MemberStatus) => {
    const result = await toggleMemberStatusAction(id, status);
    if (result.success) {
      toast.success(`Socio ${status === "ACTIVE" ? "reactivado" : "suspendido"} exitosamente`);
      router.refresh();
    } else {
      toast.error(result.error);
    }
  }, []);

  // Compute Member Executive Statistics
  const stats = useMemo(() => {
    const totalCount = serverStats?.total ?? data.length;
    const activeCount = serverStats?.active ?? data.filter((m) => m.status === "ACTIVE").length;
    const newThisMonth = serverStats?.newThisMonth ?? 0;
    const inactiveCount = totalCount - activeCount;

    const now = new Date();
    const next7Days = new Date();
    next7Days.setDate(next7Days.getDate() + 7);

    const expiringCount = data.filter((m) => {
      const endDate = m.memberships?.[0]?.endDate;
      if (!endDate) return false;
      const endD = new Date(endDate);
      return endD >= now && endD <= next7Days;
    }).length;

    return {
      totalCount,
      activeCount,
      newThisMonth,
      expiringCount,
      inactiveCount,
      activePct: totalCount > 0 ? Math.round((activeCount / totalCount) * 100) : 0,
    };
  }, [data, serverStats]);

  // Filtered dataset for Table
  const filteredData = useMemo(() => {
    const query = search.trim().toLowerCase();
    const now = new Date();
    const next7Days = new Date();
    next7Days.setDate(next7Days.getDate() + 7);

    return data.filter((m) => {
      if (query) {
        const name = (m.fullName || "").toLowerCase();
        const dni = (m.dni || "").toLowerCase();
        const email = (m.email || "").toLowerCase();
        const phone = (m.phone || "").toLowerCase();
        if (
          !name.includes(query) &&
          !dni.includes(query) &&
          !email.includes(query) &&
          !phone.includes(query)
        ) {
          return false;
        }
      }

      if (statusFilter === "ACTIVE") return m.status === "ACTIVE";
      if (statusFilter === "INACTIVE") return m.status !== "ACTIVE";
      if (statusFilter === "EXPIRING") {
        const endDate = m.memberships?.[0]?.endDate;
        if (!endDate) return false;
        const endD = new Date(endDate);
        return endD >= now && endD <= next7Days;
      }
      if (statusFilter === "VIP") {
        const planName = m.memberships?.[0]?.plan?.name || "";
        return /vip|premium/i.test(planName);
      }
      return true;
    });
  }, [data, statusFilter, search]);

  const handleExportCsv = useCallback(() => {
    const headers = ["Nombre", "DNI", "Email", "Telefono", "Estado", "Plan"];
    const rows = filteredData.map((m) => [
      m.fullName || "",
      m.dni || "",
      m.email || "",
      m.phone || "",
      m.status || "",
      m.memberships?.[0]?.plan?.name || "Sin plan",
    ]);
    const csv = [headers, ...rows]
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `gymos-socios-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }, [filteredData]);

  const columns = useMemo(
    () =>
      getColumns({
        onEdit: setEditingMember,
        onDelete: handleDelete,
        onRenew: setRenewingMember,
        onStatusChange: handleStatusChange,
      }),
    [handleDelete, handleStatusChange],
  );

  return (
    <div className="space-y-6 w-full">
      <PageHeader
        eyebrow="Gestión de Socios"
        title="Socios"
        description="Directorio de miembros, control de vigencia y renovaciones rápidas"
      />

      <MemberStatsCards
        stats={stats}
        activeFilter={statusFilter}
        onSelectFilter={setStatusFilter}
      />

      <MemberControlBar
        search={search}
        onSearchChange={setSearch}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        onExportCsv={handleExportCsv}
        exportDisabled={filteredData.length === 0}
        isCreateOpen={isCreateOpen}
        setIsCreateOpen={setIsCreateOpen}
        plans={plans}
        onMemberCreated={() => router.refresh()}
      />

      <DataTable
        columns={columns}
        data={filteredData}
        onRowClick={(member) => router.push(`/members/${member.id}`)}
        showSearchInput={false}
      />

      {editingMember && (
        <Dialog open={!!editingMember} onOpenChange={() => setEditingMember(null)}>
          <DialogContent className="bg-card border border-border w-[95vw] max-w-2xl max-h-[90vh] overflow-y-auto custom-scrollbar rounded-2xl">
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold text-foreground">
                Editar datos del socio
              </DialogTitle>
              <DialogDescription className="text-sm text-muted-foreground">
                Modifica la información personal o de contacto de {editingMember?.fullName}.
              </DialogDescription>
            </DialogHeader>
            <MemberForm
              initialData={editingMember}
              onSuccess={() => {
                setEditingMember(null);
                router.refresh();
              }}
            />
          </DialogContent>
        </Dialog>
      )}

      {renewingMember && (
        <Dialog open={!!renewingMember} onOpenChange={() => setRenewingMember(null)}>
          <DialogContent className="bg-card border border-border max-w-lg rounded-2xl">
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold text-foreground">
                Renovar membresía
              </DialogTitle>
              <DialogDescription className="text-sm text-muted-foreground">
                Asigna un nuevo plan o extiende el período para {renewingMember?.fullName}.
              </DialogDescription>
            </DialogHeader>
            <RenewalForm
              member={renewingMember}
              plans={plans}
              onSuccess={() => {
                setRenewingMember(null);
                router.refresh();
              }}
            />
          </DialogContent>
        </Dialog>
      )}

      <ConfirmDialog
        isOpen={!!deletingId}
        onOpenChange={(open) => !open && setDeletingId(null)}
        onConfirm={handleDeleteConfirm}
        title="Eliminar Expediente del Socio"
        description="¿Estás seguro de eliminar este socio? Esta acción borrará de forma permanente sus datos, historial de asistencias y registros de pagos."
        confirmText="Eliminar Socio"
        cancelText="Volver"
        variant="danger"
        isLoading={isDeleteLoading}
      />
    </div>
  );
}
