import { ERR_CATEGORIES, type ErrCategory } from "@/types";

/**
 * Common human-readable aliases for each ERR category.
 * Used by the fuzzy mapper and category picker to translate
 * informal descriptions into proper Revenue enums.
 */
export const CATEGORY_ALIASES: Record<ErrCategory, string[]> = {
  TRAVEL_VOUCHED: [
    "travel vouched",
    "mileage vouched",
    "travel receipts",
    "transport receipts",
    "petrol receipted",
    "fuel vouched",
  ],
  TRAVEL_UNVOUCHED: [
    "travel unvouched",
    "travel",
    "mileage",
    "petrol",
    "petrol for site",
    "fuel",
    "car allowance",
    "transport",
    "driving",
  ],
  SUBSISTENCE_VOUCHED: [
    "subsistence vouched",
    "meals vouched",
    "food vouched",
    "lunch vouched",
    "lunch (vouched)",
    "dinner vouched",
    "subsistence receipts",
  ],
  SUBSISTENCE_UNVOUCHED: [
    "subsistence unvouched",
    "subsistence",
    "meals",
    "food",
    "lunch",
    "dinner",
    "food allowance",
  ],
  SITE_BASED_EMPLOYEES: [
    "site based",
    "site based employees",
    "site allowance",
    "site",
    "on site",
    "construction site",
  ],
  EMERGENCY_TRAVEL: [
    "emergency travel",
    "emergency",
    "emergency transport",
    "urgent travel",
  ],
  EATING_ON_SITE: [
    "eating on site",
    "canteen",
    "on site meals",
    "site meals",
    "on-site eating",
  ],
  SMALL_BENEFIT_EXEMPTION: [
    "small benefit",
    "small benefit exemption",
    "voucher",
    "gift card",
    "benefit",
    "gift voucher",
    "one4all",
  ],
  REMOTE_WORKING_DAILY_ALLOWANCE: [
    "remote working",
    "remote work",
    "wfh",
    "work from home",
    "home office",
    "remote allowance",
    "remote working daily allowance",
  ],
};

/**
 * Attempt to match a free-text category string to a Revenue ERR enum.
 * Returns the best match or null if no reasonable match is found.
 */
export function matchCategory(input: string): ErrCategory | null {
  const normalized = input.trim().toLowerCase();

  // Direct match
  const directMatch = ERR_CATEGORIES.find(
    (c) => c.toLowerCase() === normalized
  );
  if (directMatch) return directMatch;

  // Alias match
  for (const [category, aliases] of Object.entries(CATEGORY_ALIASES)) {
    for (const alias of aliases) {
      if (normalized.includes(alias) || alias.includes(normalized)) {
        return category as ErrCategory;
      }
    }
  }

  return null;
}

/**
 * Pretty-print a category enum for display.
 */
export function formatCategory(category: ErrCategory): string {
  return category
    .split("_")
    .map((w) => w.charAt(0) + w.slice(1).toLowerCase())
    .join(" ");
}
