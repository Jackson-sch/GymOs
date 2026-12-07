"use client";

import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Trash2, Calendar, Tag, CreditCard } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/formats";
import { ConfirmAction } from "@/components/shared/ConfirmAction";
import { deleteExpenseAction } from "@/lib/actions/expenses-actions";
import { toast } from "sonner";

interface ExpenseCardProps {
  expense: any;
  onDelete: (id: string) => void;
}

export function ExpenseCard({ expense, onDelete }: ExpenseCardProps) {
  return (
    <Card className="bg-card border-border hover:border-primary/40 overflow-hidden group rounded-xl shadow-xs transition-colors py-0 gap-0">
      <CardContent className="p-0">
        <div className="p-5 space-y-4">
          {/* Header */}
          <div className="flex justify-between items-start gap-2">
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-mono tabular-nums">
                <Calendar className="size-3.5" />
                {formatDate(new Date(expense.date))}
              </div>
              <h3 className="text-sm font-semibold text-foreground line-clamp-1 group-hover:text-primary transition-colors">
                {expense.description}
              </h3>
            </div>
            <ConfirmAction
              title="¿Eliminar gasto?"
              description={
                <>
                  Esta acción no se puede deshacer. El registro del gasto por{" "}
                  <span className="font-semibold text-foreground">
                    {formatCurrency(expense.amount)}
                  </span>{" "}
                  será borrado permanentemente.
                </>
              }
              onConfirm={async () => {
                const res = await deleteExpenseAction(expense.id);
                if (res.success) {
                  toast.success("Gasto eliminado");
                  onDelete(expense.id);
                } else {
                  toast.error(res.error || "Error al eliminar");
                }
              }}
            >
              <Button
                variant="ghost"
                size="icon"
                className="size-8 rounded-lg text-muted-foreground opacity-0 group-hover:opacity-100 hover:text-danger hover:bg-danger-subtle transition-opacity shrink-0"
                aria-label="Eliminar gasto"
              >
                <Trash2 className="size-4" />
              </Button>
            </ConfirmAction>
          </div>

          {/* Body */}
          <div className="flex items-center justify-between gap-2">
            <Badge
              variant="neutral"
              className="gap-1"
              style={{
                backgroundColor: expense.category?.color
                  ? `${expense.category.color}20`
                  : undefined,
                color: expense.category?.color,
              }}
            >
              <Tag className="size-3" />
              {expense.category?.name || "General"}
            </Badge>

            <div className="text-base font-mono tabular-nums font-semibold text-danger">
              {formatCurrency(expense.amount)}
            </div>
          </div>
        </div>

        {/* Footer/Reference */}
        {expense.reference && (
          <div className="px-5 py-2.5 bg-surface border-t border-border flex items-center gap-2">
            <CreditCard className="size-3.5 text-muted-foreground shrink-0" />
            <span className="text-xs text-muted-foreground font-mono truncate">
              Ref: {expense.reference}
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
