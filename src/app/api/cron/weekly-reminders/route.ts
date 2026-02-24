import { NextRequest, NextResponse } from "next/server";

import { verifyCronSecret } from "@/lib/cron/auth";
import { sendWeeklyReminders } from "@/lib/cron/weekly-reminders";

/**
 * GET /api/cron/weekly-reminders
 * Cron: Every Monday at 8AM UTC
 * Sends weekly tracking reminders to active users who haven't logged this week.
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  const authError = verifyCronSecret(request);
  if (authError) return authError;

  try {
    const result = await sendWeeklyReminders();

    console.log(
      `[cron:weekly-reminders] Sent: ${result.sent}, Skipped: ${result.skipped}, Errors: ${result.errors}`,
    );

    return NextResponse.json({
      ok: true,
      ...result,
    });
  } catch (err) {
    console.error("[cron:weekly-reminders] Unexpected error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
