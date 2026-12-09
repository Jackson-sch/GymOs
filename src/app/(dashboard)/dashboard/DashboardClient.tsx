"use client";

import React, { useEffect, useRef, useState } from "react";
import { type CommandCenterData, getCommandCenterData } from "@/lib/actions/dashboard";
import { useBranchStore } from "@/store/use-branch-store";
import { DashboardAnalytics } from "../components/DashboardAnalytics";
import { DashboardHeader } from "../components/DashboardHeader";
import { DashboardKpis } from "../components/DashboardKpis";
import { MaintenanceAlertsCard } from "../components/MaintenanceAlertsCard";
import { QuickActionsBar } from "../components/QuickActionsBar";

interface DashboardClientProps {
  initialData: CommandCenterData;
}

export function DashboardClient({ initialData }: DashboardClientProps) {
  const [data, setData] = useState<CommandCenterData>(initialData);
  const [loading, setLoading] = useState(false);
  const loadedBranchIdRef = useRef<string>("ALL");

  const { selectedBranchId, branches, setSelectedBranchId } = useBranchStore();

  useEffect(() => {
    if (selectedBranchId === "ALL") {
      setData(initialData);
      loadedBranchIdRef.current = "ALL";
    }
  }, [initialData, selectedBranchId]);

  useEffect(() => {
    if (selectedBranchId === loadedBranchIdRef.current) {
      return;
    }

    let cancelled = false;
    setLoading(true);

    getCommandCenterData(selectedBranchId)
      .then((nextData) => {
        if (cancelled) return;
        loadedBranchIdRef.current = selectedBranchId;
        setData(nextData);
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedBranchId]);

  const selectedBranchName =
    selectedBranchId === "ALL"
      ? branches.length <= 1
        ? branches[0]?.name || "Sede Principal"
        : "Todas las Sedes (Consolidado)"
      : branches.find((b) => b.id === selectedBranchId)?.name || "Sede Seleccionada";

  return (
    <div className="space-y-6 w-full pb-8">
      <DashboardHeader
        selectedBranchId={selectedBranchId}
        selectedBranchName={selectedBranchName}
        branches={branches}
        loading={loading}
        onBranchChange={setSelectedBranchId}
      />

      <DashboardKpis
        stats={data.stats}
        loading={loading}
        occupancy={data.occupancy}
        revenueTrendPoints={data.revenueData.map((d) => Number(d.value) || 0)}
      />

      <QuickActionsBar
        selectedBranchId={selectedBranchId}
        selectedBranchName={selectedBranchName}
      />

      <MaintenanceAlertsCard
        alerts={data.maintenanceAlerts}
        selectedBranchName={selectedBranchName}
      />

      <DashboardAnalytics
        revenueData={data.revenueData}
        planData={data.planData}
        weeklyData={data.weeklyData}
        activityData={data.activityData}
        heatmapData={data.heatmapData}
        occupancy={data.occupancy}
        selectedBranchName={selectedBranchName}
      />
    </div>
  );
}
