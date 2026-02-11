import {
  ERR_CATEGORIES,
  type ErrSchemaField,
  type CellValidationError,
  type RowValidationResult,
  type ParsedRow,
} from "@/types";
import { matchCategory } from "./errSchema";

// ─── PPSN Validation ───────────────────────────────────────────
const PPSN_REGEX = /^[0-9]{7,8}[A-Wa-w]{1,2}$/;

export function isValidPpsn(value: string): boolean {
  return PPSN_REGEX.test(value.trim());
}

// ─── Date Validation ───────────────────────────────────────────

/**
 * Attempt to normalize a date string to YYYY-MM-DD.
 * Supports: DD/MM/YYYY, DD-MM-YYYY, DD-Mon-YY, DD-Mon-YYYY, YYYY-MM-DD, etc.
 * Returns the normalized string or null if unparseable.
 */
export function normalizeDate(value: string): string | null {
  if (!value || !value.trim()) return null;
  const trimmed = value.trim();

  // Already YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const d = new Date(trimmed + "T00:00:00");
    if (!isNaN(d.getTime())) return trimmed;
  }

  // DD/MM/YYYY or DD-MM-YYYY
  const dmy = trimmed.match(/^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{4})$/);
  if (dmy) {
    const day = dmy[1].padStart(2, "0");
    const month = dmy[2].padStart(2, "0");
    const year = dmy[3];
    return `${year}-${month}-${day}`;
  }

  // DD-Mon-YY or DD-Mon-YYYY (e.g., 16-Feb-26, 16-Feb-2026)
  const monthNames: Record<string, string> = {
    jan: "01", feb: "02", mar: "03", apr: "04",
    may: "05", jun: "06", jul: "07", aug: "08",
    sep: "09", oct: "10", nov: "11", dec: "12",
  };
  const dMonY = trimmed.match(/^(\d{1,2})[/\-.]([A-Za-z]{3})[/\-.](\d{2,4})$/);
  if (dMonY) {
    const day = dMonY[1].padStart(2, "0");
    const monthStr = dMonY[2].toLowerCase();
    let yearStr = dMonY[3];
    const month = monthNames[monthStr];
    if (month) {
      if (yearStr.length === 2) {
        // Assume 2000s for 2-digit years
        yearStr = "20" + yearStr;
      }
      return `${yearStr}-${month}-${day}`;
    }
  }

  // Fallback: try JS Date constructor
  const fallback = new Date(trimmed);
  if (!isNaN(fallback.getTime())) {
    const y = fallback.getFullYear();
    const m = String(fallback.getMonth() + 1).padStart(2, "0");
    const d = String(fallback.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  return null;
}

export function isDateInFuture(dateStr: string): boolean {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const d = new Date(dateStr + "T00:00:00");
  return d > today;
}

// ─── Amount Validation ─────────────────────────────────────────

export function parseAmount(value: string): number | null {
  // Remove currency symbols and whitespace
  const cleaned = value.replace(/[€$£,\s]/g, "").trim();
  const num = parseFloat(cleaned);
  if (isNaN(num)) return null;
  return Math.round(num * 100) / 100; // Round to 2 decimals
}

// ─── Category Validation ───────────────────────────────────────

export function isValidCategory(value: string): boolean {
  const upper = value.trim().toUpperCase();
  return (ERR_CATEGORIES as readonly string[]).includes(upper);
}

// ─── Row-level Validation ──────────────────────────────────────

export function validateRow(row: ParsedRow): RowValidationResult {
  const errors: CellValidationError[] = [];
  const v = row.mappedValues;

  // PPSN
  const ppsn = v.employeePpsn ?? "";
  if (!ppsn) {
    errors.push({ field: "employeePpsn", message: "PPSN is required", severity: "error" });
  } else if (!isValidPpsn(ppsn)) {
    errors.push({ field: "employeePpsn", message: "Invalid PPSN format", severity: "error" });
  }

  // Name — need either fullName or firstName+familyName
  const firstName = v.firstName ?? "";
  const familyName = v.familyName ?? "";
  const fullName = v.fullName ?? "";
  if (!fullName && !firstName && !familyName) {
    errors.push({ field: "fullName", message: "Name is required", severity: "error" });
  }

  // Date
  const dateRaw = v.payDate ?? "";
  if (!dateRaw) {
    errors.push({ field: "payDate", message: "Pay date is required", severity: "error" });
  } else {
    const normalized = normalizeDate(dateRaw);
    if (!normalized) {
      errors.push({ field: "payDate", message: "Cannot parse date", severity: "error" });
    } else if (isDateInFuture(normalized)) {
      errors.push({ field: "payDate", message: "Date is in the future", severity: "error" });
    }
  }

  // Category
  const category = v.category ?? "";
  if (!category) {
    errors.push({ field: "category", message: "Category is required", severity: "error" });
  } else if (!isValidCategory(category)) {
    // Try matching
    const matched = matchCategory(category);
    if (!matched) {
      errors.push({ field: "category", message: "Unknown category — select from list", severity: "error" });
    }
    // If matched, it's a warning (will be auto-corrected)
  }

  // Amount
  const amountRaw = v.amount ?? "";
  if (!amountRaw) {
    errors.push({ field: "amount", message: "Amount is required", severity: "error" });
  } else {
    const parsed = parseAmount(amountRaw);
    if (parsed === null) {
      errors.push({ field: "amount", message: "Invalid amount", severity: "error" });
    } else if (parsed <= 0) {
      errors.push({ field: "amount", message: "Amount must be positive", severity: "error" });
    }
  }

  return {
    rowId: row.id,
    errors,
    isValid: errors.length === 0,
  };
}

/**
 * Validate all rows and return results keyed by row id.
 */
export function validateAllRows(
  rows: ParsedRow[]
): Record<string, RowValidationResult> {
  const results: Record<string, RowValidationResult> = {};
  for (const row of rows) {
    results[row.id] = validateRow(row);
  }
  return results;
}

/**
 * Check if a specific field has an error for a given row.
 */
export function getFieldError(
  validationResults: Record<string, RowValidationResult>,
  rowId: string,
  field: ErrSchemaField
): CellValidationError | undefined {
  return validationResults[rowId]?.errors.find((e) => e.field === field);
}
