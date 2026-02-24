import { describe, expect, it, vi, beforeEach } from "vitest";

// Mock auth
const mockAuth = vi.fn();
vi.mock("@/auth", () => ({
  auth: () => mockAuth(),
}));

// Mock course queries
const mockGetModuleById = vi.fn();
const mockGetUserEnrolledAt = vi.fn();
const mockMarkModuleComplete = vi.fn();

function isModuleUnlocked(
  enrolledAt: Date | null,
  unlockDayOffset: number,
  now: Date = new Date(),
): boolean {
  if (!enrolledAt) return false;
  const unlockDate = new Date(enrolledAt);
  unlockDate.setDate(unlockDate.getDate() + unlockDayOffset);
  const unlockDay = new Date(
    unlockDate.getFullYear(),
    unlockDate.getMonth(),
    unlockDate.getDate(),
  );
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return unlockDay <= today;
}

function getUnlockDate(
  enrolledAt: Date | null,
  unlockDayOffset: number,
): Date | null {
  if (!enrolledAt) return null;
  const unlockDate = new Date(enrolledAt);
  unlockDate.setDate(unlockDate.getDate() + unlockDayOffset);
  return unlockDate;
}

vi.mock("@/lib/course", () => ({
  getModuleById: (...args: unknown[]) => mockGetModuleById(...args),
  getUserEnrolledAt: (...args: unknown[]) => mockGetUserEnrolledAt(...args),
  isModuleUnlocked: (
    enrolledAt: Date | null,
    unlockDayOffset: number,
    now?: Date,
  ) => isModuleUnlocked(enrolledAt, unlockDayOffset, now),
  getUnlockDate: (enrolledAt: Date | null, unlockDayOffset: number) =>
    getUnlockDate(enrolledAt, unlockDayOffset),
  markModuleComplete: (...args: unknown[]) => mockMarkModuleComplete(...args),
}));

import { POST } from "../route";

const createParams = (id: string) => ({
  params: Promise.resolve({ id }),
});

describe("POST /api/course/modules/[id]/progress", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockMarkModuleComplete.mockResolvedValue(undefined);
  });

  it("returns 401 when not authenticated", async () => {
    mockAuth.mockResolvedValue(null);

    const response = await POST(
      new Request("http://localhost/api/course/modules/m1/progress", {
        method: "POST",
      }),
      createParams("m1"),
    );
    const body = await response.json();

    expect(response.status).toBe(401);
    expect(body.error).toBe("Authentication required");
  });

  it("returns 404 when module does not exist", async () => {
    mockAuth.mockResolvedValue({
      user: { id: "user-1", role: "user", status: "active" },
    });
    mockGetModuleById.mockResolvedValue(null);

    const response = await POST(
      new Request("http://localhost/api/course/modules/nonexistent/progress", {
        method: "POST",
      }),
      createParams("nonexistent"),
    );
    const body = await response.json();

    expect(response.status).toBe(404);
    expect(body.error).toBe("Module not found");
  });

  it("returns 403 when module is locked", async () => {
    mockAuth.mockResolvedValue({
      user: { id: "user-1", role: "user", status: "active" },
    });

    const enrolledAt = new Date("2026-02-23T00:00:00Z");
    mockGetModuleById.mockResolvedValue({
      id: "m1",
      title: "Locked Module",
      isPublished: true,
      unlockDayOffset: 14,
    });
    mockGetUserEnrolledAt.mockResolvedValue(enrolledAt);

    const response = await POST(
      new Request("http://localhost/api/course/modules/m1/progress", {
        method: "POST",
      }),
      createParams("m1"),
    );
    const body = await response.json();

    expect(response.status).toBe(403);
    expect(body.error).toBe("Module is locked");
    expect(body.unlockDate).toBeDefined();
  });

  it("marks module as complete when unlocked", async () => {
    mockAuth.mockResolvedValue({
      user: { id: "user-1", role: "user", status: "active" },
    });

    const enrolledAt = new Date("2026-01-01T00:00:00Z");
    mockGetModuleById.mockResolvedValue({
      id: "m1",
      title: "Module",
      isPublished: true,
      unlockDayOffset: 0,
    });
    mockGetUserEnrolledAt.mockResolvedValue(enrolledAt);

    const response = await POST(
      new Request("http://localhost/api/course/modules/m1/progress", {
        method: "POST",
      }),
      createParams("m1"),
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.success).toBe(true);
    expect(mockMarkModuleComplete).toHaveBeenCalledWith("user-1", "m1");
  });

  it("returns 404 for unpublished module accessed by non-admin", async () => {
    mockAuth.mockResolvedValue({
      user: { id: "user-1", role: "user", status: "active" },
    });
    mockGetModuleById.mockResolvedValue({
      id: "m1",
      title: "Unpublished",
      isPublished: false,
      unlockDayOffset: 0,
    });

    const response = await POST(
      new Request("http://localhost/api/course/modules/m1/progress", {
        method: "POST",
      }),
      createParams("m1"),
    );
    const body = await response.json();

    expect(response.status).toBe(404);
    expect(body.error).toBe("Module not found");
  });
});
