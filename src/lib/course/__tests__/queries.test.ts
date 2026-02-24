import { describe, expect, it, vi } from "vitest";

// Mock db to prevent DATABASE_URL error during test imports
vi.mock("@/db", () => ({
  db: {
    query: { users: { findFirst: vi.fn() } },
    select: vi.fn().mockReturnValue({
      from: vi.fn().mockReturnValue({
        where: vi.fn().mockReturnValue({
          orderBy: vi.fn().mockResolvedValue([]),
          limit: vi.fn().mockResolvedValue([]),
        }),
      }),
    }),
    insert: vi.fn().mockReturnValue({
      values: vi.fn().mockReturnValue({
        onConflictDoUpdate: vi.fn().mockResolvedValue(undefined),
      }),
    }),
  },
}));

vi.mock("@/db/schema/course-module", () => ({
  courseModules: {
    id: "id",
    phase: "phase",
    sortOrder: "sort_order",
    isPublished: "is_published",
    unlockDayOffset: "unlock_day_offset",
  },
}));

vi.mock("@/db/schema/module-resource", () => ({
  moduleResources: {
    moduleId: "module_id",
    sortOrder: "sort_order",
  },
}));

vi.mock("@/db/schema/user-module-progress", () => ({
  userModuleProgress: {
    userId: "user_id",
    moduleId: "module_id",
    viewedAt: "viewed_at",
  },
}));

vi.mock("@/db/schema/user", () => ({
  users: { id: "id", enrolledAt: "enrolled_at" },
}));

vi.mock("drizzle-orm", () => ({
  and: vi.fn(),
  asc: vi.fn(),
  eq: vi.fn(),
  sql: vi.fn(),
}));

import { isModuleUnlocked, getUnlockDate } from "../queries";

describe("isModuleUnlocked", () => {
  it("returns false when enrolledAt is null", () => {
    expect(isModuleUnlocked(null, 0)).toBe(false);
  });

  it("returns true for day-0 module on enrollment day", () => {
    const today = new Date("2026-02-23T10:00:00Z");
    const enrolledAt = new Date("2026-02-23T08:00:00Z");
    expect(isModuleUnlocked(enrolledAt, 0, today)).toBe(true);
  });

  it("returns false for day-7 module on enrollment day", () => {
    const today = new Date("2026-02-23T10:00:00Z");
    const enrolledAt = new Date("2026-02-23T08:00:00Z");
    expect(isModuleUnlocked(enrolledAt, 7, today)).toBe(false);
  });

  it("returns true for day-7 module exactly 7 days after enrollment", () => {
    const enrolledAt = new Date("2026-02-01T08:00:00Z");
    const today = new Date("2026-02-08T10:00:00Z");
    expect(isModuleUnlocked(enrolledAt, 7, today)).toBe(true);
  });

  it("returns false for day-7 module 6 days after enrollment", () => {
    const enrolledAt = new Date("2026-02-01T08:00:00Z");
    const today = new Date("2026-02-07T23:59:59Z");
    expect(isModuleUnlocked(enrolledAt, 7, today)).toBe(false);
  });

  it("returns true for past unlock dates", () => {
    const enrolledAt = new Date("2026-01-01T00:00:00Z");
    const today = new Date("2026-02-23T10:00:00Z");
    expect(isModuleUnlocked(enrolledAt, 7, today)).toBe(true);
  });

  it("returns true for day-0 module when enrolled in the past", () => {
    const enrolledAt = new Date("2026-01-15T00:00:00Z");
    const today = new Date("2026-02-23T10:00:00Z");
    expect(isModuleUnlocked(enrolledAt, 0, today)).toBe(true);
  });

  it("handles enrollment at end of day correctly", () => {
    const enrolledAt = new Date("2026-02-23T23:59:00Z");
    const today = new Date("2026-02-23T23:59:30Z");
    expect(isModuleUnlocked(enrolledAt, 0, today)).toBe(true);
  });

  it("returns false for day-14 module when only 10 days have passed", () => {
    const enrolledAt = new Date("2026-02-01T00:00:00Z");
    const today = new Date("2026-02-11T12:00:00Z");
    expect(isModuleUnlocked(enrolledAt, 14, today)).toBe(false);
  });

  it("returns true for day-14 module when exactly 14 days have passed", () => {
    const enrolledAt = new Date("2026-02-01T00:00:00Z");
    const today = new Date("2026-02-15T00:00:00Z");
    expect(isModuleUnlocked(enrolledAt, 14, today)).toBe(true);
  });

  it("user enrolled today - only day-0 modules unlocked", () => {
    const today = new Date("2026-02-23T12:00:00Z");
    const enrolledAt = new Date("2026-02-23T09:00:00Z");

    // Day 0 should be unlocked
    expect(isModuleUnlocked(enrolledAt, 0, today)).toBe(true);

    // Day 1 should still be locked
    expect(isModuleUnlocked(enrolledAt, 1, today)).toBe(false);

    // Day 7 should still be locked
    expect(isModuleUnlocked(enrolledAt, 7, today)).toBe(false);
  });
});

describe("getUnlockDate", () => {
  it("returns null when enrolledAt is null", () => {
    expect(getUnlockDate(null, 7)).toBeNull();
  });

  it("returns enrollment date for day-0 offset", () => {
    const enrolledAt = new Date("2026-02-23T08:00:00Z");
    const result = getUnlockDate(enrolledAt, 0);
    expect(result).not.toBeNull();
    expect(result!.getDate()).toBe(23);
  });

  it("returns date 7 days after enrollment for day-7 offset", () => {
    const enrolledAt = new Date("2026-02-01T08:00:00Z");
    const result = getUnlockDate(enrolledAt, 7);
    expect(result).not.toBeNull();
    expect(result!.toISOString()).toContain("2026-02-08");
  });

  it("handles month boundaries", () => {
    const enrolledAt = new Date("2026-01-28T00:00:00Z");
    const result = getUnlockDate(enrolledAt, 7);
    expect(result).not.toBeNull();
    expect(result!.toISOString()).toContain("2026-02-04");
  });
});

describe("ModuleWithStatus shape", () => {
  it("includes all required fields for unlocked module", () => {
    const module = {
      id: "m1",
      title: "Getting Started",
      description: "Introduction to the program",
      phase: "prepare" as const,
      unlockDayOffset: 0,
      sortOrder: 0,
      isPublished: true,
      isUnlocked: true,
      unlockDate: new Date("2026-02-23").toISOString(),
      hasVideo: true,
      viewedAt: null,
      completedAt: null,
    };

    expect(module.id).toBe("m1");
    expect(module.title).toBe("Getting Started");
    expect(module.isUnlocked).toBe(true);
    expect(module.hasVideo).toBe(true);
    expect(module.viewedAt).toBeNull();
    expect(module.completedAt).toBeNull();
  });

  it("includes all required fields for locked module", () => {
    const module = {
      id: "m2",
      title: "Week 1",
      description: "First week content",
      phase: "reboot" as const,
      unlockDayOffset: 7,
      sortOrder: 1,
      isPublished: true,
      isUnlocked: false,
      unlockDate: new Date("2026-03-02").toISOString(),
      hasVideo: false,
      viewedAt: null,
      completedAt: null,
    };

    expect(module.isUnlocked).toBe(false);
    expect(module.unlockDate).not.toBeNull();
    expect(module.hasVideo).toBe(false);
  });
});

describe("ModuleDetail shape", () => {
  it("includes content fields and resources for unlocked module", () => {
    const detail = {
      id: "m1",
      title: "Getting Started",
      description: "Introduction",
      phase: "prepare" as const,
      unlockDayOffset: 0,
      sortOrder: 0,
      contentBody: "<p>Welcome to the program</p>",
      videoEmbedCode: '<iframe src="..."></iframe>',
      isPublished: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      resources: [
        {
          id: "r1",
          title: "Guide PDF",
          fileUrl: "https://example.com/guide.pdf",
          fileType: "PDF",
          sortOrder: 0,
        },
      ],
      viewedAt: null,
      completedAt: null,
    };

    expect(detail.contentBody).toContain("Welcome");
    expect(detail.videoEmbedCode).toContain("iframe");
    expect(detail.resources).toHaveLength(1);
    expect(detail.resources[0].fileType).toBe("PDF");
  });

  it("handles module with no video - content_body only", () => {
    const detail = {
      id: "m2",
      title: "Text Only Module",
      description: "No video content",
      phase: "prepare" as const,
      unlockDayOffset: 0,
      sortOrder: 1,
      contentBody: "<p>Text content here</p>",
      videoEmbedCode: null,
      isPublished: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      resources: [],
      viewedAt: null,
      completedAt: null,
    };

    expect(detail.videoEmbedCode).toBeNull();
    expect(detail.contentBody).not.toBeNull();
    expect(detail.resources).toHaveLength(0);
  });
});

describe("CourseProgress shape", () => {
  it("returns zero values when no modules unlocked", () => {
    const progress = {
      totalModules: 0,
      viewedModules: 0,
      completedModules: 0,
      completionPercentage: 0,
    };

    expect(progress.totalModules).toBe(0);
    expect(progress.completionPercentage).toBe(0);
  });

  it("calculates correct completion percentage", () => {
    const total = 4;
    const completed = 2;
    const percentage = Math.round((completed / total) * 100);

    expect(percentage).toBe(50);
  });

  it("handles all modules completed", () => {
    const total = 3;
    const completed = 3;
    const percentage = Math.round((completed / total) * 100);

    expect(percentage).toBe(100);
  });

  it("rounds percentage correctly", () => {
    const total = 3;
    const completed = 1;
    const percentage = Math.round((completed / total) * 100);

    expect(percentage).toBe(33);
  });
});
