"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface EmployerSetupProps {
  employerRegNumber: string;
  taxYear: number;
  onRegNumberChange: (value: string) => void;
  onTaxYearChange: (value: number) => void;
}

export default function EmployerSetup({
  employerRegNumber,
  taxYear,
  onRegNumberChange,
  onTaxYearChange,
}: EmployerSetupProps) {
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 5 }, (_, i) => currentYear - i);

  return (
    <div className="w-full max-w-lg mx-auto">
      <div className="rounded-xl border bg-card shadow-sm p-6">
        <h3 className="text-lg font-semibold mb-1">Employer Details</h3>
        <p className="text-sm text-muted-foreground mb-6">
          These details will be included in the Revenue submission.
        </p>

        <div className="space-y-4">
          {/* Employer Registration Number */}
          <div>
            <label
              htmlFor="regNumber"
              className="block text-sm font-medium mb-1.5"
            >
              Employer Registration Number
            </label>
            <input
              id="regNumber"
              type="text"
              value={employerRegNumber}
              onChange={(e) => onRegNumberChange(e.target.value)}
              placeholder="e.g. 3531234T"
              className={cn(
                "w-full rounded-lg border px-3 py-2 text-sm bg-background",
                "focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent",
                "placeholder:text-muted-foreground/50"
              )}
            />
            <p className="mt-1 text-xs text-muted-foreground">
              Your Revenue employer registration number
            </p>
          </div>

          {/* Tax Year */}
          <div>
            <label
              htmlFor="taxYear"
              className="block text-sm font-medium mb-1.5"
            >
              Tax Year
            </label>
            <select
              id="taxYear"
              value={taxYear}
              onChange={(e) => onTaxYearChange(Number(e.target.value))}
              className={cn(
                "w-full rounded-lg border px-3 py-2 text-sm bg-background",
                "focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
              )}
            >
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </div>
  );
}
