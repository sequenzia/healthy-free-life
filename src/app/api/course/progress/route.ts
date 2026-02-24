import { NextResponse } from "next/server";

import {
  handleAuthError,
  requireAuth,
} from "@/lib/auth/session";
import { getCourseProgress } from "@/lib/course";

/**
 * GET /api/course/progress
 * Get overall course progress for the authenticated user.
 * Returns total, viewed, completed, and completion percentage.
 */
export async function GET() {
  let session;
  try {
    session = await requireAuth();
  } catch (error) {
    const authResponse = handleAuthError(error);
    if (authResponse) return authResponse;
    return NextResponse.json(
      { error: "Authentication failed" },
      { status: 500 },
    );
  }

  const progress = await getCourseProgress(session.user.id);

  return NextResponse.json({ progress });
}
