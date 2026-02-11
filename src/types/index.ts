// ─── ERR Revenue Enums ─────────────────────────────────────────
export const ERR_CATEGORIES = [
  "TRAVEL_VOUCHED",
  "TRAVEL_UNVOUCHED",
  "SUBSISTENCE_VOUCHED",
  "SUBSISTENCE_UNVOUCHED",
  "SITE_BASED_EMPLOYEES",
  "EMERGENCY_TRAVEL",
  "EATING_ON_SITE",
  "SMALL_BENEFIT_EXEMPTION",
  "REMOTE_WORKING_DAILY_ALLOWANCE",
] as const;

export type ErrCategory = (typeof ERR_CATEGORIES)[number];

// ─── ERR Schema fields that columns can map to ────────────────
export const ERR_SCHEMA_FIELDS = [
  "employeePpsn",
  "employmentID",
  "firstName",
  "familyName",
  "fullName",
  "payDate",
  "category",
  "amount",
] as const;

export type ErrSchemaField = (typeof ERR_SCHEMA_FIELDS)[number];

// Friendly labels for schema fields (used in the mapper UI)
export const ERR_FIELD_LABELS: Record<ErrSchemaField, string> = {
  employeePpsn: "Employee PPSN",
  employmentID: "Employment ID",
  firstName: "First Name",
  familyName: "Family Name",
  fullName: "Full Name (First + Last)",
  payDate: "Pay Date",
  category: "Category",
  amount: "Amount",
};

// ─── Column Mapping ────────────────────────────────────────────
export interface ColumnMapping {
  /** Original header text from the uploaded file */
  sourceHeader: string;
  /** Column index in the original file */
  sourceIndex: number;
  /** The ERR schema field this column maps to, or null if unmapped */
  targetField: ErrSchemaField | null;
  /** Similarity confidence 0–1 */
  confidence: number;
}

// ─── Parsed Row from spreadsheet ──────────────────────────────
export interface ParsedRow {
  /** Unique row identifier */
  id: string;
  /** Original row values keyed by column index */
  rawValues: Record<number, string>;
  /** Mapped values keyed by ErrSchemaField */
  mappedValues: Partial<Record<ErrSchemaField, string>>;
}

// ─── Validation ────────────────────────────────────────────────
export type ValidationSeverity = "error" | "warning";

export interface CellValidationError {
  field: ErrSchemaField;
  message: string;
  severity: ValidationSeverity;
}

export interface RowValidationResult {
  rowId: string;
  errors: CellValidationError[];
  isValid: boolean;
}

// ─── Revenue JSON Payload ──────────────────────────────────────
export interface ErrEmployeeId {
  employeePpsn: string;
  employmentID: string;
}

export interface ErrName {
  firstName: string;
  familyName: string;
}

export interface ErrExpenseItem {
  category: ErrCategory;
  amount: number;
}

export interface ErrSubmissionLine {
  lineItemID: string;
  employeeID: ErrEmployeeId;
  name: ErrName;
  payDate: string;
  travelAndSubsistence: ErrExpenseItem[];
}

export interface ErrSubmissionPayload {
  employerRegistrationNumber: string;
  taxYear: number;
  expenseBenefitSubmissions: ErrSubmissionLine[];
}

// ─── Submission Result ─────────────────────────────────────────
export interface SubmissionResponse {
  submissionID: string;
  status: "accepted" | "rejected" | "error";
  timestamp: string;
  errors?: string[];
}

// ─── Audit Log Entry ───────────────────────────────────────────
export interface AuditLogEntry {
  id: string;
  submissionID: string;
  timestamp: string;
  employerRegNumber: string;
  taxYear: number;
  employeeCount: number;
  totalAmount: number;
  status: string;
}

// ─── Wizard Steps ──────────────────────────────────────────────
export type WizardStep = "upload" | "map" | "fix" | "sign" | "submit";

export const WIZARD_STEPS: { key: WizardStep; label: string }[] = [
  { key: "upload", label: "Upload" },
  { key: "map", label: "Map Columns" },
  { key: "fix", label: "Fix Data" },
  { key: "sign", label: "Sign" },
  { key: "submit", label: "Submit" },
];

// ─── App State ─────────────────────────────────────────────────
export interface UploadedFile {
  name: string;
  /** Raw headers extracted from the file */
  headers: string[];
  /** Parsed rows */
  rows: ParsedRow[];
  /** Column mappings */
  mappings: ColumnMapping[];
}

export interface AppState {
  step: WizardStep;
  files: UploadedFile[];
  /** All rows merged from all files, after mapping */
  allRows: ParsedRow[];
  /** Validation results indexed by row id */
  validationResults: Record<string, RowValidationResult>;
  /** Employer details */
  employerRegNumber: string;
  taxYear: number;
  /** Certificate state */
  hasCertificate: boolean;
  certPassword: string;
  /** Submission */
  submissionResult: SubmissionResponse | null;
  isSubmitting: boolean;
}
