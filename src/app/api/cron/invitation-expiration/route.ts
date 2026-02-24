import { NextRequest, NextResponse } from "next/server";

import { verifyCronSecret } from "@/lib/cron/auth";
import { expireInvitations } from "@/lib/cron/invitation-expiration";

/**
 * GET /api/cron/invitation-expiration
 * Cron: Daily at midnight UTC
 * Expires pending invitations that have passed their expiration date.
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  const authError = verifyCronSecret(request);
  if (authError) return authError;

  try {
    const result = await expireInvitations();

    console.log(
      `[cron:invitation-expiration] Expired: ${result.expired}, Errors: ${result.errors}`,
    );

    return NextResponse.json({
      ok: true,
      ...result,
    });
  } catch (err) {
    console.error("[cron:invitation-expiration] Unexpected error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
