"use client";

import React, { useState } from "react";
import { cn } from "@/lib/utils";

interface DatePickerProps {
  value: string;
  onChange: (value: string) => void;
  onClose: () => void;
}

export default function DatePicker({ value, onChange, onClose }: DatePickerProps) {
  const [dateValue, setDateValue] = useState(value);

  const today = new Date().toISOString().split("T")[0];

  const handleSave = () => {
    if (dateValue && dateValue <= today) {
      onChange(dateValue);
      onClose();
    }
  };

  return (
    <div className="absolute z-50 mt-1 rounded-lg border bg-card p-4 shadow-lg min-w-[260px]">
      <p className="text-xs font-medium text-muted-foreground mb-2">
        Select a valid date (past or today):
      </p>
      <input
        type="date"
        value={dateValue}
        max={today}
        onChange={(e) => setDateValue(e.target.value)}
        className={cn(
          "w-full rounded border px-3 py-1.5 text-sm bg-background",
          "focus:outline-none focus:ring-2 focus:ring-primary"
        )}
        autoFocus
      />
      {dateValue > today && (
        <p className="text-xs text-destructive mt-1">
          Date cannot be in the future
        </p>
      )}
      <div className="mt-3 flex justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          className="px-3 py-1.5 text-xs rounded border hover:bg-muted transition-colors"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={handleSave}
          disabled={!dateValue || dateValue > today}
          className={cn(
            "px-3 py-1.5 text-xs rounded text-white transition-colors",
            dateValue && dateValue <= today
              ? "bg-primary hover:bg-primary/90"
              : "bg-muted-foreground/30 cursor-not-allowed"
          )}
        >
          Save
        </button>
      </div>
    </div>
  );
}
