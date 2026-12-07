"use client";

import React, { type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

interface EditForm {
  id: string;
  name: string;
  slug: string;
  address: string;
  phone: string;
  email: string;
  isActive: boolean;
}

interface EditBranchDialogProps {
  editingBranch: boolean;
  editForm: EditForm;
  submittingEdit: boolean;
  onEditFormChange: (form: EditForm) => void;
  onUpdateSubmit: (e: FormEvent) => void;
  onCancel: () => void;
}

export function EditBranchDialog({
  editingBranch,
  editForm,
  submittingEdit,
  onEditFormChange,
  onUpdateSubmit,
  onCancel,
}: EditBranchDialogProps) {
  return (
    <Dialog open={editingBranch} onOpenChange={(open) => !open && onCancel()}>
      <DialogContent className="bg-popover border-border max-w-xl rounded-xl">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold text-foreground">
            Editar Datos de la Sede
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Modifica el nombre, dirección o datos de contacto de esta sucursal.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onUpdateSubmit} className="space-y-4 pt-2">
          <div className="space-y-3.5">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">
                Nombre de la Sede *
              </Label>
              <Input
                value={editForm.name}
                onChange={(e) => onEditFormChange({ ...editForm, name: e.target.value })}
                className="bg-background border-border h-10 rounded-lg text-sm"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">
                Slug / Identificador *
              </Label>
              <Input
                value={editForm.slug}
                onChange={(e) => onEditFormChange({ ...editForm, slug: e.target.value })}
                className="bg-background border-border h-10 rounded-lg font-mono text-sm"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-foreground">Dirección Física</Label>
              <Input
                value={editForm.address}
                onChange={(e) => onEditFormChange({ ...editForm, address: e.target.value })}
                className="bg-background border-border h-10 rounded-lg text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">Teléfono</Label>
                <Input
                  value={editForm.phone}
                  onChange={(e) => onEditFormChange({ ...editForm, phone: e.target.value })}
                  className="bg-background border-border h-10 rounded-lg text-sm font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">Email</Label>
                <Input
                  type="email"
                  value={editForm.email}
                  onChange={(e) => onEditFormChange({ ...editForm, email: e.target.value })}
                  className="bg-background border-border h-10 rounded-lg text-sm"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-border">
            <Button type="button" variant="outline" onClick={onCancel}>
              Cancelar
            </Button>
            <Button type="submit" disabled={submittingEdit}>
              {submittingEdit ? (
                <>
                  <Loader2 className="size-4 animate-spin mr-2" /> Guardando...
                </>
              ) : (
                "Guardar Cambios"
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
