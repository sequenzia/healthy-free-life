import { describe, expect, it } from "vitest";

import {
  validateFile,
  getFileTypeLabel,
  MAX_FILE_SIZE,
  ALLOWED_MIME_TYPES,
  MIME_TYPE_LABELS,
} from "../storage";

describe("validateFile", () => {
  it("accepts a valid PDF file", () => {
    const result = validateFile({ type: "application/pdf", size: 1024 });
    expect(result.valid).toBe(true);
    expect(result.error).toBeUndefined();
  });

  it("accepts a valid DOCX file", () => {
    const result = validateFile({
      type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      size: 5000,
    });
    expect(result.valid).toBe(true);
  });

  it("accepts a valid DOC file", () => {
    const result = validateFile({
      type: "application/msword",
      size: 5000,
    });
    expect(result.valid).toBe(true);
  });

  it("accepts a valid XLS file", () => {
    const result = validateFile({
      type: "application/vnd.ms-excel",
      size: 5000,
    });
    expect(result.valid).toBe(true);
  });

  it("accepts a valid XLSX file", () => {
    const result = validateFile({
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      size: 5000,
    });
    expect(result.valid).toBe(true);
  });

  it("rejects an image file", () => {
    const result = validateFile({ type: "image/png", size: 1024 });
    expect(result.valid).toBe(false);
    expect(result.error).toContain("Invalid file type");
    expect(result.error).toContain("PDF");
  });

  it("rejects a text file", () => {
    const result = validateFile({ type: "text/plain", size: 512 });
    expect(result.valid).toBe(false);
    expect(result.error).toContain("Invalid file type");
  });

  it("rejects an HTML file", () => {
    const result = validateFile({ type: "text/html", size: 512 });
    expect(result.valid).toBe(false);
  });

  it("rejects an executable file", () => {
    const result = validateFile({ type: "application/x-executable", size: 1024 });
    expect(result.valid).toBe(false);
    expect(result.error).toContain("Invalid file type");
  });

  it("rejects a file exceeding 50MB", () => {
    const result = validateFile({
      type: "application/pdf",
      size: MAX_FILE_SIZE + 1,
    });
    expect(result.valid).toBe(false);
    expect(result.error).toContain("File too large");
    expect(result.error).toContain("50MB");
  });

  it("accepts a file at exactly 50MB", () => {
    const result = validateFile({
      type: "application/pdf",
      size: MAX_FILE_SIZE,
    });
    expect(result.valid).toBe(true);
  });

  it("rejects an empty file (0 bytes)", () => {
    const result = validateFile({ type: "application/pdf", size: 0 });
    expect(result.valid).toBe(false);
    expect(result.error).toContain("empty");
  });

  it("rejects an unknown MIME type", () => {
    const result = validateFile({
      type: "application/octet-stream",
      size: 1024,
    });
    expect(result.valid).toBe(false);
    expect(result.error).toContain("Invalid file type");
  });

  it("rejects a ZIP file", () => {
    const result = validateFile({ type: "application/zip", size: 1024 });
    expect(result.valid).toBe(false);
  });
});

describe("getFileTypeLabel", () => {
  it("returns PDF for application/pdf", () => {
    expect(getFileTypeLabel("application/pdf")).toBe("PDF");
  });

  it("returns DOC for application/msword", () => {
    expect(getFileTypeLabel("application/msword")).toBe("DOC");
  });

  it("returns DOCX for Word OpenXML", () => {
    expect(getFileTypeLabel(
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    )).toBe("DOCX");
  });

  it("returns XLS for application/vnd.ms-excel", () => {
    expect(getFileTypeLabel("application/vnd.ms-excel")).toBe("XLS");
  });

  it("returns XLSX for Excel OpenXML", () => {
    expect(getFileTypeLabel(
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    )).toBe("XLSX");
  });

  it("returns FILE for unknown MIME types", () => {
    expect(getFileTypeLabel("application/octet-stream")).toBe("FILE");
    expect(getFileTypeLabel("text/plain")).toBe("FILE");
    expect(getFileTypeLabel("")).toBe("FILE");
  });
});

describe("Constants", () => {
  it("MAX_FILE_SIZE is 50MB", () => {
    expect(MAX_FILE_SIZE).toBe(50 * 1024 * 1024);
  });

  it("ALLOWED_MIME_TYPES contains expected types", () => {
    expect(ALLOWED_MIME_TYPES).toContain("application/pdf");
    expect(ALLOWED_MIME_TYPES).toContain("application/msword");
    expect(ALLOWED_MIME_TYPES).toHaveLength(5);
  });

  it("MIME_TYPE_LABELS has an entry for each allowed type", () => {
    for (const mimeType of ALLOWED_MIME_TYPES) {
      expect(MIME_TYPE_LABELS[mimeType]).toBeDefined();
      expect(typeof MIME_TYPE_LABELS[mimeType]).toBe("string");
    }
  });
});
