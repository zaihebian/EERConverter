import { jsPDF } from "jspdf";
import type { ErrSubmissionPayload, SubmissionResponse } from "@/types";

/**
 * Generate a receipt PDF for a successful ERR submission.
 * Returns a Blob that can be downloaded.
 */
export function generateReceiptPdf(
  payload: ErrSubmissionPayload,
  response: SubmissionResponse
): Blob {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = 20;

  // Title
  doc.setFontSize(20);
  doc.setFont("helvetica", "bold");
  doc.text("ERR Submission Receipt", pageWidth / 2, y, { align: "center" });
  y += 15;

  // Divider
  doc.setDrawColor(200, 200, 200);
  doc.line(20, y, pageWidth - 20, y);
  y += 10;

  // Submission details
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.text("Submission Details", 20, y);
  y += 8;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);

  const details = [
    ["Submission ID:", response.submissionID],
    ["Status:", response.status.toUpperCase()],
    ["Timestamp:", new Date(response.timestamp).toLocaleString()],
    ["Employer Reg No:", payload.employerRegistrationNumber],
    ["Tax Year:", String(payload.taxYear)],
    ["Employees Filed:", String(payload.expenseBenefitSubmissions.length)],
  ];

  for (const [label, value] of details) {
    doc.setFont("helvetica", "bold");
    doc.text(label, 25, y);
    doc.setFont("helvetica", "normal");
    doc.text(value, 85, y);
    y += 7;
  }

  y += 5;
  doc.setDrawColor(200, 200, 200);
  doc.line(20, y, pageWidth - 20, y);
  y += 10;

  // Employee list
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.text("Employees Included", 20, y);
  y += 8;

  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");

  // Table header
  doc.setFont("helvetica", "bold");
  doc.text("PPSN", 25, y);
  doc.text("Name", 70, y);
  doc.text("Date", 120, y);
  doc.text("Amount", 155, y);
  y += 6;
  doc.setFont("helvetica", "normal");

  for (const sub of payload.expenseBenefitSubmissions) {
    if (y > 270) {
      doc.addPage();
      y = 20;
    }
    doc.text(sub.employeeID.employeePpsn, 25, y);
    doc.text(`${sub.name.firstName} ${sub.name.familyName}`, 70, y);
    doc.text(sub.payDate, 120, y);
    const total = sub.travelAndSubsistence.reduce(
      (sum, item) => sum + item.amount,
      0
    );
    doc.text(`€${total.toFixed(2)}`, 155, y);
    y += 6;
  }

  // Total
  y += 5;
  const grandTotal = payload.expenseBenefitSubmissions.reduce(
    (sum, sub) =>
      sum +
      sub.travelAndSubsistence.reduce((s, item) => s + item.amount, 0),
    0
  );
  doc.setFont("helvetica", "bold");
  doc.text(`Total: €${grandTotal.toFixed(2)}`, 155, y);

  // Footer
  y = doc.internal.pageSize.getHeight() - 15;
  doc.setFontSize(8);
  doc.setFont("helvetica", "italic");
  doc.text(
    "This receipt was generated locally by ERR Converter. Keep for your records.",
    pageWidth / 2,
    y,
    { align: "center" }
  );

  return doc.output("blob");
}

/**
 * Download the receipt PDF.
 */
export function downloadReceiptPdf(
  payload: ErrSubmissionPayload,
  response: SubmissionResponse
): void {
  const blob = generateReceiptPdf(payload, response);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `ERR_Receipt_${response.submissionID}.pdf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
