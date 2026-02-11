"use client";

import React, { useState, useMemo } from "react";
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
  type ColumnDef,
} from "@tanstack/react-table";
import type {
  ParsedRow,
  ErrSchemaField,
  RowValidationResult,
  ErrCategory,
} from "@/types";
import { ERR_FIELD_LABELS } from "@/types";
import { getFieldError, normalizeDate, isValidCategory } from "@/lib/validator";
import { matchCategory, formatCategory } from "@/lib/errSchema";
import { cn } from "@/lib/utils";
import PpsnInput from "./PpsnInput";
import CategoryPicker from "./CategoryPicker";
import DatePicker from "./DatePicker";

interface CorrectionGridProps {
  rows: ParsedRow[];
  validationResults: Record<string, RowValidationResult>;
  onCellEdit: (rowId: string, field: ErrSchemaField, value: string) => void;
  visibleFields: ErrSchemaField[];
}

// Fields that should be displayed in the grid
const EDITABLE_FIELDS: ErrSchemaField[] = [
  "employeePpsn",
  "firstName",
  "familyName",
  "fullName",
  "employmentID",
  "payDate",
  "category",
  "amount",
];

export default function CorrectionGrid({
  rows,
  validationResults,
  onCellEdit,
  visibleFields,
}: CorrectionGridProps) {
  const [activeEditor, setActiveEditor] = useState<{
    rowId: string;
    field: ErrSchemaField;
  } | null>(null);

  const fieldsToShow = useMemo(
    () => EDITABLE_FIELDS.filter((f) => visibleFields.includes(f)),
    [visibleFields]
  );

  const columns = useMemo<ColumnDef<ParsedRow>[]>(() => {
    const cols: ColumnDef<ParsedRow>[] = [
      // Row status column
      {
        id: "status",
        header: "",
        size: 40,
        cell: ({ row }) => {
          const result = validationResults[row.original.id];
          const isValid = result?.isValid ?? true;
          return (
            <div className="flex items-center justify-center">
              {isValid ? (
                <svg
                  className="h-5 w-5 text-green-500"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              ) : (
                <svg
                  className="h-5 w-5 text-destructive"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              )}
            </div>
          );
        },
      },
    ];

    // Data columns
    for (const field of fieldsToShow) {
      cols.push({
        id: field,
        header: ERR_FIELD_LABELS[field],
        cell: ({ row }) => {
          const rowData = row.original;
          const rawValue = rowData.mappedValues[field] ?? "";
          const error = getFieldError(validationResults, rowData.id, field);
          const isEditing =
            activeEditor?.rowId === rowData.id &&
            activeEditor?.field === field;

          // Display value — auto-correct some values for display
          let displayValue = rawValue;
          if (field === "payDate" && rawValue) {
            const normalized = normalizeDate(rawValue);
            if (normalized) displayValue = normalized;
          }
          if (field === "category" && rawValue && !isValidCategory(rawValue)) {
            const matched = matchCategory(rawValue);
            if (matched) {
              displayValue = `${rawValue} → ${formatCategory(matched)}`;
            }
          }

          return (
            <div className="relative">
              <div
                className={cn(
                  "px-2 py-1 text-sm cursor-pointer rounded transition-colors min-h-[28px]",
                  error
                    ? "bg-red-50 text-red-800 border border-red-200 dark:bg-red-950/30 dark:text-red-300 dark:border-red-800"
                    : "hover:bg-muted/50"
                )}
                onClick={() =>
                  setActiveEditor({ rowId: rowData.id, field })
                }
                title={error?.message}
              >
                {displayValue || (
                  <span className="text-muted-foreground/50 italic text-xs">
                    {error ? error.message : "Click to edit"}
                  </span>
                )}
              </div>

              {/* Inline editors */}
              {isEditing && field === "employeePpsn" && (
                <PpsnInput
                  value={rawValue}
                  onChange={(val) => {
                    onCellEdit(rowData.id, field, val);
                    setActiveEditor(null);
                  }}
                  onClose={() => setActiveEditor(null)}
                />
              )}
              {isEditing && field === "category" && (
                <CategoryPicker
                  value={rawValue}
                  onChange={(val: ErrCategory) => {
                    onCellEdit(rowData.id, field, val);
                    setActiveEditor(null);
                  }}
                  onClose={() => setActiveEditor(null)}
                />
              )}
              {isEditing && field === "payDate" && (
                <DatePicker
                  value={normalizeDate(rawValue) ?? ""}
                  onChange={(val) => {
                    onCellEdit(rowData.id, field, val);
                    setActiveEditor(null);
                  }}
                  onClose={() => setActiveEditor(null)}
                />
              )}
              {isEditing &&
                field !== "employeePpsn" &&
                field !== "category" &&
                field !== "payDate" && (
                  <div className="absolute z-50 mt-1">
                    <input
                      type="text"
                      defaultValue={rawValue}
                      autoFocus
                      className="rounded border px-2 py-1 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary"
                      onBlur={(e) => {
                        onCellEdit(rowData.id, field, e.target.value);
                        setActiveEditor(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          onCellEdit(
                            rowData.id,
                            field,
                            (e.target as HTMLInputElement).value
                          );
                          setActiveEditor(null);
                        }
                        if (e.key === "Escape") {
                          setActiveEditor(null);
                        }
                      }}
                    />
                  </div>
                )}
            </div>
          );
        },
      });
    }

    return cols;
  }, [fieldsToShow, validationResults, activeEditor, onCellEdit]);

  const table = useReactTable({
    data: rows,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  const totalErrors = Object.values(validationResults).reduce(
    (sum, r) => sum + r.errors.length,
    0
  );
  const validRows = Object.values(validationResults).filter(
    (r) => r.isValid
  ).length;

  return (
    <div className="w-full">
      {/* Summary bar */}
      <div className="flex items-center justify-between mb-4 px-1">
        <div className="flex items-center gap-4">
          <span className="text-sm text-muted-foreground">
            {rows.length} row{rows.length !== 1 ? "s" : ""}
          </span>
          <span className="text-sm text-green-600 font-medium">
            {validRows} valid
          </span>
          {totalErrors > 0 && (
            <span className="text-sm text-destructive font-medium">
              {totalErrors} error{totalErrors !== 1 ? "s" : ""}
            </span>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl border bg-card shadow-sm overflow-x-auto">
        <table className="w-full">
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id} className="border-b bg-muted/30">
                {headerGroup.headers.map((header) => (
                  <th
                    key={header.id}
                    className="px-3 py-2.5 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider"
                    style={{
                      width: header.getSize() !== 150 ? header.getSize() : undefined,
                    }}
                  >
                    {flexRender(
                      header.column.columnDef.header,
                      header.getContext()
                    )}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row) => (
              <tr
                key={row.id}
                className="border-b last:border-0 hover:bg-muted/20 transition-colors"
              >
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id} className="px-3 py-1.5">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
