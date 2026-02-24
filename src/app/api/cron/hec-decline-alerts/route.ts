import { NextRequest, NextResponse } from "next/server";

import { verifyCronSecret } from "@/lib/cron/auth";
import { sendHecDeclineAlerts } from "@/lib/cron/hec-decline-alerts";

/**
 * GET /api/cron/hec-decline-alerts
 * Cron: Weekly (every Monday at 7AM UTC)
 * Alerts coaches about users with 3+ consecutive weeks of declining HEC scores.
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  const authError = verifyCronSecret(request);
  if (authError) return authError;

  try {
    const result = await sendHecDeclineAlerts();

    console.log(
      `[cron:hec-decline-alerts] Alerts: ${result.alerts}, Skipped: ${result.skipped}, Errors: ${result.errors}`,
    );

    return NextResponse.json({
      ok: true,
      ...result,
    });
  } catch (err) {
    console.error("[cron:hec-decline-alerts] Unexpected error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
