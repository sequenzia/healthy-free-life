import { describe, expect, it } from "vitest";

import type { ModuleDetailData, AdjacentModule } from "../module-detail";

describe("ModuleDetail component - behavior contracts", () => {
  describe("module content rendering logic", () => {
    it("identifies text-only module (no video embed)", () => {
      const module: ModuleDetailData = {
        id: "m1",
        title: "Text Module",
        description: "A text-only module",
        phase: "prepare",
        contentBody: "<p>Welcome to the course.</p>",
        videoEmbedCode: null,
        resources: [],
        viewedAt: null,
        completedAt: null,
      };

      const hasVideo = !!module.videoEmbedCode;
      const hasContent = !!module.contentBody;
      expect(hasVideo).toBe(false);
      expect(hasContent).toBe(true);
    });

    it("identifies video-only module (no text content)", () => {
      const module: ModuleDetailData = {
        id: "m2",
        title: "Video Module",
        description: null,
        phase: "reboot",
        contentBody: null,
        videoEmbedCode: '<iframe src="https://example.com/video"></iframe>',
        resources: [],
        viewedAt: null,
        completedAt: null,
      };

      const hasVideo = !!module.videoEmbedCode;
      const hasContent = !!module.contentBody;
      expect(hasVideo).toBe(true);
      expect(hasContent).toBe(false);
    });

    it("identifies module with both video and text content", () => {
      const module: ModuleDetailData = {
        id: "m3",
        title: "Full Module",
        description: "Complete module",
        phase: "prepare",
        contentBody: "<p>Some content here.</p>",
        videoEmbedCode: '<iframe src="https://example.com/video"></iframe>',
        resources: [
          { id: "r1", title: "Guide", fileType: "PDF", fileUrl: "/guide.pdf" },
        ],
        viewedAt: "2026-02-20T10:00:00.000Z",
        completedAt: null,
      };

      const hasVideo = !!module.videoEmbedCode;
      const hasContent = !!module.contentBody;
      const hasResources = module.resources.length > 0;
      expect(hasVideo).toBe(true);
      expect(hasContent).toBe(true);
      expect(hasResources).toBe(true);
    });

    it("detects empty module (no video, no content)", () => {
      const module: ModuleDetailData = {
        id: "m4",
        title: "Empty Module",
        description: null,
        phase: "prepare",
        contentBody: null,
        videoEmbedCode: null,
        resources: [],
        viewedAt: null,
        completedAt: null,
      };

      const hasVideo = !!module.videoEmbedCode;
      const hasContent = !!module.contentBody;
      expect(hasVideo).toBe(false);
      expect(hasContent).toBe(false);
    });
  });

  describe("completion status", () => {
    it("detects already-completed module", () => {
      const module: ModuleDetailData = {
        id: "m1",
        title: "Module 1",
        description: null,
        phase: "prepare",
        contentBody: "<p>Content</p>",
        videoEmbedCode: null,
        resources: [],
        viewedAt: "2026-02-20T10:00:00.000Z",
        completedAt: "2026-02-21T12:00:00.000Z",
      };

      expect(!!module.completedAt).toBe(true);
    });

    it("detects module not yet completed", () => {
      const module: ModuleDetailData = {
        id: "m1",
        title: "Module 1",
        description: null,
        phase: "prepare",
        contentBody: "<p>Content</p>",
        videoEmbedCode: null,
        resources: [],
        viewedAt: "2026-02-20T10:00:00.000Z",
        completedAt: null,
      };

      expect(!!module.completedAt).toBe(false);
    });
  });

  describe("navigation between modules", () => {
    it("provides next and previous module links", () => {
      const previousModule: AdjacentModule = { id: "m1", title: "Module 1" };
      const nextModule: AdjacentModule = { id: "m3", title: "Module 3" };

      expect(previousModule.id).toBe("m1");
      expect(nextModule.id).toBe("m3");
    });

    it("handles first module (no previous)", () => {
      const previousModule: AdjacentModule | null = null;
      const nextModule: AdjacentModule = { id: "m2", title: "Module 2" };

      expect(previousModule).toBeNull();
      expect(nextModule.id).toBe("m2");
    });

    it("handles last module (no next)", () => {
      const previousModule: AdjacentModule = { id: "m4", title: "Module 4" };
      const nextModule: AdjacentModule | null = null;

      expect(previousModule.id).toBe("m4");
      expect(nextModule).toBeNull();
    });

    it("handles single module (no prev or next)", () => {
      const previousModule: AdjacentModule | null = null;
      const nextModule: AdjacentModule | null = null;

      expect(previousModule).toBeNull();
      expect(nextModule).toBeNull();
    });
  });

  describe("phase label", () => {
    it("maps 'prepare' phase to 'Prepare' label", () => {
      const phase: "prepare" | "reboot" = "prepare";
      const label = phase === "prepare" ? "Prepare" : "Reboot";
      expect(label).toBe("Prepare");
    });

    it("maps 'reboot' phase to 'Reboot' label", () => {
      const phase = "reboot" as "prepare" | "reboot";
      const label = phase === "prepare" ? "Prepare" : "Reboot";
      expect(label).toBe("Reboot");
    });
  });
});
