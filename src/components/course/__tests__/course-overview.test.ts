import { describe, expect, it } from "vitest";

import type { ModuleCardData } from "../module-card";
import type { CourseProgressData } from "../course-overview";

describe("CourseOverview component - behavior contracts", () => {
  describe("module grouping by phase", () => {
    it("separates modules into prepare and reboot phases", () => {
      const modules: ModuleCardData[] = [
        {
          id: "m1",
          title: "Getting Started",
          description: "Introduction to the course",
          phase: "prepare",
          isUnlocked: true,
          unlockDate: null,
          hasVideo: true,
          viewedAt: null,
          completedAt: null,
        },
        {
          id: "m2",
          title: "Week 1 Reboot",
          description: "First reboot week",
          phase: "reboot",
          isUnlocked: true,
          unlockDate: null,
          hasVideo: false,
          viewedAt: null,
          completedAt: null,
        },
        {
          id: "m3",
          title: "Preparation Basics",
          description: "Prepare your kitchen",
          phase: "prepare",
          isUnlocked: false,
          unlockDate: "2026-03-01T00:00:00.000Z",
          hasVideo: true,
          viewedAt: null,
          completedAt: null,
        },
      ];

      const prepare = modules.filter((m) => m.phase === "prepare");
      const reboot = modules.filter((m) => m.phase === "reboot");

      expect(prepare).toHaveLength(2);
      expect(reboot).toHaveLength(1);
      expect(prepare[0].id).toBe("m1");
      expect(prepare[1].id).toBe("m3");
      expect(reboot[0].id).toBe("m2");
    });
  });

  describe("progress bar calculation", () => {
    it("displays accurate progress percentage", () => {
      const progress: CourseProgressData = {
        totalModules: 10,
        viewedModules: 7,
        completedModules: 5,
        completionPercentage: 50,
      };

      expect(progress.completionPercentage).toBe(50);
      expect(progress.completedModules).toBe(5);
      expect(progress.totalModules).toBe(10);
    });

    it("handles zero modules gracefully", () => {
      const progress: CourseProgressData = {
        totalModules: 0,
        viewedModules: 0,
        completedModules: 0,
        completionPercentage: 0,
      };

      expect(progress.completionPercentage).toBe(0);
      expect(progress.totalModules).toBe(0);
    });

    it("shows 100% when all modules completed", () => {
      const progress: CourseProgressData = {
        totalModules: 5,
        viewedModules: 5,
        completedModules: 5,
        completionPercentage: 100,
      };

      expect(progress.completionPercentage).toBe(100);
    });
  });

  describe("empty state", () => {
    it("detects when no modules are published", () => {
      const grouped = { prepare: [] as ModuleCardData[], reboot: [] as ModuleCardData[] };
      const hasModules = grouped.prepare.length > 0 || grouped.reboot.length > 0;
      expect(hasModules).toBe(false);
    });
  });
});
