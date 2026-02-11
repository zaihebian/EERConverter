import localforage from "localforage";
import type { ColumnMapping } from "@/types";

const STORE_KEY_PREFIX = "eer_mapping_";

// Initialize a dedicated localforage instance for mappings
const mappingStore = localforage.createInstance({
  name: "eer-converter",
  storeName: "column_mappings",
});

/**
 * Generate a fingerprint for a file source based on its headers.
 * This allows us to recognize the same type of file even with a different name.
 */
function getFingerprint(headers: string[]): string {
  return headers
    .map((h) => h.toLowerCase().trim())
    .sort()
    .join("|");
}

/**
 * Save column mappings for a file source.
 */
export async function saveMappings(
  headers: string[],
  mappings: ColumnMapping[]
): Promise<void> {
  const fp = getFingerprint(headers);
  await mappingStore.setItem(`${STORE_KEY_PREFIX}${fp}`, mappings);
}

/**
 * Load previously saved mappings for a file source.
 * Returns null if no mappings were found.
 */
export async function loadMappings(
  headers: string[]
): Promise<ColumnMapping[] | null> {
  const fp = getFingerprint(headers);
  return mappingStore.getItem<ColumnMapping[]>(`${STORE_KEY_PREFIX}${fp}`);
}
