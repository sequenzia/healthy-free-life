import { describe, expect, it, vi, beforeEach } from "vitest";

// Mock auth
const mockAuth = vi.fn();
vi.mock("@/auth", () => ({
  auth: () => mockAuth(),
}));

// Mock course queries
const mockGetModuleById = vi.fn();
const mockGetModuleDetail = vi.fn();
const mockGetUserEnrolledAt = vi.fn();
const mockRecordModuleView = vi.fn();

// Real implementations of pure functions (no DB access)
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
  getModuleDetail: (...args: unknown[]) => mockGetModuleDetail(...args),
  getUserEnrolledAt: (...args: unknown[]) => mockGetUserEnrolledAt(...args),
  isModuleUnlocked: (
    enrolledAt: Date | null,
    unlockDayOffset: number,
    now?: Date,
  ) => isModuleUnlocked(enrolledAt, unlockDayOffset, now),
  getUnlockDate: (enrolledAt: Date | null, unlockDayOffset: number) =>
    getUnlockDate(enrolledAt, unlockDayOffset),
  recordModuleView: (...args: unknown[]) => mockRecordModuleView(...args),
}));

import { GET } from "../route";

const createParams = (id: string) => ({
  params: Promise.resolve({ id }),
});

describe("GET /api/course/modules/[id]", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRecordModuleView.mockResolvedValue(undefined);
  });

  it("returns 401 when not authenticated", async () => {
    mockAuth.mockResolvedValue(null);

    const response = await GET(
      new Request("http://localhost/api/course/modules/m1"),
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

    const response = await GET(
      new Request("http://localhost/api/course/modules/nonexistent"),
      createParams("nonexistent"),
    );
    const body = await response.json();

    expect(response.status).toBe(404);
    expect(body.error).toBe("Module not found");
  });

  it("returns 404 for unpublished module accessed by non-admin", async () => {
    mockAuth.mockResolvedValue({
      user: { id: "user-1", role: "user", status: "active" },
    });
    mockGetModuleById.mockResolvedValue({
      id: "m1",
      title: "Draft Module",
      isPublished: false,
      unlockDayOffset: 0,
    });

    const response = await GET(
      new Request("http://localhost/api/course/modules/m1"),
      createParams("m1"),
    );
    const body = await response.json();

    expect(response.status).toBe(404);
    expect(body.error).toBe("Module not found");
  });

  it("returns 403 for locked module with unlock date", async () => {
    mockAuth.mockResolvedValue({
      user: { id: "user-1", role: "user", status: "active" },
    });

    const enrolledAt = new Date("2026-02-23T00:00:00Z");
    mockGetModuleById.mockResolvedValue({
      id: "m1",
      title: "Week 2 Module",
      description: "Second week content",
      phase: "reboot",
      unlockDayOffset: 14,
      isPublished: true,
    });
    mockGetUserEnrolledAt.mockResolvedValue(enrolledAt);

    const response = await GET(
      new Request("http://localhost/api/course/modules/m1"),
      createParams("m1"),
    );
    const body = await response.json();

    expect(response.status).toBe(403);
    expect(body.error).toBe("Module is locked");
    expect(body.unlockDate).toBeDefined();
    expect(body.module.title).toBe("Week 2 Module");
    expect(body.module.description).toBe("Second week content");
  });

  it("returns full module detail for unlocked module", async () => {
    mockAuth.mockResolvedValue({
      user: { id: "user-1", role: "user", status: "active" },
    });

    const enrolledAt = new Date("2026-01-01T00:00:00Z");
    mockGetModuleById.mockResolvedValue({
      id: "m1",
      title: "Getting Started",
      isPublished: true,
      unlockDayOffset: 0,
    });
    mockGetUserEnrolledAt.mockResolvedValue(enrolledAt);
    mockGetModuleDetail.mockResolvedValue({
      id: "m1",
      title: "Getting Started",
      description: "Introduction",
      phase: "prepare",
      unlockDayOffset: 0,
      sortOrder: 0,
      contentBody: "<p>Welcome</p>",
      videoEmbedCode: '<iframe src="..."></iframe>',
      isPublished: true,
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
      resources: [
        {
          id: "r1",
          title: "Guide",
          fileUrl: "https://example.com/guide.pdf",
          fileType: "PDF",
          sortOrder: 0,
        },
      ],
      viewedAt: null,
      completedAt: null,
    });

    const response = await GET(
      new Request("http://localhost/api/course/modules/m1"),
      createParams("m1"),
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.module.contentBody).toContain("Welcome");
    expect(body.module.videoEmbedCode).toContain("iframe");
    expect(body.module.resources).toHaveLength(1);
  });

  it("records first view automatically", async () => {
    mockAuth.mockResolvedValue({
      user: { id: "user-1", role: "user", status: "active" },
    });

    const enrolledAt = new Date("2026-01-01T00:00:00Z");
    mockGetModuleById.mockResolvedValue({
      id: "m1",
      title: "Getting Started",
      isPublished: true,
      unlockDayOffset: 0,
    });
    mockGetUserEnrolledAt.mockResolvedValue(enrolledAt);
    mockGetModuleDetail.mockResolvedValue({
      id: "m1",
      title: "Getting Started",
      description: null,
      phase: "prepare",
      unlockDayOffset: 0,
      sortOrder: 0,
      contentBody: "Content",
      videoEmbedCode: null,
      isPublished: true,
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
      resources: [],
      viewedAt: null,
      completedAt: null,
    });

    await GET(
      new Request("http://localhost/api/course/modules/m1"),
      createParams("m1"),
    );

    expect(mockRecordModuleView).toHaveBeenCalledWith("user-1", "m1");
  });

  it("returns 403 with null unlock date when user not enrolled", async () => {
    mockAuth.mockResolvedValue({
      user: { id: "user-1", role: "user", status: "active" },
    });
    mockGetModuleById.mockResolvedValue({
      id: "m1",
      title: "Module",
      description: null,
      phase: "prepare",
      unlockDayOffset: 0,
      isPublished: true,
    });
    mockGetUserEnrolledAt.mockResolvedValue(null);

    const response = await GET(
      new Request("http://localhost/api/course/modules/m1"),
      createParams("m1"),
    );
    const body = await response.json();

    expect(response.status).toBe(403);
    expect(body.error).toBe("Module is locked");
    expect(body.unlockDate).toBeNull();
  });

  it("locked module hides content but shows title/description", async () => {
    mockAuth.mockResolvedValue({
      user: { id: "user-1", role: "user", status: "active" },
    });

    const enrolledAt = new Date("2026-02-23T00:00:00Z");
    mockGetModuleById.mockResolvedValue({
      id: "m1",
      title: "Locked Module Title",
      description: "Visible description",
      phase: "reboot",
      unlockDayOffset: 30,
      isPublished: true,
      contentBody: "Should not be visible",
      videoEmbedCode: "Should not be visible",
    });
    mockGetUserEnrolledAt.mockResolvedValue(enrolledAt);

    const response = await GET(
      new Request("http://localhost/api/course/modules/m1"),
      createParams("m1"),
    );
    const body = await response.json();

    expect(response.status).toBe(403);
    expect(body.module.title).toBe("Locked Module Title");
    expect(body.module.description).toBe("Visible description");
    // Content should not be exposed in 403 response
    expect(body.module.contentBody).toBeUndefined();
    expect(body.module.videoEmbedCode).toBeUndefined();
  });
});
