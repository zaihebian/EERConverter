"use client";

import React, { useState, useCallback, useEffect } from "react";
import type {
  WizardStep,
  UploadedFile,
  ParsedRow,
  RowValidationResult,
  ErrSchemaField,
  ColumnMapping,
  SubmissionResponse,
  ErrSubmissionPayload,
} from "@/types";
import { parseFiles } from "@/lib/parser";
import { mapHeaders, applyMappings } from "@/lib/fuzzyMapper";
import { saveMappings, loadMappings } from "@/lib/sessionMemory";
import { validateAllRows } from "@/lib/validator";
import { matchCategory } from "@/lib/errSchema";
import { normalizeDate } from "@/lib/validator";
import { buildPayload } from "@/lib/jsonBuilder";
import {
  loadCertificate,
  decryptP12,
  buildSignedHeaders,
} from "@/lib/crypto";
import { createAuditEntry, saveAuditEntry } from "@/lib/auditLog";
import StepIndicator from "@/components/StepIndicator";
import FileDropZone from "@/components/FileDropZone";
import ColumnMapper from "@/components/ColumnMapper";
import CorrectionGrid from "@/components/CorrectionGrid";
import EmployerSetup from "@/components/EmployerSetup";
import CertificateManager from "@/components/CertificateManager";
import SubmissionResult from "@/components/SubmissionResult";

export default function Home() {
  // ─── Wizard State ──────────────────────────────────────────
  const [step, setStep] = useState<WizardStep>("upload");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ─── Upload & Mapping State ────────────────────────────────
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [currentFileIndex, setCurrentFileIndex] = useState(0);

  // ─── Rows & Validation State ───────────────────────────────
  const [allRows, setAllRows] = useState<ParsedRow[]>([]);
  const [validationResults, setValidationResults] = useState<
    Record<string, RowValidationResult>
  >({});
  const [visibleFields, setVisibleFields] = useState<ErrSchemaField[]>([]);

  // ─── Employer State ────────────────────────────────────────
  const [employerRegNumber, setEmployerRegNumber] = useState("");
  const [taxYear, setTaxYear] = useState(new Date().getFullYear());

  // ─── Certificate State ─────────────────────────────────────
  const [hasCert, setHasCert] = useState(false);
  const [certPassword, setCertPassword] = useState("");

  // ─── Submission State ──────────────────────────────────────
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionResult, setSubmissionResult] =
    useState<SubmissionResponse | null>(null);
  const [submissionPayload, setSubmissionPayload] =
    useState<ErrSubmissionPayload | null>(null);

  // ─── File Upload Handler ───────────────────────────────────
  const handleFilesSelected = useCallback(async (rawFiles: File[]) => {
    if (rawFiles.length === 0) return;
    setIsLoading(true);
    setError(null);
    try {
      const results = await parseFiles(rawFiles);
      const uploadedFiles: UploadedFile[] = [];

      for (const result of results) {
        // Check session memory for previously saved mappings
        const savedMappings = await loadMappings(result.headers);
        const mappings = savedMappings ?? mapHeaders(result.headers);

        uploadedFiles.push({
          name: result.fileName,
          headers: result.headers,
          rows: result.rows,
          mappings,
        });
      }

      setFiles(uploadedFiles);
      setCurrentFileIndex(0);
      setStep("map");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to parse files"
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  // ─── Mapping Change Handler ────────────────────────────────
  const handleMappingChange = useCallback(
    (colIndex: number, field: ErrSchemaField | null) => {
      setFiles((prev) => {
        const updated = [...prev];
        const file = { ...updated[currentFileIndex] };
        const mappings = [...file.mappings];

        // If assigning a field that's already used, clear the old one
        if (field) {
          for (let i = 0; i < mappings.length; i++) {
            if (mappings[i].targetField === field && i !== colIndex) {
              mappings[i] = { ...mappings[i], targetField: null, confidence: 0 };
            }
          }
        }

        mappings[colIndex] = {
          ...mappings[colIndex],
          targetField: field,
          confidence: field ? 1 : 0,
        };
        file.mappings = mappings;
        updated[currentFileIndex] = file;
        return updated;
      });
    },
    [currentFileIndex]
  );

  // ─── Confirm Mapping & Move to Fix ─────────────────────────
  const handleConfirmMapping = useCallback(async () => {
    // Save mappings for session memory
    for (const file of files) {
      await saveMappings(file.headers, file.mappings);
    }

    // Apply mappings to all rows
    let mergedRows: ParsedRow[] = [];
    const usedFields = new Set<ErrSchemaField>();

    for (const file of files) {
      const mapped = applyMappings(file.rows, file.mappings);
      mergedRows = [...mergedRows, ...mapped];
      for (const m of file.mappings) {
        if (m.targetField) usedFields.add(m.targetField);
      }
    }

    // Auto-correct: normalize dates and match categories
    mergedRows = mergedRows.map((row) => {
      const mv = { ...row.mappedValues };

      // Normalize dates
      if (mv.payDate) {
        const normalized = normalizeDate(mv.payDate);
        if (normalized) mv.payDate = normalized;
      }

      // Auto-match categories
      if (mv.category) {
        const matched = matchCategory(mv.category);
        if (matched) mv.category = matched;
      }

      // Split full name if needed
      if (mv.fullName && !mv.firstName && !mv.familyName) {
        const parts = mv.fullName.trim().split(/\s+/);
        if (parts.length >= 2) {
          mv.firstName = parts[0];
          mv.familyName = parts.slice(1).join(" ");
        }
      }

      return { ...row, mappedValues: mv };
    });

    setAllRows(mergedRows);
    setVisibleFields(Array.from(usedFields));
    setValidationResults(validateAllRows(mergedRows));
    setStep("fix");
  }, [files]);

  // ─── Cell Edit Handler ─────────────────────────────────────
  const handleCellEdit = useCallback(
    (rowId: string, field: ErrSchemaField, value: string) => {
      setAllRows((prev) =>
        prev.map((row) => {
          if (row.id !== rowId) return row;
          const updated = {
            ...row,
            mappedValues: { ...row.mappedValues, [field]: value },
          };
          return updated;
        })
      );
    },
    []
  );

  // Re-validate when rows change
  useEffect(() => {
    if (allRows.length > 0) {
      setValidationResults(validateAllRows(allRows));
    }
  }, [allRows]);

  // ─── Check if all rows are valid ──────────────────────────
  const allValid = Object.values(validationResults).every((r) => r.isValid);
  const hasRows = allRows.length > 0;

  // ─── Submit Handler ────────────────────────────────────────
  const handleSubmit = useCallback(async () => {
    if (!allValid || !employerRegNumber) return;

    setIsSubmitting(true);
    setError(null);

    try {
      const payload = buildPayload(allRows, employerRegNumber, taxYear);
      const jsonBody = JSON.stringify(payload);
      setSubmissionPayload(payload);

      // Build signed headers
      let headers: Record<string, string>;
      try {
        const certData = await loadCertificate();
        if (!certData) throw new Error("No certificate found");
        const { privateKey, certificate } = decryptP12(certData, certPassword);
        headers = buildSignedHeaders(jsonBody, privateKey, certificate);
      } catch (cryptoErr) {
        // In mock mode, we can proceed without valid crypto
        if (process.env.NEXT_PUBLIC_MOCK_MODE === "true") {
          headers = { "Content-Type": "application/json" };
        } else {
          throw new Error(
            `Certificate error: ${
              cryptoErr instanceof Error
                ? cryptoErr.message
                : "Failed to decrypt certificate"
            }`
          );
        }
      }

      // Send to API route
      const response = await fetch("/api/submit", {
        method: "POST",
        headers,
        body: jsonBody,
      });

      const result: SubmissionResponse = await response.json();
      setSubmissionResult(result);

      // Save audit log
      if (result.status === "accepted") {
        const entry = createAuditEntry(payload, result);
        await saveAuditEntry(entry);
      }

      setStep("submit");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Submission failed"
      );
    } finally {
      setIsSubmitting(false);
    }
  }, [allRows, allValid, employerRegNumber, taxYear, certPassword]);

  // ─── Reset for New Submission ──────────────────────────────
  const handleReset = useCallback(() => {
    setStep("upload");
    setFiles([]);
    setAllRows([]);
    setValidationResults({});
    setVisibleFields([]);
    setEmployerRegNumber("");
    setTaxYear(new Date().getFullYear());
    setCertPassword("");
    setSubmissionResult(null);
    setSubmissionPayload(null);
    setError(null);
  }, []);

  // ─── Navigation Helpers ────────────────────────────────────
  const canGoNext = (): boolean => {
    switch (step) {
      case "upload":
        return files.length > 0;
      case "map":
        return files.some((f) =>
          f.mappings.some((m) => m.targetField !== null)
        );
      case "fix":
        return allValid && hasRows;
      case "sign":
        return !!employerRegNumber && (hasCert || process.env.NEXT_PUBLIC_MOCK_MODE === "true");
      default:
        return false;
    }
  };

  const handleNext = async () => {
    switch (step) {
      case "upload":
        if (files.length > 0) setStep("map");
        break;
      case "map":
        await handleConfirmMapping();
        break;
      case "fix":
        setStep("sign");
        break;
      case "sign":
        await handleSubmit();
        break;
    }
  };

  const handleBack = () => {
    switch (step) {
      case "map":
        setStep("upload");
        break;
      case "fix":
        setStep("map");
        break;
      case "sign":
        setStep("fix");
        break;
    }
  };

  return (
    <main className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="mx-auto max-w-5xl px-6 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold tracking-tight">
              ERR Converter
            </h1>
            <p className="text-sm text-muted-foreground">
              Enhanced Reporting Requirements — Revenue Submission Tool
            </p>
          </div>
          {process.env.NEXT_PUBLIC_MOCK_MODE === "true" && (
            <span className="rounded-full bg-yellow-100 px-3 py-1 text-xs font-medium text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300">
              Mock Mode
            </span>
          )}
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-6 py-8">
        {/* Step Indicator */}
        <StepIndicator currentStep={step} />

        {/* Error Banner */}
        {error && (
          <div className="mb-6 rounded-lg border border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-950/20 px-4 py-3">
            <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
            <button
              type="button"
              onClick={() => setError(null)}
              className="mt-1 text-xs text-red-500 hover:text-red-700 underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Step Content */}
        <div className="mb-8">
          {/* STEP 1: Upload */}
          {step === "upload" && (
            <div>
              <div className="text-center mb-8">
                <h2 className="text-2xl font-bold">Upload Your Spreadsheets</h2>
                <p className="text-muted-foreground mt-1">
                  Drop one or more Excel or CSV files — any format works
                </p>
              </div>
              <FileDropZone
                onFilesSelected={handleFilesSelected}
                isLoading={isLoading}
              />
            </div>
          )}

          {/* STEP 2: Map Columns */}
          {step === "map" && files.length > 0 && (
            <div>
              <div className="text-center mb-8">
                <h2 className="text-2xl font-bold">Map Your Columns</h2>
                <p className="text-muted-foreground mt-1">
                  We&apos;ve guessed the mappings — review and adjust as needed
                </p>
              </div>

              {/* File tabs if multiple files */}
              {files.length > 1 && (
                <div className="flex gap-2 mb-6 justify-center">
                  {files.map((file, i) => (
                    <button
                      key={file.name}
                      type="button"
                      onClick={() => setCurrentFileIndex(i)}
                      className={`px-4 py-2 text-sm rounded-lg transition-colors ${
                        i === currentFileIndex
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted hover:bg-muted/80"
                      }`}
                    >
                      {file.name}
                    </button>
                  ))}
                </div>
              )}

              <ColumnMapper
                fileName={files[currentFileIndex].name}
                mappings={files[currentFileIndex].mappings}
                onMappingChange={handleMappingChange}
              />
            </div>
          )}

          {/* STEP 3: Fix Data */}
          {step === "fix" && (
            <div>
              <div className="text-center mb-8">
                <h2 className="text-2xl font-bold">Review & Fix Data</h2>
                <p className="text-muted-foreground mt-1">
                  Click any red cell to correct it — all rows must be valid to proceed
                </p>
              </div>
              <CorrectionGrid
                rows={allRows}
                validationResults={validationResults}
                onCellEdit={handleCellEdit}
                visibleFields={visibleFields}
              />
            </div>
          )}

          {/* STEP 4: Sign */}
          {step === "sign" && (
            <div>
              <div className="text-center mb-8">
                <h2 className="text-2xl font-bold">Sign & Submit</h2>
                <p className="text-muted-foreground mt-1">
                  Enter your employer details and certificate password
                </p>
              </div>
              <div className="space-y-6">
                <EmployerSetup
                  employerRegNumber={employerRegNumber}
                  taxYear={taxYear}
                  onRegNumberChange={setEmployerRegNumber}
                  onTaxYearChange={setTaxYear}
                />
                <CertificateManager
                  onCertReady={setHasCert}
                  password={certPassword}
                  onPasswordChange={setCertPassword}
                />
              </div>
            </div>
          )}

          {/* STEP 5: Result */}
          {step === "submit" && submissionResult && submissionPayload && (
            <SubmissionResult
              response={submissionResult}
              payload={submissionPayload}
              onNewSubmission={handleReset}
            />
          )}
        </div>

        {/* Navigation Buttons */}
        {step !== "submit" && (
          <div className="flex items-center justify-between border-t pt-6">
            <button
              type="button"
              onClick={handleBack}
              disabled={step === "upload"}
              className={`rounded-lg px-6 py-2.5 text-sm font-medium transition-colors ${
                step === "upload"
                  ? "text-muted-foreground/30 cursor-not-allowed"
                  : "border hover:bg-muted"
              }`}
            >
              Back
            </button>

            <button
              type="button"
              onClick={handleNext}
              disabled={!canGoNext() || isSubmitting}
              className={`rounded-lg px-8 py-2.5 text-sm font-medium transition-colors ${
                canGoNext() && !isSubmitting
                  ? "bg-primary text-primary-foreground hover:bg-primary/90"
                  : "bg-muted text-muted-foreground cursor-not-allowed"
              }`}
            >
              {isSubmitting ? (
                <span className="flex items-center gap-2">
                  <svg
                    className="h-4 w-4 animate-spin"
                    fill="none"
                    viewBox="0 0 24 24"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                    />
                  </svg>
                  Submitting...
                </span>
              ) : step === "sign" ? (
                "Submit to Revenue"
              ) : (
                "Continue"
              )}
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
