import { NextResponse } from "next/server";

import {
  handleAuthError,
  requireAuth,
} from "@/lib/auth/session";
import { listModulesWithStatus } from "@/lib/course";

/**
 * GET /api/course/modules
 * List all modules with unlock status, grouped by phase.
 * Requires authentication.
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

  const isAdmin = session.user.role === "admin";
  const modules = await listModulesWithStatus(session.user.id, isAdmin);

  // Group by phase
  const prepare = modules.filter((m) => m.phase === "prepare");
  const reboot = modules.filter((m) => m.phase === "reboot");

  return NextResponse.json({
    modules,
    grouped: {
      prepare,
      reboot,
    },
  });
}
