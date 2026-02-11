import { NextRequest, NextResponse } from "next/server";

const REVENUE_URL = "https://www.ros.ie/paye-employers/v1/rest/err";
const MOCK_MODE = process.env.NEXT_PUBLIC_MOCK_MODE === "true";

export async function POST(request: NextRequest) {
  try {
    const body = await request.text();
    const signatureHeader = request.headers.get("Signature") ?? "";
    const dateHeader = request.headers.get("Date") ?? "";
    const digestHeader = request.headers.get("Digest") ?? "";

    // ─── Mock Mode ───────────────────────────────────────────
    if (MOCK_MODE) {
      const mockId = `ERR-SUB-MOCK-${Date.now().toString(36).toUpperCase()}`;
      return NextResponse.json({
        submissionID: mockId,
        status: "accepted",
        timestamp: new Date().toISOString(),
      });
    }

    // ─── Production Mode: Forward to Revenue ─────────────────
    const response = await fetch(REVENUE_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Host: "ros.ie",
        Date: dateHeader,
        Digest: digestHeader,
        Signature: signatureHeader,
      },
      body,
    });

    const responseBody = await response.text();

    if (!response.ok) {
      return NextResponse.json(
        {
          submissionID: "",
          status: "error",
          timestamp: new Date().toISOString(),
          errors: [`Revenue API error (${response.status}): ${responseBody}`],
        },
        { status: response.status }
      );
    }

    // Try to parse Revenue's response
    try {
      const data = JSON.parse(responseBody);
      return NextResponse.json({
        submissionID: data.submissionID ?? data.id ?? "UNKNOWN",
        status: "accepted",
        timestamp: new Date().toISOString(),
        ...data,
      });
    } catch {
      return NextResponse.json({
        submissionID: "UNKNOWN",
        status: "accepted",
        timestamp: new Date().toISOString(),
        rawResponse: responseBody,
      });
    }
  } catch (error) {
    console.error("Submission error:", error);
    return NextResponse.json(
      {
        submissionID: "",
        status: "error",
        timestamp: new Date().toISOString(),
        errors: [
          error instanceof Error ? error.message : "Unknown error occurred",
        ],
      },
      { status: 500 }
    );
  }
}
