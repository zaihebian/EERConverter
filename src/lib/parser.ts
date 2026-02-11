import * as XLSX from "xlsx";
import type { ParsedRow } from "@/types";

export interface ParseResult {
  fileName: string;
  headers: string[];
  rows: ParsedRow[];
}

/**
 * Parse a File (xlsx, csv, xls) and return headers + rows.
 */
export async function parseFile(file: File): Promise<ParseResult> {
  const data = await file.arrayBuffer();
  const workbook = XLSX.read(data, { type: "array", cellDates: true });

  // Use the first sheet
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) {
    throw new Error(`No sheets found in file: ${file.name}`);
  }

  const sheet = workbook.Sheets[sheetName];
  const jsonData = XLSX.utils.sheet_to_json(sheet, {
    header: 1,
    raw: false,
    dateNF: "yyyy-mm-dd",
  }) as unknown[][];

  if (jsonData.length === 0) {
    throw new Error(`File "${file.name}" appears to be empty.`);
  }

  // First row = headers
  const rawHeaders = jsonData[0] as unknown[];
  const headers: string[] = rawHeaders.map((h) =>
    h != null ? String(h).trim() : ""
  );

  // Remaining rows = data
  const rows: ParsedRow[] = [];
  for (let i = 1; i < jsonData.length; i++) {
    const rawRow = jsonData[i] as unknown[];
    // Skip completely empty rows
    if (!rawRow || rawRow.every((cell) => cell == null || String(cell).trim() === "")) {
      continue;
    }

    const rawValues: Record<number, string> = {};
    for (let col = 0; col < headers.length; col++) {
      const val = rawRow[col];
      rawValues[col] = val != null ? String(val).trim() : "";
    }

    rows.push({
      id: `${file.name}_row_${i}`,
      rawValues,
      mappedValues: {},
    });
  }

  return {
    fileName: file.name,
    headers,
    rows,
  };
}

/**
 * Parse multiple files at once.
 */
export async function parseFiles(files: File[]): Promise<ParseResult[]> {
  return Promise.all(files.map(parseFile));
}
