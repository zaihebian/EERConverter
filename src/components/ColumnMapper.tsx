"use client";

import React from "react";
import {
  ERR_SCHEMA_FIELDS,
  ERR_FIELD_LABELS,
  type ColumnMapping,
  type ErrSchemaField,
} from "@/types";
import { cn } from "@/lib/utils";

interface ColumnMapperProps {
  fileName: string;
  mappings: ColumnMapping[];
  onMappingChange: (index: number, field: ErrSchemaField | null) => void;
}

export default function ColumnMapper({
  fileName,
  mappings,
  onMappingChange,
}: ColumnMapperProps) {
  // Track which fields are already used
  const usedFields = new Set(
    mappings
      .filter((m) => m.targetField !== null)
      .map((m) => m.targetField as ErrSchemaField)
  );

  return (
    <div className="w-full max-w-3xl mx-auto">
      <div className="rounded-xl border bg-card shadow-sm">
        <div className="border-b px-6 py-4">
          <h3 className="text-lg font-semibold">Column Mapping</h3>
          <p className="text-sm text-muted-foreground mt-1">
            File: <span className="font-medium text-foreground">{fileName}</span>
            {" — "}Review and adjust how columns map to ERR fields
          </p>
        </div>

        <div className="divide-y">
          {mappings.map((mapping, index) => (
            <div
              key={index}
              className="flex items-center gap-4 px-6 py-3 hover:bg-muted/30 transition-colors"
            >
              {/* Source header */}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">
                  {mapping.sourceHeader || (
                    <span className="text-muted-foreground italic">
                      (empty column)
                    </span>
                  )}
                </p>
              </div>

              {/* Arrow */}
              <svg
                className="h-4 w-4 text-muted-foreground flex-shrink-0"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M14 5l7 7m0 0l-7 7m7-7H3"
                />
              </svg>

              {/* Target field dropdown */}
              <div className="flex-1">
                <select
                  className={cn(
                    "w-full rounded-md border px-3 py-1.5 text-sm bg-background transition-colors",
                    mapping.targetField
                      ? "border-primary/30 text-foreground"
                      : "border-muted-foreground/20 text-muted-foreground"
                  )}
                  value={mapping.targetField ?? ""}
                  onChange={(e) => {
                    const val = e.target.value;
                    onMappingChange(
                      index,
                      val ? (val as ErrSchemaField) : null
                    );
                  }}
                >
                  <option value="">— Skip this column —</option>
                  {ERR_SCHEMA_FIELDS.map((field) => (
                    <option
                      key={field}
                      value={field}
                      disabled={
                        usedFields.has(field) && mapping.targetField !== field
                      }
                    >
                      {ERR_FIELD_LABELS[field]}
                      {mapping.targetField === field && mapping.confidence < 1
                        ? ` (${Math.round(mapping.confidence * 100)}% match)`
                        : ""}
                    </option>
                  ))}
                </select>
              </div>

              {/* Confidence indicator */}
              <div className="w-16 flex-shrink-0 text-right">
                {mapping.targetField && (
                  <span
                    className={cn(
                      "inline-block rounded-full px-2 py-0.5 text-xs font-medium",
                      mapping.confidence >= 0.8
                        ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                        : mapping.confidence >= 0.5
                        ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400"
                        : "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                    )}
                  >
                    {Math.round(mapping.confidence * 100)}%
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
