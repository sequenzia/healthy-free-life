import { describe, expect, it, vi, beforeEach } from "vitest";

// Mock auth
const mockAuth = vi.fn();
vi.mock("@/auth", () => ({
  auth: () => mockAuth(),
}));

// Mock course queries
const mockListModulesWithStatus = vi.fn();
vi.mock("@/lib/course", () => ({
  listModulesWithStatus: (...args: unknown[]) => mockListModulesWithStatus(...args),
}));

import { GET } from "../../modules/route";

describe("GET /api/course/modules", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 401 when not authenticated", async () => {
    mockAuth.mockResolvedValue(null);

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(401);
    expect(body.error).toBe("Authentication required");
  });

  it("returns modules grouped by phase for authenticated user", async () => {
    mockAuth.mockResolvedValue({
      user: { id: "user-1", role: "user", status: "active" },
    });

    const mockModules = [
      {
        id: "m1",
        title: "Prepare Module",
        description: "Prep content",
        phase: "prepare",
        unlockDayOffset: 0,
        sortOrder: 0,
        isPublished: true,
        isUnlocked: true,
        unlockDate: "2026-02-23T00:00:00.000Z",
        hasVideo: true,
        viewedAt: null,
        completedAt: null,
      },
      {
        id: "m2",
        title: "Reboot Module",
        description: "Reboot content",
        phase: "reboot",
        unlockDayOffset: 7,
        sortOrder: 0,
        isPublished: true,
        isUnlocked: false,
        unlockDate: "2026-03-02T00:00:00.000Z",
        hasVideo: false,
        viewedAt: null,
        completedAt: null,
      },
    ];

    mockListModulesWithStatus.mockResolvedValue(mockModules);

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.modules).toHaveLength(2);
    expect(body.grouped.prepare).toHaveLength(1);
    expect(body.grouped.reboot).toHaveLength(1);
    expect(body.grouped.prepare[0].phase).toBe("prepare");
    expect(body.grouped.reboot[0].phase).toBe("reboot");
  });

  it("passes isAdmin=true for admin users", async () => {
    mockAuth.mockResolvedValue({
      user: { id: "admin-1", role: "admin", status: "active" },
    });

    mockListModulesWithStatus.mockResolvedValue([]);

    await GET();

    expect(mockListModulesWithStatus).toHaveBeenCalledWith("admin-1", true);
  });

  it("passes isAdmin=false for regular users", async () => {
    mockAuth.mockResolvedValue({
      user: { id: "user-1", role: "user", status: "active" },
    });

    mockListModulesWithStatus.mockResolvedValue([]);

    await GET();

    expect(mockListModulesWithStatus).toHaveBeenCalledWith("user-1", false);
  });

  it("returns correct unlock status based on enrollment date", async () => {
    mockAuth.mockResolvedValue({
      user: { id: "user-1", role: "user", status: "active" },
    });

    const mockModules = [
      {
        id: "m1",
        title: "Day 0 Module",
        phase: "prepare",
        unlockDayOffset: 0,
        isUnlocked: true,
        unlockDate: "2026-02-23T00:00:00.000Z",
      },
      {
        id: "m2",
        title: "Day 7 Module",
        phase: "reboot",
        unlockDayOffset: 7,
        isUnlocked: false,
        unlockDate: "2026-03-02T00:00:00.000Z",
      },
    ];

    mockListModulesWithStatus.mockResolvedValue(mockModules);

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.modules[0].isUnlocked).toBe(true);
    expect(body.modules[1].isUnlocked).toBe(false);
  });
});
