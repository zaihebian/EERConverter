"use client";

import React from "react";
import type { SubmissionResponse, ErrSubmissionPayload } from "@/types";
import { downloadReceiptPdf } from "@/lib/receiptPdf";
import { cn } from "@/lib/utils";

interface SubmissionResultProps {
  response: SubmissionResponse;
  payload: ErrSubmissionPayload;
  onNewSubmission: () => void;
}

export default function SubmissionResult({
  response,
  payload,
  onNewSubmission,
}: SubmissionResultProps) {
  const isSuccess = response.status === "accepted";

  return (
    <div className="w-full max-w-lg mx-auto">
      <div className="rounded-xl border bg-card shadow-sm p-8 text-center">
        {/* Status icon */}
        <div
          className={cn(
            "mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full",
            isSuccess
              ? "bg-green-100 dark:bg-green-900/30"
              : "bg-red-100 dark:bg-red-900/30"
          )}
        >
          {isSuccess ? (
            <svg
              className="h-8 w-8 text-green-600 dark:text-green-400"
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
              className="h-8 w-8 text-red-600 dark:text-red-400"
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

        {/* Title */}
        <h2 className="text-2xl font-bold mb-2">
          {isSuccess ? "Submission Accepted" : "Submission Failed"}
        </h2>

        {/* Submission ID */}
        {isSuccess && (
          <div className="mb-4">
            <p className="text-sm text-muted-foreground">Submission ID</p>
            <p className="text-lg font-mono font-bold text-primary mt-0.5">
              {response.submissionID}
            </p>
          </div>
        )}

        {/* Timestamp */}
        <p className="text-sm text-muted-foreground mb-6">
          {new Date(response.timestamp).toLocaleString()}
        </p>

        {/* Errors */}
        {response.errors && response.errors.length > 0 && (
          <div className="mb-6 rounded-lg border border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-950/20 p-4 text-left">
            <p className="text-sm font-medium text-red-700 dark:text-red-300 mb-2">
              Errors:
            </p>
            <ul className="text-sm text-red-600 dark:text-red-400 space-y-1">
              {response.errors.map((err, i) => (
                <li key={i}>- {err}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Summary */}
        {isSuccess && (
          <div className="mb-6 rounded-lg border bg-muted/30 p-4 text-left">
            <div className="grid grid-cols-2 gap-2 text-sm">
              <span className="text-muted-foreground">Employer:</span>
              <span className="font-medium">
                {payload.employerRegistrationNumber}
              </span>
              <span className="text-muted-foreground">Tax Year:</span>
              <span className="font-medium">{payload.taxYear}</span>
              <span className="text-muted-foreground">Employees Filed:</span>
              <span className="font-medium">
                {payload.expenseBenefitSubmissions.length}
              </span>
              <span className="text-muted-foreground">Total Amount:</span>
              <span className="font-medium">
                &euro;
                {payload.expenseBenefitSubmissions
                  .reduce(
                    (sum, sub) =>
                      sum +
                      sub.travelAndSubsistence.reduce(
                        (s, item) => s + item.amount,
                        0
                      ),
                    0
                  )
                  .toFixed(2)}
              </span>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex flex-col gap-3">
          {isSuccess && (
            <button
              type="button"
              onClick={() => downloadReceiptPdf(payload, response)}
              className="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
            >
              Download Receipt PDF
            </button>
          )}
          <button
            type="button"
            onClick={onNewSubmission}
            className={cn(
              "w-full rounded-lg px-4 py-2.5 text-sm font-medium transition-colors",
              isSuccess
                ? "border bg-background hover:bg-muted"
                : "bg-primary text-primary-foreground hover:bg-primary/90"
            )}
          >
            {isSuccess ? "New Submission" : "Try Again"}
          </button>
        </div>
      </div>
    </div>
  );
}
