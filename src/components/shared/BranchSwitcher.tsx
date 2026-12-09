"use client";

import React, { useEffect } from "react";
import { MapPin, Globe, ChevronDown, Check, Building2 } from "lucide-react";
import { useBranchStore, type Branch } from "@/store/use-branch-store";
import { getBranchesAction } from "@/lib/actions/branch-actions";
import { useUser } from "@/hooks/use-user";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";

let branchFetchInFlight: Promise<void> | null = null;
let lastSyncedBranches: Branch[] | undefined;

interface BranchSwitcherProps {
  fallback?: React.ReactNode;
  initialBranches?: Branch[];
}

export function BranchSwitcher({
  fallback = null,
  initialBranches,
}: BranchSwitcherProps) {
  const { user } = useUser();
  const { selectedBranchId, branches, setSelectedBranchId, setBranches } = useBranchStore();
  const isSuperAdmin = user?.role === "SUPER_ADMIN";

  useEffect(() => {
    if (isSuperAdmin) return;

    if (initialBranches !== undefined) {
      if (initialBranches !== lastSyncedBranches) {
        lastSyncedBranches = initialBranches;
        setBranches(initialBranches);
      }
      return;
    }

    if (branches.length > 0) return;

    if (!branchFetchInFlight) {
      branchFetchInFlight = getBranchesAction()
        .then((res) => {
          if (res.success && res.data) {
            setBranches(res.data);
          }
        })
        .finally(() => {
          branchFetchInFlight = null;
        });
    }
  }, [branches.length, initialBranches, setBranches, isSuperAdmin]);

  useEffect(() => {
    if (branches.length === 1 && selectedBranchId !== "ALL") {
      setSelectedBranchId("ALL");
    }
  }, [branches.length, selectedBranchId, setSelectedBranchId]);

  if (isSuperAdmin) {
    return null;
  }

  if (branches.length <= 1) {
    return <>{fallback}</>;
  }

  const activeBranch = branches.find((b) => b.id === selectedBranchId);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="h-9 px-3 rounded-xl bg-surface-2/80 border-border hover:bg-surface-3 hover:border-border-strong ring-highlight text-foreground font-medium text-xs gap-2 transition-colors max-w-[140px] sm:max-w-[220px] min-w-0"
        >
          {selectedBranchId === "ALL" ? (
            <div className="flex items-center gap-1.5 sm:gap-2 text-primary min-w-0">
              <Globe className="size-3.5 sm:size-4 shrink-0" />
              <span className="truncate">Todas las Sedes (Consolidado)</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 sm:gap-2 text-foreground min-w-0">
              <MapPin className="size-3.5 sm:size-4 text-primary shrink-0" />
              <span className="truncate">{activeBranch?.name || "Sede Seleccionada"}</span>
            </div>
          )}
          <ChevronDown className="size-3.5 text-muted-foreground ml-0.5 shrink-0" />
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="start"
        className="w-64 bg-popover border-border text-foreground p-1.5 rounded-xl shadow-md space-y-0.5"
      >
        <DropdownMenuLabel className="text-xs font-semibold text-muted-foreground px-2 py-1.5 flex items-center justify-between">
          <span>Seleccionar Sucursal</span>
          <Building2 className="size-3.5 text-primary" />
        </DropdownMenuLabel>

        <DropdownMenuSeparator className="bg-border" />

        <DropdownMenuItem
          onClick={() => setSelectedBranchId("ALL")}
          className={`rounded-lg px-3 py-2 text-xs font-medium flex items-center justify-between cursor-pointer transition-colors ${
            selectedBranchId === "ALL"
              ? "bg-primary/10 text-primary"
              : "hover:bg-surface-2 text-foreground"
          }`}
        >
          <div className="flex items-center gap-2.5">
            <Globe className="size-4 text-primary" />
            <div>
              <p className="font-semibold">Todas las Sedes</p>
              <p className="text-xs font-normal text-muted-foreground">Consolidado multisede</p>
            </div>
          </div>
          {selectedBranchId === "ALL" && <Check className="size-4 text-primary" />}
        </DropdownMenuItem>

        {branches.length > 0 && <DropdownMenuSeparator className="bg-border" />}

        {branches.map((branch) => {
          const isSelected = selectedBranchId === branch.id;
          return (
            <DropdownMenuItem
              key={branch.id}
              onClick={() => setSelectedBranchId(branch.id)}
              className={`rounded-lg px-3 py-2 text-xs font-medium flex items-center justify-between cursor-pointer transition-colors ${
                isSelected
                  ? "bg-primary/10 text-primary"
                  : "hover:bg-surface-2 text-foreground"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <MapPin className="size-4 text-primary" />
                <div>
                  <p className="font-semibold">{branch.name}</p>
                  {branch.address && (
                    <p className="text-xs font-normal text-muted-foreground truncate max-w-37.5">
                      {branch.address}
                    </p>
                  )}
                </div>
              </div>
              {isSelected && <Check className="size-4 text-primary" />}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
