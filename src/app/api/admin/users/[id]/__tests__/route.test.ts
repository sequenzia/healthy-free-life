import { describe, expect, it, vi, beforeEach } from "vitest";

// Mock auth
const mockRequireAdmin = vi.fn();
vi.mock("@/lib/auth", () => ({
  requireAdmin: () => mockRequireAdmin(),
  handleAuthError: (error: unknown) => {
    if (error && (error as { statusCode?: number }).statusCode === 401) {
      return Response.json(
        { error: "Authentication required" },
        { status: 401 },
      );
    }
    if (error && (error as { statusCode?: number }).statusCode === 403) {
      return Response.json(
        { error: "Insufficient permissions" },
        { status: 403 },
      );
    }
    return null;
  },
}));

// Mock admin service
const mockGetUserProfile = vi.fn();
vi.mock("@/lib/admin", () => ({
  getUserProfile: (...args: unknown[]) => mockGetUserProfile(...args),
}));

// Mock dashboard service
const mockGetDashboardData = vi.fn();
vi.mock("@/lib/tracking/dashboard", () => ({
  getDashboardData: (...args: unknown[]) => mockGetDashboardData(...args),
}));

// Mock course service
const mockGetCourseProgress = vi.fn();
const mockListModulesWithStatus = vi.fn();
vi.mock("@/lib/course", () => ({
  getCourseProgress: (...args: unknown[]) => mockGetCourseProgress(...args),
  listModulesWithStatus: (...args: unknown[]) =>
    mockListModulesWithStatus(...args),
}));

// Mock DB for timeline and notifications
const mockSelect = vi.fn();
const mockInsert = vi.fn();
vi.mock("@/db", () => ({
  db: {
    select: (...args: unknown[]) => mockSelect(...args),
    insert: (...args: unknown[]) => mockInsert(...args),
  },
}));

vi.mock("@/db/schema/weekly-assessment", () => ({
  weeklyAssessments: {
    userId: "user_id",
    weekOf: "week_of",
    totalHec: "total_hec",
    scenario: "scenario",
    createdAt: "created_at",
  },
}));

vi.mock("@/db/schema/body-measurement", () => ({
  bodyMeasurements: {
    userId: "user_id",
    weekOf: "week_of",
    weight: "weight",
    createdAt: "created_at",
  },
}));

vi.mock("@/db/schema/meal-entry", () => ({
  mealEntries: {
    userId: "user_id",
    date: "date",
    createdAt: "created_at",
  },
}));

vi.mock("@/db/schema/notification", () => ({
  notifications: {
    id: "id",
    userId: "user_id",
    type: "type",
    title: "title",
    body: "body",
    createdAt: "created_at",
  },
}));

vi.mock("drizzle-orm", () => ({
  eq: vi.fn(),
  desc: vi.fn(),
  sql: vi.fn(),
}));

import { GET, POST } from "../route";

const MOCK_PROFILE = {
  id: "user-1",
  email: "test@example.com",
  name: "Test User",
  image: null,
  role: "user" as const,
  status: "active" as const,
  eatingPlan: "3_2_1",
  cohortId: "cohort-1",
  cohortName: "January 2026",
  enrolledAt: "2026-01-15T00:00:00.000Z",
  createdAt: "2026-01-10T00:00:00.000Z",
  updatedAt: "2026-02-01T00:00:00.000Z",
};

const MOCK_DASHBOARD = {
  current_scenario: {
    number: 1,
    label: "HEC in check. Losing inches/weight.",
    weeks_in_scenario: 3,
  },
  latest_assessment: null,
  hec_trend: [],
  measurement_trend: [],
  vitality_latest: null,
  vitality_trend: [],
  meal_compliance: { this_week: null, last_week: null },
};

const MOCK_COURSE_PROGRESS = {
  totalModules: 5,
  viewedModules: 3,
  completedModules: 2,
  completionPercentage: 40,
};

const MOCK_MODULES = [
  {
    id: "mod-1",
    title: "Module 1",
    description: "First module",
    phase: "prepare",
    unlockDayOffset: 0,
    sortOrder: 1,
    isPublished: true,
    isUnlocked: true,
    unlockDate: "2026-01-15T00:00:00.000Z",
    hasVideo: true,
    viewedAt: "2026-01-16T00:00:00.000Z",
    completedAt: "2026-01-17T00:00:00.000Z",
  },
];

function makeParams(id: string) {
  return Promise.resolve({ id });
}

function makeRequest(
  method = "GET",
  body?: Record<string, unknown>,
): Request {
  const url = "http://localhost/api/admin/users/user-1";
  if (method === "GET") {
    return new Request(url);
  }
  return new Request(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

function setupTimelineMock() {
  // Each db.select() call chains .from().where().orderBy().limit() or .groupBy()
  // For simplicity, return empty arrays for all timeline queries
  const chainMock = {
    from: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    orderBy: vi.fn().mockReturnThis(),
    limit: vi.fn().mockResolvedValue([]),
    groupBy: vi.fn().mockReturnThis(),
  };
  // When groupBy is called, it needs to chain to orderBy and limit too
  chainMock.groupBy.mockReturnValue({
    orderBy: vi.fn().mockReturnValue({
      limit: vi.fn().mockResolvedValue([]),
    }),
  });
  chainMock.limit.mockResolvedValue([]);

  mockSelect.mockReturnValue(chainMock);
}

describe("GET /api/admin/users/:id", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setupTimelineMock();
  });

  it("returns 401 when not authenticated", async () => {
    const error = new Error("Authentication required");
    (error as unknown as { statusCode: number }).statusCode = 401;
    mockRequireAdmin.mockRejectedValue(error);

    const response = await GET(
      makeRequest() as any,
      { params: makeParams("user-1") } as any,
    );
    const body = await response.json();

    expect(response.status).toBe(401);
    expect(body.error).toBe("Authentication required");
  });

  it("returns 403 when not admin", async () => {
    const error = new Error("Insufficient permissions");
    (error as unknown as { statusCode: number }).statusCode = 403;
    mockRequireAdmin.mockRejectedValue(error);

    const response = await GET(
      makeRequest() as any,
      { params: makeParams("user-1") } as any,
    );
    const body = await response.json();

    expect(response.status).toBe(403);
    expect(body.error).toBe("Insufficient permissions");
  });

  it("returns 404 when user not found", async () => {
    mockRequireAdmin.mockResolvedValue({
      user: { id: "admin-1", role: "admin" },
    });
    mockGetUserProfile.mockRejectedValue(new Error("User not found"));

    const response = await GET(
      makeRequest() as any,
      { params: makeParams("nonexistent") } as any,
    );
    const body = await response.json();

    expect(response.status).toBe(404);
    expect(body.error.code).toBe("NOT_FOUND");
  });

  it("returns complete user data for valid request", async () => {
    mockRequireAdmin.mockResolvedValue({
      user: { id: "admin-1", role: "admin" },
    });
    mockGetUserProfile.mockResolvedValue(MOCK_PROFILE);
    mockGetDashboardData.mockResolvedValue(MOCK_DASHBOARD);
    mockGetCourseProgress.mockResolvedValue(MOCK_COURSE_PROGRESS);
    mockListModulesWithStatus.mockResolvedValue(MOCK_MODULES);

    const response = await GET(
      makeRequest() as any,
      { params: makeParams("user-1") } as any,
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.profile).toEqual(MOCK_PROFILE);
    expect(body.dashboard).toEqual(MOCK_DASHBOARD);
    expect(body.courseProgress).toEqual(MOCK_COURSE_PROGRESS);
    expect(body.courseModules).toEqual(MOCK_MODULES);
    expect(body.timeline).toBeDefined();
    expect(Array.isArray(body.timeline)).toBe(true);
  });

  it("fetches dashboard data with 52 weeks", async () => {
    mockRequireAdmin.mockResolvedValue({
      user: { id: "admin-1", role: "admin" },
    });
    mockGetUserProfile.mockResolvedValue(MOCK_PROFILE);
    mockGetDashboardData.mockResolvedValue(MOCK_DASHBOARD);
    mockGetCourseProgress.mockResolvedValue(MOCK_COURSE_PROGRESS);
    mockListModulesWithStatus.mockResolvedValue([]);

    await GET(
      makeRequest() as any,
      { params: makeParams("user-1") } as any,
    );

    expect(mockGetDashboardData).toHaveBeenCalledWith("user-1", 52);
  });

  it("passes user ID to course progress", async () => {
    mockRequireAdmin.mockResolvedValue({
      user: { id: "admin-1", role: "admin" },
    });
    mockGetUserProfile.mockResolvedValue(MOCK_PROFILE);
    mockGetDashboardData.mockResolvedValue(MOCK_DASHBOARD);
    mockGetCourseProgress.mockResolvedValue(MOCK_COURSE_PROGRESS);
    mockListModulesWithStatus.mockResolvedValue([]);

    await GET(
      makeRequest() as any,
      { params: makeParams("user-1") } as any,
    );

    expect(mockGetCourseProgress).toHaveBeenCalledWith("user-1");
    expect(mockListModulesWithStatus).toHaveBeenCalledWith("user-1", true);
  });

  it("handles empty data for deactivated user", async () => {
    const deactivatedProfile = {
      ...MOCK_PROFILE,
      status: "inactive" as const,
    };
    mockRequireAdmin.mockResolvedValue({
      user: { id: "admin-1", role: "admin" },
    });
    mockGetUserProfile.mockResolvedValue(deactivatedProfile);
    mockGetDashboardData.mockResolvedValue({
      ...MOCK_DASHBOARD,
      current_scenario: null,
      hec_trend: [],
      measurement_trend: [],
    });
    mockGetCourseProgress.mockResolvedValue({
      totalModules: 0,
      viewedModules: 0,
      completedModules: 0,
      completionPercentage: 0,
    });
    mockListModulesWithStatus.mockResolvedValue([]);

    const response = await GET(
      makeRequest() as any,
      { params: makeParams("user-1") } as any,
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.profile.status).toBe("inactive");
    expect(body.dashboard.current_scenario).toBeNull();
    expect(body.courseProgress.totalModules).toBe(0);
    expect(body.timeline).toEqual([]);
  });

  it("returns 500 on unexpected error", async () => {
    mockRequireAdmin.mockResolvedValue({
      user: { id: "admin-1", role: "admin" },
    });
    mockGetUserProfile.mockRejectedValue(new Error("DB connection error"));

    const response = await GET(
      makeRequest() as any,
      { params: makeParams("user-1") } as any,
    );
    const body = await response.json();

    expect(response.status).toBe(500);
    expect(body.error.code).toBe("INTERNAL_ERROR");
  });
});

describe("POST /api/admin/users/:id", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 401 when not authenticated", async () => {
    const error = new Error("Authentication required");
    (error as unknown as { statusCode: number }).statusCode = 401;
    mockRequireAdmin.mockRejectedValue(error);

    const response = await POST(
      makeRequest("POST", {
        action: "send_notification",
        title: "Hello",
        body: "World",
      }) as any,
      { params: makeParams("user-1") } as any,
    );
    const json = await response.json();

    expect(response.status).toBe(401);
    expect(json.error).toBe("Authentication required");
  });

  it("returns 400 for missing title", async () => {
    mockRequireAdmin.mockResolvedValue({
      user: { id: "admin-1", role: "admin" },
    });

    const response = await POST(
      makeRequest("POST", { action: "send_notification", body: "text" }) as any,
      { params: makeParams("user-1") } as any,
    );
    const json = await response.json();

    expect(response.status).toBe(400);
    expect(json.error).toContain("title and body are required");
  });

  it("returns 400 for missing body", async () => {
    mockRequireAdmin.mockResolvedValue({
      user: { id: "admin-1", role: "admin" },
    });

    const response = await POST(
      makeRequest("POST", {
        action: "send_notification",
        title: "Hello",
      }) as any,
      { params: makeParams("user-1") } as any,
    );
    const json = await response.json();

    expect(response.status).toBe(400);
    expect(json.error).toContain("title and body are required");
  });

  it("returns 400 for unknown action", async () => {
    mockRequireAdmin.mockResolvedValue({
      user: { id: "admin-1", role: "admin" },
    });

    const response = await POST(
      makeRequest("POST", { action: "unknown_action" }) as any,
      { params: makeParams("user-1") } as any,
    );
    const json = await response.json();

    expect(response.status).toBe(400);
    expect(json.error).toBe("Unknown action");
  });

  it("creates notification successfully", async () => {
    mockRequireAdmin.mockResolvedValue({
      user: { id: "admin-1", role: "admin" },
    });

    const mockNotification = {
      id: "notif-1",
      userId: "user-1",
      type: "coach_message",
      title: "Coaching Message",
      body: "Great progress this week!",
      isRead: false,
      emailSent: false,
      createdAt: new Date(),
    };

    const insertChain = {
      values: vi.fn().mockReturnThis(),
      returning: vi.fn().mockResolvedValue([mockNotification]),
    };
    mockInsert.mockReturnValue(insertChain);

    const response = await POST(
      makeRequest("POST", {
        action: "send_notification",
        title: "Coaching Message",
        body: "Great progress this week!",
      }) as any,
      { params: makeParams("user-1") } as any,
    );
    const json = await response.json();

    expect(response.status).toBe(201);
    expect(json.notification).toBeDefined();
    expect(json.notification.type).toBe("coach_message");
    expect(json.notification.title).toBe("Coaching Message");
  });

  it("returns 500 when notification insert fails", async () => {
    mockRequireAdmin.mockResolvedValue({
      user: { id: "admin-1", role: "admin" },
    });

    const insertChain = {
      values: vi.fn().mockReturnThis(),
      returning: vi.fn().mockRejectedValue(new Error("DB error")),
    };
    mockInsert.mockReturnValue(insertChain);

    const response = await POST(
      makeRequest("POST", {
        action: "send_notification",
        title: "Test",
        body: "Test body",
      }) as any,
      { params: makeParams("user-1") } as any,
    );
    const json = await response.json();

    expect(response.status).toBe(500);
    expect(json.error).toBe("Failed to send notification");
  });

  it("returns 400 for invalid request body", async () => {
    mockRequireAdmin.mockResolvedValue({
      user: { id: "admin-1", role: "admin" },
    });

    const badRequest = new Request(
      "http://localhost/api/admin/users/user-1",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "not valid json{",
      },
    );

    const response = await POST(
      badRequest as any,
      { params: makeParams("user-1") } as any,
    );
    const json = await response.json();

    expect(response.status).toBe(400);
    expect(json.error).toBe("Invalid request body");
  });
});
