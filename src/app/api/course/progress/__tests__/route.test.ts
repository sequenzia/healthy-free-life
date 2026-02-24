import { describe, expect, it, vi, beforeEach } from "vitest";

// Mock auth
const mockAuth = vi.fn();
vi.mock("@/auth", () => ({
  auth: () => mockAuth(),
}));

// Mock course queries
const mockGetCourseProgress = vi.fn();
vi.mock("@/lib/course", () => ({
  getCourseProgress: (...args: unknown[]) => mockGetCourseProgress(...args),
}));

import { GET } from "../route";

describe("GET /api/course/progress", () => {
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

  it("returns progress for authenticated user", async () => {
    mockAuth.mockResolvedValue({
      user: { id: "user-1", role: "user", status: "active" },
    });

    mockGetCourseProgress.mockResolvedValue({
      totalModules: 4,
      viewedModules: 3,
      completedModules: 2,
      completionPercentage: 50,
    });

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.progress.totalModules).toBe(4);
    expect(body.progress.viewedModules).toBe(3);
    expect(body.progress.completedModules).toBe(2);
    expect(body.progress.completionPercentage).toBe(50);
  });

  it("returns zero progress when no modules unlocked", async () => {
    mockAuth.mockResolvedValue({
      user: { id: "user-1", role: "user", status: "active" },
    });

    mockGetCourseProgress.mockResolvedValue({
      totalModules: 0,
      viewedModules: 0,
      completedModules: 0,
      completionPercentage: 0,
    });

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.progress.totalModules).toBe(0);
    expect(body.progress.completionPercentage).toBe(0);
  });

  it("returns 100% when all modules completed", async () => {
    mockAuth.mockResolvedValue({
      user: { id: "user-1", role: "user", status: "active" },
    });

    mockGetCourseProgress.mockResolvedValue({
      totalModules: 3,
      viewedModules: 3,
      completedModules: 3,
      completionPercentage: 100,
    });

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.progress.completionPercentage).toBe(100);
    expect(body.progress.completedModules).toBe(body.progress.totalModules);
  });

  it("calls getCourseProgress with correct userId", async () => {
    mockAuth.mockResolvedValue({
      user: { id: "user-42", role: "user", status: "active" },
    });

    mockGetCourseProgress.mockResolvedValue({
      totalModules: 0,
      viewedModules: 0,
      completedModules: 0,
      completionPercentage: 0,
    });

    await GET();

    expect(mockGetCourseProgress).toHaveBeenCalledWith("user-42");
  });
});
