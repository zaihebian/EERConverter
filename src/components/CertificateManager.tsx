"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  hasCertificateStored,
  storeCertificate,
  removeCertificate,
} from "@/lib/crypto";
import { cn } from "@/lib/utils";

interface CertificateManagerProps {
  onCertReady: (hasCert: boolean) => void;
  password: string;
  onPasswordChange: (password: string) => void;
}

export default function CertificateManager({
  onCertReady,
  password,
  onPasswordChange,
}: CertificateManagerProps) {
  const [hasStoredCert, setHasStoredCert] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [certFileName, setCertFileName] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    hasCertificateStored().then((has) => {
      setHasStoredCert(has);
      onCertReady(has);
      setIsLoading(false);
    });
  }, [onCertReady]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.endsWith(".p12") && !file.name.endsWith(".pfx")) {
      alert("Please select a .p12 or .pfx certificate file.");
      return;
    }

    const data = await file.arrayBuffer();
    await storeCertificate(data);
    setCertFileName(file.name);
    setHasStoredCert(true);
    onCertReady(true);
  };

  const handleRemoveCert = async () => {
    await removeCertificate();
    setHasStoredCert(false);
    setCertFileName(null);
    onCertReady(false);
  };

  if (isLoading) {
    return (
      <div className="w-full max-w-lg mx-auto flex items-center justify-center p-8">
        <div className="animate-spin h-5 w-5 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="w-full max-w-lg mx-auto">
      <div className="rounded-xl border bg-card shadow-sm p-6">
        <div className="flex items-center gap-3 mb-1">
          {/* Padlock icon */}
          <div
            className={cn(
              "rounded-full p-2",
              hasStoredCert ? "bg-green-100 dark:bg-green-900/30" : "bg-muted"
            )}
          >
            <svg
              className={cn(
                "h-5 w-5",
                hasStoredCert
                  ? "text-green-600 dark:text-green-400"
                  : "text-muted-foreground"
              )}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              {hasStoredCert ? (
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                />
              ) : (
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M8 11V7a4 4 0 118 0m-4 8v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z"
                />
              )}
            </svg>
          </div>
          <div>
            <h3 className="text-lg font-semibold">Digital Certificate</h3>
            <p className="text-sm text-muted-foreground">
              {hasStoredCert
                ? "Certificate stored securely in your browser"
                : "Upload your .p12 certificate to sign submissions"}
            </p>
          </div>
        </div>

        <div className="mt-5 space-y-4">
          {/* Certificate upload / status */}
          {hasStoredCert ? (
            <div className="flex items-center justify-between rounded-lg border border-green-200 bg-green-50 dark:border-green-800 dark:bg-green-950/20 px-4 py-3">
              <div className="flex items-center gap-2">
                <svg
                  className="h-4 w-4 text-green-600"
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
                <span className="text-sm font-medium text-green-700 dark:text-green-300">
                  {certFileName ?? "Certificate"} stored
                </span>
              </div>
              <button
                type="button"
                onClick={handleRemoveCert}
                className="text-xs text-muted-foreground hover:text-destructive transition-colors"
              >
                Remove
              </button>
            </div>
          ) : (
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".p12,.pfx"
                className="hidden"
                onChange={handleFileUpload}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className={cn(
                  "w-full rounded-lg border-2 border-dashed px-4 py-6 text-center transition-colors",
                  "hover:border-primary/50 hover:bg-muted/50"
                )}
              >
                <p className="text-sm font-medium">
                  Click to upload .p12 certificate
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Stored locally in your browser — never sent to any server
                </p>
              </button>
            </div>
          )}

          {/* Password field */}
          {hasStoredCert && (
            <div>
              <label
                htmlFor="certPassword"
                className="block text-sm font-medium mb-1.5"
              >
                Certificate Password
              </label>
              <div className="relative">
                <input
                  id="certPassword"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => onPasswordChange(e.target.value)}
                  placeholder="Enter your certificate password"
                  className={cn(
                    "w-full rounded-lg border px-3 py-2 pr-10 text-sm bg-background",
                    "focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent",
                    "placeholder:text-muted-foreground/50"
                  )}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <svg
                    className="h-4 w-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    {showPassword ? (
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"
                      />
                    ) : (
                      <>
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                        />
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                        />
                      </>
                    )}
                  </svg>
                </button>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Required each session — password is never stored
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
