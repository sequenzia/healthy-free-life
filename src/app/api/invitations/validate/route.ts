import { NextRequest, NextResponse } from "next/server";

import { validateInvitationToken } from "@/lib/invitations";

/**
 * GET /api/invitations/validate?token=xxx
 * Validates an invitation token and returns the invitation details if valid.
 * Public endpoint (no auth required -- user is not yet registered).
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get("token");

  if (!token) {
    return NextResponse.json(
      { valid: false, error: "Token is required" },
      { status: 400 },
    );
  }

  const result = await validateInvitationToken(token);

  if (!result.valid) {
    return NextResponse.json(
      {
        valid: false,
        error: result.reason,
      },
      { status: 200 },
    );
  }

  return NextResponse.json({
    valid: true,
    email: result.invitation?.email,
    expiresAt: result.invitation?.expiresAt,
  });
}
