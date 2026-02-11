import type {
  ParsedRow,
  ErrSubmissionPayload,
  ErrSubmissionLine,
  ErrCategory,
} from "@/types";
import { normalizeDate, parseAmount } from "./validator";
import { matchCategory } from "./errSchema";

/**
 * Split a full name into first and family name.
 * Handles "John Doe", "M. O'Reilly", etc.
 */
function splitName(fullName: string): { firstName: string; familyName: string } {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 0) return { firstName: "", familyName: "" };
  if (parts.length === 1) return { firstName: parts[0], familyName: "" };
  return {
    firstName: parts[0],
    familyName: parts.slice(1).join(" "),
  };
}

/**
 * Resolve the ERR category for a row.
 * If the mapped value is already a valid enum, use it directly.
 * Otherwise, try to match via aliases.
 */
function resolveCategory(rawCategory: string): ErrCategory {
  const upper = rawCategory.trim().toUpperCase();
  const categories = [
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

  if ((categories as readonly string[]).includes(upper)) {
    return upper as ErrCategory;
  }

  const matched = matchCategory(rawCategory);
  if (matched) return matched;

  // Fallback — should have been caught by validation
  return "TRAVEL_UNVOUCHED";
}

/**
 * Build the Revenue ERR JSON payload from validated rows.
 */
export function buildPayload(
  rows: ParsedRow[],
  employerRegNumber: string,
  taxYear: number
): ErrSubmissionPayload {
  const submissions: ErrSubmissionLine[] = rows.map((row, index) => {
    const v = row.mappedValues;

    // Resolve name
    let firstName = v.firstName ?? "";
    let familyName = v.familyName ?? "";
    if (!firstName && !familyName && v.fullName) {
      const split = splitName(v.fullName);
      firstName = split.firstName;
      familyName = split.familyName;
    }

    // Resolve date
    const payDate = normalizeDate(v.payDate ?? "") ?? "";

    // Resolve amount
    const amount = parseAmount(v.amount ?? "") ?? 0;

    // Resolve category
    const category = resolveCategory(v.category ?? "");

    return {
      lineItemID: `row_${index + 1}_${row.id}`,
      employeeID: {
        employeePpsn: (v.employeePpsn ?? "").trim(),
        employmentID: (v.employmentID ?? "1").trim() || "1",
      },
      name: { firstName, familyName },
      payDate,
      travelAndSubsistence: [
        {
          category,
          amount,
        },
      ],
    };
  });

  return {
    employerRegistrationNumber: employerRegNumber,
    taxYear,
    expenseBenefitSubmissions: submissions,
  };
}
