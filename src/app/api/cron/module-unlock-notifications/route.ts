import { NextRequest, NextResponse } from "next/server";

import { verifyCronSecret } from "@/lib/cron/auth";
import { sendModuleUnlockNotifications } from "@/lib/cron/module-unlock-notifications";

/**
 * GET /api/cron/module-unlock-notifications
 * Cron: Daily at midnight UTC
 * Notifies users when new course modules become available.
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  const authError = verifyCronSecret(request);
  if (authError) return authError;

  try {
    const result = await sendModuleUnlockNotifications();

    console.log(
      `[cron:module-unlock] Sent: ${result.sent}, Skipped: ${result.skipped}, Errors: ${result.errors}`,
    );

    return NextResponse.json({
      ok: true,
      ...result,
    });
  } catch (err) {
    console.error("[cron:module-unlock] Unexpected error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
