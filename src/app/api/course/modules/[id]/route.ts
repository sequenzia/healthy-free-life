import { NextResponse } from "next/server";

import {
  handleAuthError,
  requireAuth,
} from "@/lib/auth/session";
import {
  getModuleById,
  getModuleDetail,
  getUserEnrolledAt,
  getUnlockDate,
  isModuleUnlocked,
  recordModuleView,
} from "@/lib/course";

/**
 * GET /api/course/modules/[id]
 * Get module detail. Returns full content if unlocked, 403 if locked.
 * Requires authentication.
 */
export async function GET(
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
        module: {
          id: module.id,
          title: module.title,
          description: module.description,
          phase: module.phase,
          unlockDayOffset: module.unlockDayOffset,
        },
        unlockDate: unlockDate?.toISOString() ?? null,
      },
      { status: 403 },
    );
  }

  // Get full module detail
  const detail = await getModuleDetail(id, session.user.id);

  if (!detail) {
    return NextResponse.json(
      { error: "Module not found" },
      { status: 404 },
    );
  }

  // Record first view automatically
  await recordModuleView(session.user.id, id);

  return NextResponse.json({ module: detail });
}
