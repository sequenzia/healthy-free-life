import { NextResponse } from "next/server";

import {
  handleAuthError,
  requireAdmin,
} from "@/lib/auth/session";
import {
  createModuleResource,
  getNextSortOrder,
  validateFile,
  uploadFile,
  getFileTypeLabel,
} from "@/lib/resources";

/**
 * POST /api/admin/resources/upload
 * Upload a PDF or document file and create a ModuleResource record.
 * Requires admin role.
 *
 * Expects multipart/form-data with:
 * - file: File (PDF or document)
 * - moduleId: string (UUID of the course module)
 * - title: string (display name for the resource)
 */
export async function POST(request: Request) {
  try {
    await requireAdmin();
  } catch (error) {
    const authResponse = handleAuthError(error);
    if (authResponse) return authResponse;
    return NextResponse.json(
      { error: "Authentication failed" },
      { status: 500 },
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Invalid form data. Expected multipart/form-data." },
      { status: 400 },
    );
  }

  const file = formData.get("file");
  const moduleId = formData.get("moduleId");
  const title = formData.get("title");

  if (!file || !(file instanceof File)) {
    return NextResponse.json(
      { error: "File is required" },
      { status: 400 },
    );
  }

  if (!moduleId || typeof moduleId !== "string" || moduleId.trim() === "") {
    return NextResponse.json(
      { error: "moduleId is required" },
      { status: 400 },
    );
  }

  if (!title || typeof title !== "string" || title.trim() === "") {
    return NextResponse.json(
      { error: "title is required" },
      { status: 400 },
    );
  }

  const validation = validateFile({ type: file.type, size: file.size });
  if (!validation.valid) {
    return NextResponse.json(
      { error: validation.error },
      { status: 400 },
    );
  }

  let uploadResult;
  try {
    uploadResult = await uploadFile(file, moduleId.trim());
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unknown upload error";
    return NextResponse.json(
      { error: `Upload failed: ${message}` },
      { status: 502 },
    );
  }

  try {
    const sortOrder = await getNextSortOrder(moduleId.trim());
    const resource = await createModuleResource({
      moduleId: moduleId.trim(),
      title: title.trim(),
      fileUrl: uploadResult.url,
      fileType: getFileTypeLabel(file.type),
      sortOrder,
    });

    return NextResponse.json({ resource }, { status: 201 });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unknown database error";
    return NextResponse.json(
      { error: `Failed to create resource record: ${message}` },
      { status: 500 },
    );
  }
}
