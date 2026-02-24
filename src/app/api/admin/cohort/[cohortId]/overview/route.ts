import { NextResponse } from "next/server";

import { requireAdmin, handleAuthError } from "@/lib/auth";
import { getCohortOverview } from "@/lib/admin/cohort";

/**
 * GET /api/admin/cohort/:cohortId/overview
 * Returns cohort-level analytics: user count, average HEC, average compliance,
 * scenario distribution, engagement metrics, and alerts.
 * Admin only.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ cohortId: string }> },
) {
  try {
    await requireAdmin();
  } catch (error) {
    const authResponse = handleAuthError(error);
    if (authResponse) return authResponse;
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }

  const { cohortId } = await params;

  if (!cohortId) {
    return NextResponse.json(
      { error: { code: "INVALID_INPUT", message: "cohortId is required" } },
      { status: 400 },
    );
  }

  try {
    const overview = await getCohortOverview(cohortId);
    return NextResponse.json(overview);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    if (message === "Cohort not found") {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message } },
        { status: 404 },
      );
    }
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Server error" } },
      { status: 500 },
    );
  }
}
