import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Activity, Save } from "lucide-react";
import React, { type SyntheticEvent } from "react";

export interface CategoryFormData {
  name: string;
  description: string;
}

interface CategoryFormProps {
  catFormData: CategoryFormData;
  setCatFormData: React.Dispatch<React.SetStateAction<CategoryFormData>>;
  handleCreateCategory: (e: SyntheticEvent<HTMLFormElement>) => void;
  isSaving: boolean;
  setIsCatOpen: (isOpen: boolean) => void;
}

export default function CategoryForm({
  catFormData,
  setCatFormData,
  handleCreateCategory,
  isSaving,
  setIsCatOpen,
}: CategoryFormProps) {
  return (
    <form onSubmit={handleCreateCategory} className="space-y-5 pt-3">
      <div className="space-y-1.5">
        <Label>Nombre de la Categoría</Label>
        <Input
          required
          value={catFormData.name}
          onChange={(e) =>
            setCatFormData((prev) => ({ ...prev, name: e.target.value }))
          }
          className="bg-background border-border h-10"
        />
      </div>
      <div className="space-y-1.5">
        <Label>Descripción (Opcional)</Label>
        <Input
          value={catFormData.description}
          onChange={(e) =>
            setCatFormData((prev) => ({ ...prev, description: e.target.value }))
          }
          className="bg-background border-border h-10"
        />
      </div>
      <div className="flex justify-end gap-2.5 pt-4 border-t border-border">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setIsCatOpen(false)}
        >
          Cancelar
        </Button>
        <Button
          type="submit"
          size="sm"
          disabled={isSaving}
        >
          {isSaving ? (
            <Activity className="w-4 h-4 mr-1.5 animate-spin" />
          ) : (
            <Save className="w-4 h-4 mr-1.5" />
          )}
          Guardar Categoría
        </Button>
      </div>
    </form>
  );
}
