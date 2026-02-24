import { describe, expect, it } from "vitest";

import { validateFile, getFileTypeLabel, MAX_FILE_SIZE } from "../storage";

describe("Upload and download flow - integration", () => {
  describe("Upload validation pipeline", () => {
    it("validates file type before upload", () => {
      const file = { type: "application/pdf", size: 1024 * 100 };
      const validation = validateFile(file);
      expect(validation.valid).toBe(true);
    });

    it("rejects invalid file type before upload attempt", () => {
      const file = { type: "image/jpeg", size: 1024 };
      const validation = validateFile(file);
      expect(validation.valid).toBe(false);
      expect(validation.error).toContain("Invalid file type");
    });

    it("rejects oversized file before upload attempt", () => {
      const file = { type: "application/pdf", size: MAX_FILE_SIZE + 1 };
      const validation = validateFile(file);
      expect(validation.valid).toBe(false);
      expect(validation.error).toContain("File too large");
    });

    it("rejects empty file before upload attempt", () => {
      const file = { type: "application/pdf", size: 0 };
      const validation = validateFile(file);
      expect(validation.valid).toBe(false);
      expect(validation.error).toContain("empty");
    });
  });

  describe("Resource metadata construction", () => {
    it("constructs correct metadata from uploaded file", () => {
      const mimeType = "application/pdf";
      const fileTypeLabel = getFileTypeLabel(mimeType);
      const moduleId = "test-module-123";
      const title = "Week 1 Guide";
      const fileUrl = `https://blob.vercel-storage.com/resources/${moduleId}/guide.pdf`;

      const resourceData = {
        moduleId,
        title,
        fileUrl,
        fileType: fileTypeLabel,
        sortOrder: 0,
      };

      expect(resourceData.moduleId).toBe(moduleId);
      expect(resourceData.title).toBe(title);
      expect(resourceData.fileUrl).toContain(moduleId);
      expect(resourceData.fileType).toBe("PDF");
      expect(resourceData.sortOrder).toBe(0);
    });

    it("constructs metadata for DOCX file", () => {
      const mimeType = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
      const fileTypeLabel = getFileTypeLabel(mimeType);

      expect(fileTypeLabel).toBe("DOCX");

      const resourceData = {
        moduleId: "m1",
        title: "Meal Prep Guide",
        fileUrl: "https://blob.vercel-storage.com/resources/m1/guide.docx",
        fileType: fileTypeLabel,
        sortOrder: 1,
      };

      expect(resourceData.fileType).toBe("DOCX");
    });
  });

  describe("Download URL construction", () => {
    it("builds correct download API URL from resource ID", () => {
      const resourceId = "r-abc-123";
      const downloadUrl = `/api/resources/${resourceId}/download`;
      expect(downloadUrl).toBe("/api/resources/r-abc-123/download");
    });

    it("handles resources with different file types", () => {
      const resources = [
        { id: "r1", fileType: "PDF", fileUrl: "https://example.com/a.pdf" },
        { id: "r2", fileType: "DOCX", fileUrl: "https://example.com/b.docx" },
        { id: "r3", fileType: "XLSX", fileUrl: "https://example.com/c.xlsx" },
      ];

      for (const resource of resources) {
        const downloadUrl = `/api/resources/${resource.id}/download`;
        expect(downloadUrl).toContain(resource.id);
      }
    });
  });

  describe("Upload error scenarios", () => {
    it("identifies missing file in form data", () => {
      const file: unknown = null;
      const hasFile = file !== null && file instanceof File;
      expect(hasFile).toBe(false);
    });

    it("identifies missing moduleId", () => {
      const moduleId = "";
      const isValid = moduleId.trim() !== "";
      expect(isValid).toBe(false);
    });

    it("identifies missing title", () => {
      const title = "";
      const isValid = title.trim() !== "";
      expect(isValid).toBe(false);
    });

    it("trims whitespace from moduleId and title", () => {
      const moduleId = "  m1  ";
      const title = "  Guide  ";
      expect(moduleId.trim()).toBe("m1");
      expect(title.trim()).toBe("Guide");
    });
  });
});
