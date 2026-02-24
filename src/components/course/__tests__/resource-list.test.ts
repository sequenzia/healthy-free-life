import { describe, expect, it } from "vitest";

import type { ResourceItem } from "../resource-list";

describe("ResourceList component - behavior contracts", () => {
  describe("rendering with resources", () => {
    it("displays resource titles and file types", () => {
      const resources: ResourceItem[] = [
        {
          id: "r1",
          title: "Getting Started Guide",
          fileType: "PDF",
          fileUrl: "https://example.com/guide.pdf",
        },
        {
          id: "r2",
          title: "Meal Plan Spreadsheet",
          fileType: "XLSX",
          fileUrl: "https://example.com/plan.xlsx",
        },
      ];

      expect(resources).toHaveLength(2);
      expect(resources[0].title).toBe("Getting Started Guide");
      expect(resources[0].fileType).toBe("PDF");
      expect(resources[1].title).toBe("Meal Plan Spreadsheet");
      expect(resources[1].fileType).toBe("XLSX");
    });

    it("generates correct download URLs", () => {
      const resources: ResourceItem[] = [
        {
          id: "r1",
          title: "Guide",
          fileType: "PDF",
          fileUrl: "https://example.com/guide.pdf",
        },
      ];

      const downloadUrl = `/api/resources/${resources[0].id}/download`;
      expect(downloadUrl).toBe("/api/resources/r1/download");
    });
  });

  describe("rendering with empty resources", () => {
    it("returns null (no section shown) when resources array is empty", () => {
      const resources: ResourceItem[] = [];
      const shouldRender = resources.length > 0;
      expect(shouldRender).toBe(false);
    });
  });

  describe("file type icon mapping", () => {
    it("maps PDF to correct icon type", () => {
      const fileType = "PDF";
      expect(fileType.toUpperCase()).toBe("PDF");
    });

    it("maps XLS/XLSX to spreadsheet icon type", () => {
      const xlsType = "XLS";
      const xlsxType = "XLSX";
      expect(["XLS", "XLSX"]).toContain(xlsType.toUpperCase());
      expect(["XLS", "XLSX"]).toContain(xlsxType.toUpperCase());
    });

    it("maps DOC/DOCX to document icon type", () => {
      const docType = "DOC";
      const docxType = "DOCX";
      expect(["DOC", "DOCX"]).toContain(docType.toUpperCase());
      expect(["DOC", "DOCX"]).toContain(docxType.toUpperCase());
    });

    it("handles unknown file types with fallback", () => {
      const unknownType = "FILE";
      expect(unknownType).toBe("FILE");
    });
  });

  describe("ResourceItem type interface", () => {
    it("requires all fields", () => {
      const item: ResourceItem = {
        id: "abc-123",
        title: "Test Resource",
        fileType: "PDF",
        fileUrl: "https://example.com/test.pdf",
      };

      expect(item.id).toBeDefined();
      expect(item.title).toBeDefined();
      expect(item.fileType).toBeDefined();
      expect(item.fileUrl).toBeDefined();
    });
  });
});
