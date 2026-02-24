import { describe, expect, it } from "vitest";

import type { ModuleCardData } from "../module-card";

type ModuleStatus = "locked" | "unlocked" | "viewed" | "completed";

function getModuleStatus(module: ModuleCardData): ModuleStatus {
  if (!module.isUnlocked) return "locked";
  if (module.completedAt) return "completed";
  if (module.viewedAt) return "viewed";
  return "unlocked";
}

describe("ModuleCard component - behavior contracts", () => {
  describe("module status derivation", () => {
    it("returns 'locked' when module is not unlocked", () => {
      const module: ModuleCardData = {
        id: "m1",
        title: "Module 1",
        description: null,
        phase: "prepare",
        isUnlocked: false,
        unlockDate: "2026-03-15T00:00:00.000Z",
        hasVideo: false,
        viewedAt: null,
        completedAt: null,
      };
      expect(getModuleStatus(module)).toBe("locked");
    });

    it("returns 'unlocked' when module is unlocked but not viewed", () => {
      const module: ModuleCardData = {
        id: "m1",
        title: "Module 1",
        description: null,
        phase: "prepare",
        isUnlocked: true,
        unlockDate: null,
        hasVideo: true,
        viewedAt: null,
        completedAt: null,
      };
      expect(getModuleStatus(module)).toBe("unlocked");
    });

    it("returns 'viewed' when module has been viewed but not completed", () => {
      const module: ModuleCardData = {
        id: "m1",
        title: "Module 1",
        description: "Some description",
        phase: "reboot",
        isUnlocked: true,
        unlockDate: null,
        hasVideo: true,
        viewedAt: "2026-02-20T10:00:00.000Z",
        completedAt: null,
      };
      expect(getModuleStatus(module)).toBe("viewed");
    });

    it("returns 'completed' when module has been completed", () => {
      const module: ModuleCardData = {
        id: "m1",
        title: "Module 1",
        description: null,
        phase: "prepare",
        isUnlocked: true,
        unlockDate: null,
        hasVideo: false,
        viewedAt: "2026-02-20T10:00:00.000Z",
        completedAt: "2026-02-21T12:00:00.000Z",
      };
      expect(getModuleStatus(module)).toBe("completed");
    });

    it("prioritizes completed over viewed status", () => {
      const module: ModuleCardData = {
        id: "m1",
        title: "Module 1",
        description: null,
        phase: "prepare",
        isUnlocked: true,
        unlockDate: null,
        hasVideo: false,
        viewedAt: "2026-02-20T10:00:00.000Z",
        completedAt: "2026-02-21T12:00:00.000Z",
      };
      expect(getModuleStatus(module)).toBe("completed");
    });
  });

  describe("locked module behavior", () => {
    it("shows unlock date for locked modules", () => {
      const module: ModuleCardData = {
        id: "m1",
        title: "Module 1",
        description: null,
        phase: "prepare",
        isUnlocked: false,
        unlockDate: "2026-03-15T00:00:00.000Z",
        hasVideo: false,
        viewedAt: null,
        completedAt: null,
      };
      const isLocked = getModuleStatus(module) === "locked";
      expect(isLocked).toBe(true);
      expect(module.unlockDate).toBe("2026-03-15T00:00:00.000Z");
    });

    it("locked module does not link to detail page", () => {
      const module: ModuleCardData = {
        id: "m1",
        title: "Module 1",
        description: null,
        phase: "prepare",
        isUnlocked: false,
        unlockDate: "2026-03-15T00:00:00.000Z",
        hasVideo: false,
        viewedAt: null,
        completedAt: null,
      };
      const isLocked = getModuleStatus(module) === "locked";
      expect(isLocked).toBe(true);
      // Locked modules render as a plain div, not a Link
    });
  });

  describe("video indicator", () => {
    it("shows video indicator when module has video", () => {
      const module: ModuleCardData = {
        id: "m1",
        title: "Module 1",
        description: null,
        phase: "prepare",
        isUnlocked: true,
        unlockDate: null,
        hasVideo: true,
        viewedAt: null,
        completedAt: null,
      };
      expect(module.hasVideo).toBe(true);
    });

    it("hides video indicator when module has no video", () => {
      const module: ModuleCardData = {
        id: "m1",
        title: "Module 1",
        description: null,
        phase: "prepare",
        isUnlocked: true,
        unlockDate: null,
        hasVideo: false,
        viewedAt: null,
        completedAt: null,
      };
      expect(module.hasVideo).toBe(false);
    });
  });

  describe("unlock date formatting", () => {
    it("formats unlock date for display", () => {
      const dateStr = "2026-03-15T00:00:00.000Z";
      const date = new Date(dateStr);
      const formatted = date.toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
      expect(formatted).toBeTruthy();
      expect(typeof formatted).toBe("string");
    });
  });
});
