import { NextResponse } from "next/server";

import {
  handleAuthError,
  requireAuth,
} from "@/lib/auth/session";
import {
  getModuleById,
  getUserEnrolledAt,
  isModuleUnlocked,
  markModuleComplete,
  getUnlockDate,
} from "@/lib/course";

/**
 * POST /api/course/modules/[id]/progress
 * Mark a module as completed.
 * Requires authentication. Module must be unlocked.
 */
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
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

  const { id } = await params;

  if (!id) {
    return NextResponse.json(
      { error: "Module ID is required" },
      { status: 400 },
    );
  }

  // Check module exists
  const module = await getModuleById(id);

  if (!module) {
    return NextResponse.json(
      { error: "Module not found" },
      { status: 404 },
    );
  }

  // Hide unpublished modules from non-admin users
  const isAdmin = session.user.role === "admin";
  if (!module.isPublished && !isAdmin) {
    return NextResponse.json(
      { error: "Module not found" },
      { status: 404 },
    );
  }

  // Check unlock status
  const enrolledAt = await getUserEnrolledAt(session.user.id);
  const unlocked = isModuleUnlocked(enrolledAt, module.unlockDayOffset);
  const unlockDate = getUnlockDate(enrolledAt, module.unlockDayOffset);

  if (!unlocked && !isAdmin) {
    return NextResponse.json(
      {
        error: "Module is locked",
        unlockDate: unlockDate?.toISOString() ?? null,
      },
      { status: 403 },
    );
  }

  await markModuleComplete(session.user.id, id);

  return NextResponse.json({ success: true });
}
