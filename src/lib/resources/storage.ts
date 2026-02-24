import { del, put } from "@vercel/blob";

/** Maximum file size in bytes (50 MB) */
export const MAX_FILE_SIZE = 50 * 1024 * 1024;

/** Allowed MIME types for resource uploads */
export const ALLOWED_MIME_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
] as const;

export type AllowedMimeType = (typeof ALLOWED_MIME_TYPES)[number];

/** Human-readable labels for MIME types */
export const MIME_TYPE_LABELS: Record<string, string> = {
  "application/pdf": "PDF",
  "application/msword": "DOC",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "DOCX",
  "application/vnd.ms-excel": "XLS",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "XLSX",
};

export interface FileValidationResult {
  valid: boolean;
  error?: string;
}

/**
 * Validate a file's type and size before upload.
 */
export function validateFile(file: {
  type: string;
  size: number;
}): FileValidationResult {
  if (!ALLOWED_MIME_TYPES.includes(file.type as AllowedMimeType)) {
    const allowedLabels = Object.values(MIME_TYPE_LABELS).join(", ");
    return {
      valid: false,
      error: `Invalid file type. Allowed types: ${allowedLabels}`,
    };
  }

  if (file.size > MAX_FILE_SIZE) {
    const maxMB = MAX_FILE_SIZE / (1024 * 1024);
    return {
      valid: false,
      error: `File too large. Maximum size is ${maxMB}MB`,
    };
  }

  if (file.size === 0) {
    return {
      valid: false,
      error: "File is empty",
    };
  }

  return { valid: true };
}

/**
 * Get a short file type label from a MIME type string.
 */
export function getFileTypeLabel(mimeType: string): string {
  return MIME_TYPE_LABELS[mimeType] ?? "FILE";
}

export interface UploadResult {
  url: string;
  pathname: string;
}

/**
 * Upload a file to Vercel Blob storage.
 * Throws if the upload fails.
 */
export async function uploadFile(
  file: File,
  moduleId: string,
): Promise<UploadResult> {
  const pathname = `resources/${moduleId}/${Date.now()}-${file.name}`;

  const blob = await put(pathname, file, {
    access: "public",
    addRandomSuffix: false,
    contentType: file.type,
  });

  return {
    url: blob.url,
    pathname: blob.pathname,
  };
}

/**
 * Delete a file from Vercel Blob storage.
 */
export async function deleteFile(url: string): Promise<void> {
  await del(url);
}
