import { compareTwoStrings } from "string-similarity";
import {
  ERR_SCHEMA_FIELDS,
  ERR_FIELD_LABELS,
  type ErrSchemaField,
  type ColumnMapping,
} from "@/types";

/**
 * Known aliases that map common header names to schema fields.
 * These are checked before fuzzy matching for better accuracy.
 */
const HEADER_ALIASES: Record<string, ErrSchemaField> = {
  // PPSN
  ppsn: "employeePpsn",
  "pps number": "employeePpsn",
  "pps no": "employeePpsn",
  "tax id": "employeePpsn",
  "tax number": "employeePpsn",
  "employee ppsn": "employeePpsn",
  id: "employeePpsn",
  "rsi number": "employeePpsn",

  // Employment ID
  "employment id": "employmentID",
  "employment number": "employmentID",
  "payroll id": "employmentID",
  "payroll number": "employmentID",
  "emp id": "employmentID",

  // Name fields
  "first name": "firstName",
  "given name": "firstName",
  forename: "firstName",
  "last name": "familyName",
  surname: "familyName",
  "family name": "familyName",
  name: "fullName",
  "full name": "fullName",
  "employee name": "fullName",
  employee: "fullName",

  // Date
  date: "payDate",
  "pay date": "payDate",
  "payment date": "payDate",
  "expense date": "payDate",

  // Category
  category: "category",
  type: "category",
  "expense type": "category",
  description: "category",

  // Amount
  amount: "amount",
  value: "amount",
  total: "amount",
  cost: "amount",
  sum: "amount",
  "expense amount": "amount",
};

const MIN_CONFIDENCE = 0.35;

/**
 * Map file headers to ERR schema fields using a combination of
 * exact alias matching and fuzzy string similarity.
 */
export function mapHeaders(headers: string[]): ColumnMapping[] {
  const usedFields = new Set<ErrSchemaField>();
  const mappings: ColumnMapping[] = [];

  // First pass: exact alias matching
  for (let i = 0; i < headers.length; i++) {
    const header = headers[i];
    const normalized = header.toLowerCase().trim();

    if (HEADER_ALIASES[normalized] && !usedFields.has(HEADER_ALIASES[normalized])) {
      const field = HEADER_ALIASES[normalized];
      usedFields.add(field);
      mappings.push({
        sourceHeader: header,
        sourceIndex: i,
        targetField: field,
        confidence: 1.0,
      });
    } else {
      // Placeholder — will be resolved in second pass
      mappings.push({
        sourceHeader: header,
        sourceIndex: i,
        targetField: null,
        confidence: 0,
      });
    }
  }

  // Second pass: fuzzy matching for unmapped columns
  for (const mapping of mappings) {
    if (mapping.targetField !== null) continue;

    let bestField: ErrSchemaField | null = null;
    let bestScore = 0;

    for (const field of ERR_SCHEMA_FIELDS) {
      if (usedFields.has(field)) continue;

      const label = ERR_FIELD_LABELS[field].toLowerCase();
      const headerLower = mapping.sourceHeader.toLowerCase();

      // Compare against the field label
      const labelScore = compareTwoStrings(headerLower, label);
      // Compare against the raw field name
      const fieldScore = compareTwoStrings(headerLower, field.toLowerCase());
      const score = Math.max(labelScore, fieldScore);

      if (score > bestScore) {
        bestScore = score;
        bestField = field;
      }
    }

    if (bestField && bestScore >= MIN_CONFIDENCE) {
      mapping.targetField = bestField;
      mapping.confidence = bestScore;
      usedFields.add(bestField);
    }
  }

  return mappings;
}

/**
 * Apply mappings to raw rows, producing mappedValues.
 */
export function applyMappings(
  rows: { id: string; rawValues: Record<number, string> }[],
  mappings: ColumnMapping[]
): { id: string; rawValues: Record<number, string>; mappedValues: Partial<Record<ErrSchemaField, string>> }[] {
  return rows.map((row) => {
    const mappedValues: Partial<Record<ErrSchemaField, string>> = {};
    for (const mapping of mappings) {
      if (mapping.targetField) {
        mappedValues[mapping.targetField] = row.rawValues[mapping.sourceIndex] ?? "";
      }
    }
    return { ...row, mappedValues };
  });
}
