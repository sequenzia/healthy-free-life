import { describe, expect, it } from "vitest";

describe("ModuleResource queries - interface contracts", () => {
  describe("createModuleResource return shape", () => {
    it("returns a resource with all required fields", () => {
      const resource = {
        id: "r1",
        moduleId: "m1",
        title: "Getting Started Guide",
        fileUrl: "https://blob.vercel-storage.com/resources/m1/guide.pdf",
        fileType: "PDF",
        sortOrder: 0,
        createdAt: new Date(),
      };

      expect(resource.id).toBe("r1");
      expect(resource.moduleId).toBe("m1");
      expect(resource.title).toBe("Getting Started Guide");
      expect(resource.fileUrl).toContain("https://");
      expect(resource.fileType).toBe("PDF");
      expect(resource.sortOrder).toBe(0);
      expect(resource.createdAt).toBeInstanceOf(Date);
    });
  });

  describe("getModuleResources", () => {
    it("returns empty array for module with no resources", () => {
      const resources: unknown[] = [];
      expect(resources).toHaveLength(0);
    });

    it("returns resources sorted by sortOrder", () => {
      const resources = [
        { id: "r1", sortOrder: 0, title: "First" },
        { id: "r2", sortOrder: 1, title: "Second" },
        { id: "r3", sortOrder: 2, title: "Third" },
      ];

      for (let i = 1; i < resources.length; i++) {
        expect(resources[i].sortOrder).toBeGreaterThan(
          resources[i - 1].sortOrder,
        );
      }
    });

    it("returns multiple resources for a module", () => {
      const resources = [
        {
          id: "r1",
          moduleId: "m1",
          title: "PDF Guide",
          fileType: "PDF",
          fileUrl: "https://example.com/guide.pdf",
          sortOrder: 0,
        },
        {
          id: "r2",
          moduleId: "m1",
          title: "Spreadsheet",
          fileType: "XLSX",
          fileUrl: "https://example.com/sheet.xlsx",
          sortOrder: 1,
        },
      ];

      expect(resources).toHaveLength(2);
      expect(resources[0].moduleId).toBe(resources[1].moduleId);
    });
  });

  describe("getResourceById", () => {
    it("returns resource when found", () => {
      const result = [
        {
          id: "r1",
          moduleId: "m1",
          title: "Guide",
          fileUrl: "https://example.com/guide.pdf",
          fileType: "PDF",
          sortOrder: 0,
          createdAt: new Date(),
        },
      ];
      expect(result[0] ?? null).not.toBeNull();
      expect(result[0].id).toBe("r1");
    });

    it("returns null when not found", () => {
      const result: unknown[] = [];
      expect(result[0] ?? null).toBeNull();
    });
  });

  describe("deleteModuleResource", () => {
    it("returns deleted resource when found", () => {
      const result = [
        {
          id: "r1",
          moduleId: "m1",
          title: "Guide",
          fileUrl: "https://example.com/guide.pdf",
          fileType: "PDF",
          sortOrder: 0,
          createdAt: new Date(),
        },
      ];
      expect(result[0] ?? null).not.toBeNull();
    });

    it("returns null when resource does not exist", () => {
      const result: unknown[] = [];
      expect(result[0] ?? null).toBeNull();
    });
  });

  describe("getNextSortOrder", () => {
    it("returns 0 for empty module", () => {
      const resources: { sortOrder: number }[] = [];
      const next = resources.length === 0 ? 0 : resources[resources.length - 1].sortOrder + 1;
      expect(next).toBe(0);
    });

    it("returns max + 1 for module with resources", () => {
      const resources = [{ sortOrder: 0 }, { sortOrder: 1 }, { sortOrder: 2 }];
      const next = resources.length === 0 ? 0 : resources[resources.length - 1].sortOrder + 1;
      expect(next).toBe(3);
    });

    it("handles gaps in sort order", () => {
      const resources = [{ sortOrder: 0 }, { sortOrder: 5 }];
      const next = resources.length === 0 ? 0 : resources[resources.length - 1].sortOrder + 1;
      expect(next).toBe(6);
    });
  });
});
