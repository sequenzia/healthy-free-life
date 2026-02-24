import { NextRequest, NextResponse } from "next/server";

import { requireAdmin, handleAuthError } from "@/lib/auth/session";
import { deleteResource } from "@/lib/admin/course";
import { getModuleResources, deleteFile } from "@/lib/resources";

/**
 * GET /api/admin/course/[id]/resources
 * List resources for a module.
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
  const resources = await getModuleResources(id);

  return NextResponse.json({ resources });
}

/**
 * DELETE /api/admin/course/[id]/resources
 * Delete a resource by resourceId query param.
 * Also deletes the file from blob storage.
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

  await params; // consume params

  const { searchParams } = new URL(request.url);
  const resourceId = searchParams.get("resourceId");

  if (!resourceId) {
    return NextResponse.json(
      { error: "resourceId query param is required" },
      { status: 400 },
    );
  }

  const deleted = await deleteResource(resourceId);

  if (!deleted) {
    return NextResponse.json(
      { error: "Resource not found" },
      { status: 404 },
    );
  }

  // Attempt to delete file from blob storage (non-blocking)
  try {
    await deleteFile(deleted.fileUrl);
  } catch {
    // File may already be deleted or URL invalid; don't fail the request
  }

  return NextResponse.json({ deleted });
}
