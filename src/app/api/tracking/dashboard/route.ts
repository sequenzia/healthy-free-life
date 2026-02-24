import { NextRequest, NextResponse } from "next/server";

import { handleAuthError, requireAuth } from "@/lib/auth/session";
import { getDashboardData } from "@/lib/tracking/dashboard";

/**
 * GET /api/tracking/dashboard
 * Retrieve aggregated dashboard data for the authenticated user.
 * Query params: ?weeks=N (default 12, min 1, max 52)
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  let session;
  try {
    session = await requireAuth();
  } catch (error) {
    const authResponse = handleAuthError(error);
    if (authResponse) return authResponse as NextResponse;
    return NextResponse.json(
      { error: "Authentication failed" },
      { status: 500 },
    );
  }

  const { searchParams } = new URL(request.url);
  const weeksParam = searchParams.get("weeks");

  if (weeksParam !== null) {
    const parsed = parseInt(weeksParam, 10);
    if (Number.isNaN(parsed) || parsed < 1) {
      return NextResponse.json(
        {
          error: {
            code: "INVALID_PARAMETER",
            message: "weeks must be a positive integer",
          },
        },
        { status: 400 },
      );
    }
  }

  const parsed = weeksParam !== null ? parseInt(weeksParam, 10) : NaN;
  const weeks = Math.min(
    Math.max(Number.isNaN(parsed) ? 12 : parsed, 1),
    52,
  );

  try {
    const dashboard = await getDashboardData(session.user.id, weeks);
    return NextResponse.json(dashboard);
  } catch {
    return NextResponse.json(
      { error: "Failed to retrieve dashboard data. Please try again." },
      { status: 500 },
    );
  }
}
