"use client";

import React, { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { isValidPpsn } from "@/lib/validator";

interface PpsnInputProps {
  value: string;
  onChange: (value: string) => void;
  onClose: () => void;
}

export default function PpsnInput({ value, onChange, onClose }: PpsnInputProps) {
  const [digits, setDigits] = useState("");
  const [letters, setLetters] = useState("");

  useEffect(() => {
    // Parse existing value
    const match = value.match(/^(\d+)([A-Za-z]*)$/);
    if (match) {
      setDigits(match[1]);
      setLetters(match[2].toUpperCase());
    }
  }, [value]);

  const combined = digits + letters;
  const valid = isValidPpsn(combined);

  const handleSave = () => {
    if (valid) {
      onChange(combined);
      onClose();
    }
  };

  return (
    <div className="absolute z-50 mt-1 rounded-lg border bg-card p-4 shadow-lg min-w-[280px]">
      <p className="text-xs font-medium text-muted-foreground mb-2">
        Enter PPSN: [digits][check characters]
      </p>
      <div className="flex items-center gap-1">
        <input
          type="text"
          maxLength={8}
          value={digits}
          onChange={(e) => setDigits(e.target.value.replace(/\D/g, ""))}
          placeholder="0000000"
          className={cn(
            "w-24 rounded border px-2 py-1 text-sm font-mono bg-background",
            "focus:outline-none focus:ring-2 focus:ring-primary"
          )}
          autoFocus
        />
        <input
          type="text"
          maxLength={2}
          value={letters}
          onChange={(e) =>
            setLetters(e.target.value.replace(/[^A-Za-z]/g, "").toUpperCase())
          }
          placeholder="AA"
          className={cn(
            "w-12 rounded border px-2 py-1 text-sm font-mono bg-background",
            "focus:outline-none focus:ring-2 focus:ring-primary"
          )}
        />
      </div>
      <div className="mt-2 flex items-center justify-between">
        <span
          className={cn(
            "text-xs",
            valid ? "text-green-600" : "text-destructive"
          )}
        >
          {combined
            ? valid
              ? "Valid PPSN"
              : "Invalid format"
            : "Format: 7-8 digits + 1-2 letters"}
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-2 py-1 text-xs rounded border hover:bg-muted transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={!valid}
            className={cn(
              "px-2 py-1 text-xs rounded text-white transition-colors",
              valid
                ? "bg-primary hover:bg-primary/90"
                : "bg-muted-foreground/30 cursor-not-allowed"
            )}
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
