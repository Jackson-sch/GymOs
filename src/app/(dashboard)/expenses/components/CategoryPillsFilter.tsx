"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface CategoryPillsFilterProps {
  categories: any[];
  selected: string;
  onSelect: (id: string) => void;
}

export function CategoryPillsFilter({
  categories,
  selected,
  onSelect,
}: CategoryPillsFilterProps) {
  if (categories.length === 0) return null;

  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-1 custom-scrollbar">
      <button
        type="button"
        onClick={() => onSelect("ALL")}
        className={cn(
          "px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors shrink-0 cursor-pointer",
          selected === "ALL"
            ? "bg-primary text-primary-foreground border-primary shadow-xs"
            : "bg-card text-muted-foreground border-border hover:bg-surface-2 hover:text-foreground",
        )}
      >
        Todas las Categorías
      </button>
      {categories.map((cat) => (
        <button
          type="button"
          key={cat.id}
          onClick={() => onSelect(cat.id)}
          className={cn(
            "px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors shrink-0 cursor-pointer",
            selected === cat.id
              ? "bg-primary text-primary-foreground border-primary shadow-xs"
              : "bg-card text-muted-foreground border-border hover:bg-surface-2 hover:text-foreground",
          )}
        >
          {cat.name}
        </button>
      ))}
    </div>
  );
}
