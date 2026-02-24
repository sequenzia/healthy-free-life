import { NextRequest, NextResponse } from "next/server";

import { verifyCronSecret } from "@/lib/cron/auth";
import { sendInactiveAlerts } from "@/lib/cron/inactive-alerts";

/**
 * GET /api/cron/inactive-alerts
 * Cron: Daily at 6AM UTC
 * Alerts coaches about users who have been inactive for 7+ days.
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  const authError = verifyCronSecret(request);
  if (authError) return authError;

  try {
    const result = await sendInactiveAlerts();

    console.log(
      `[cron:inactive-alerts] Alerts: ${result.alerts}, Skipped: ${result.skipped}, Errors: ${result.errors}`,
    );

    return NextResponse.json({
      ok: true,
      ...result,
    });
  } catch (err) {
    console.error("[cron:inactive-alerts] Unexpected error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
