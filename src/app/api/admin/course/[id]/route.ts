import { NextRequest, NextResponse } from "next/server";

import { requireAdmin, handleAuthError } from "@/lib/auth/session";
import {
  getAdminModule,
  updateModule,
  deleteModule,
  getModuleProgressCount,
  toggleModulePublish,
} from "@/lib/admin/course";

/**
 * GET /api/admin/course/[id]
 * Get full module detail for admin editing, including resources.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin();
  } catch (error) {
    const authResponse = handleAuthError(error);
    if (authResponse) return authResponse;
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }

  const { id } = await params;

  const result = await getAdminModule(id);
  if (!result) {
    return NextResponse.json({ error: "Module not found" }, { status: 404 });
  }

  // Include progress count for cascade delete confirmation
  const progressCount = await getModuleProgressCount(id);

  return NextResponse.json({
    module: result.module,
    resources: result.resources,
    progressCount,
  });
}

/**
 * PATCH /api/admin/course/[id]
 * Update module fields or toggle publish.
 * Body: { action?: "togglePublish", ...updateFields }
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin();
  } catch (error) {
    const authResponse = handleAuthError(error);
    if (authResponse) return authResponse;
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }

  const { id } = await params;

  let body: {
    action?: string;
    title?: string;
    description?: string | null;
    phase?: string;
    unlockDayOffset?: number;
    contentBody?: string | null;
    videoEmbedCode?: string | null;
    isPublished?: boolean;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400 },
    );
  }

  try {
    if (body.action === "togglePublish") {
      const toggled = await toggleModulePublish(id);
      return NextResponse.json({ module: toggled });
    }

    if (body.phase && !["prepare", "reboot"].includes(body.phase)) {
      return NextResponse.json(
        { error: "phase must be 'prepare' or 'reboot'" },
        { status: 400 },
      );
    }

    if (
      body.unlockDayOffset !== undefined &&
      (typeof body.unlockDayOffset !== "number" || body.unlockDayOffset < 0)
    ) {
      return NextResponse.json(
        { error: "unlockDayOffset must be a non-negative number" },
        { status: 400 },
      );
    }

    const updated = await updateModule(id, {
      title: body.title,
      description: body.description,
      phase: body.phase as "prepare" | "reboot" | undefined,
      unlockDayOffset: body.unlockDayOffset,
      contentBody: body.contentBody,
      videoEmbedCode: body.videoEmbedCode,
      isPublished: body.isPublished,
    });

    return NextResponse.json({ module: updated });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    const status = message === "Module not found" ? 404 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}

/**
 * DELETE /api/admin/course/[id]
 * Delete a course module. Query param ?confirm=true required if there is user progress.
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin();
  } catch (error) {
    const authResponse = handleAuthError(error);
    if (authResponse) return authResponse;
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }

  const { id } = await params;
  const { searchParams } = new URL(request.url);
  const confirm = searchParams.get("confirm") === "true";

  // Check for user progress
  const progressCount = await getModuleProgressCount(id);

  if (progressCount > 0 && !confirm) {
    return NextResponse.json(
      {
        error: "Module has user progress",
        progressCount,
        message: `${progressCount} user(s) have progress on this module. Pass ?confirm=true to delete.`,
      },
      { status: 409 },
    );
  }

  try {
    const result = await deleteModule(id);
    return NextResponse.json({
      deleted: result.deleted,
      progressDeleted: result.progressCount,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    const status = message === "Module not found" ? 404 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
