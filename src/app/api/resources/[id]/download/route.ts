import { NextResponse } from "next/server";

import {
  handleAuthError,
  requireAuth,
} from "@/lib/auth/session";
import { getResourceById } from "@/lib/resources";

/**
 * GET /api/resources/[id]/download
 * Redirect to the resource file URL for download.
 * Requires authentication.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireAuth();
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
      { error: "Resource ID is required" },
      { status: 400 },
    );
  }

  const resource = await getResourceById(id);

  if (!resource) {
    return NextResponse.json(
      { error: "Resource not found" },
      { status: 404 },
    );
  }

  return NextResponse.redirect(resource.fileUrl);
}
