"use client";

import React from "react";
import { ERR_CATEGORIES, type ErrCategory } from "@/types";
import { formatCategory } from "@/lib/errSchema";
import { cn } from "@/lib/utils";

interface CategoryPickerProps {
  value: string;
  onChange: (value: ErrCategory) => void;
  onClose: () => void;
}

export default function CategoryPicker({
  value,
  onChange,
  onClose,
}: CategoryPickerProps) {
  return (
    <div className="absolute z-50 mt-1 rounded-lg border bg-card p-3 shadow-lg min-w-[280px]">
      <p className="text-xs font-medium text-muted-foreground mb-2">
        Select ERR Category:
      </p>
      <div className="space-y-1 max-h-[250px] overflow-y-auto">
        {ERR_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => {
              onChange(cat);
              onClose();
            }}
            className={cn(
              "w-full text-left px-3 py-2 text-sm rounded-md transition-colors",
              value.toUpperCase() === cat
                ? "bg-primary text-primary-foreground"
                : "hover:bg-muted"
            )}
          >
            {formatCategory(cat)}
          </button>
        ))}
      </div>
      <div className="mt-2 pt-2 border-t">
        <button
          type="button"
          onClick={onClose}
          className="w-full px-3 py-1.5 text-xs rounded border hover:bg-muted transition-colors"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
