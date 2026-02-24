import { describe, expect, it, vi, beforeEach } from "vitest";

// Mock auth
const mockRequireAuth = vi.fn();
vi.mock("@/lib/auth/session", () => ({
  requireAuth: () => mockRequireAuth(),
  handleAuthError: (error: unknown) => {
    if (error && (error as { statusCode?: number }).statusCode === 401) {
      return Response.json(
        { error: "Authentication required" },
        { status: 401 },
      );
    }
    return null;
  },
  AuthenticationError: class AuthenticationError extends Error {
    statusCode = 401;
    constructor(msg = "Authentication required") {
      super(msg);
      this.name = "AuthenticationError";
    }
  },
}));

// Mock dashboard service
const mockGetDashboardData = vi.fn();
vi.mock("@/lib/tracking/dashboard", () => ({
  getDashboardData: (...args: unknown[]) => mockGetDashboardData(...args),
}));

import { GET } from "../route";

const BASE_URL = "http://localhost/api/tracking/dashboard";

function makeRequest(params?: Record<string, string>): Request {
  const url = new URL(BASE_URL);
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      url.searchParams.set(key, value);
    }
  }
  return new Request(url.toString());
}

const EMPTY_DASHBOARD = {
  current_scenario: null,
  latest_assessment: null,
  hec_trend: [],
  measurement_trend: [],
  vitality_latest: null,
  meal_compliance: { this_week: null, last_week: null },
};

const FULL_DASHBOARD = {
  current_scenario: {
    number: 1,
    label: "HEC in check. Losing inches/weight.",
    weeks_in_scenario: 3,
  },
  latest_assessment: {
    id: "a-1",
    week_of: "2026-02-16",
    hunger: 7,
    energy: 8,
    cravings: 6,
    total_hec: 21,
    hec_status: "great",
    sleep: 7,
    mood: 6,
    skin: 5,
    digestion: 7,
    pain: 8,
    stress_management: 6,
    total_vitality: 39,
    scenario: 1,
    created_at: "2026-02-20T00:00:00.000Z",
  },
  hec_trend: [
    { week_of: "2026-02-09", total_hec: 18 },
    { week_of: "2026-02-16", total_hec: 21 },
  ],
  measurement_trend: [
    { week_of: "2026-02-09", weight: 170.0, total_inches: 115.0 },
    { week_of: "2026-02-16", weight: 168.5, total_inches: 113.5 },
  ],
  vitality_latest: {
    sleep: 7,
    mood: 6,
    skin: 5,
    digestion: 7,
    pain: 8,
    stress_management: 6,
  },
  meal_compliance: {
    this_week: 0.85,
    last_week: 0.78,
  },
};

describe("GET /api/tracking/dashboard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // --- Auth ---

  it("returns 401 when not authenticated", async () => {
    const error = new Error("Authentication required");
    (error as unknown as { statusCode: number }).statusCode = 401;
    mockRequireAuth.mockRejectedValue(error);

    const response = await GET(makeRequest() as any);
    const body = await response.json();

    expect(response.status).toBe(401);
    expect(body.error).toBe("Authentication required");
  });

  // --- Parameter validation ---

  it("returns 400 for non-numeric weeks parameter", async () => {
    mockRequireAuth.mockResolvedValue({ user: { id: "user-1", role: "user", status: "active" } });

    const response = await GET(makeRequest({ weeks: "abc" }) as any);
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.code).toBe("INVALID_PARAMETER");
    expect(body.error.message).toContain("weeks must be a positive integer");
  });

  it("returns 400 for negative weeks parameter", async () => {
    mockRequireAuth.mockResolvedValue({ user: { id: "user-1", role: "user", status: "active" } });

    const response = await GET(makeRequest({ weeks: "-5" }) as any);
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.code).toBe("INVALID_PARAMETER");
  });

  it("returns 400 for zero weeks parameter", async () => {
    mockRequireAuth.mockResolvedValue({ user: { id: "user-1", role: "user", status: "active" } });

    const response = await GET(makeRequest({ weeks: "0" }) as any);
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.code).toBe("INVALID_PARAMETER");
  });

  // --- Default behavior ---

  it("returns dashboard data with default 12 weeks", async () => {
    mockRequireAuth.mockResolvedValue({ user: { id: "user-1", role: "user", status: "active" } });
    mockGetDashboardData.mockResolvedValue(FULL_DASHBOARD);

    const response = await GET(makeRequest() as any);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(mockGetDashboardData).toHaveBeenCalledWith("user-1", 12);
    expect(body.current_scenario).toBeDefined();
    expect(body.current_scenario.number).toBe(1);
    expect(body.current_scenario.weeks_in_scenario).toBe(3);
    expect(body.latest_assessment).toBeDefined();
    expect(body.hec_trend).toHaveLength(2);
    expect(body.measurement_trend).toHaveLength(2);
    expect(body.vitality_latest).toBeDefined();
    expect(body.meal_compliance.this_week).toBe(0.85);
    expect(body.meal_compliance.last_week).toBe(0.78);
  });

  it("passes custom weeks parameter to service", async () => {
    mockRequireAuth.mockResolvedValue({ user: { id: "user-1", role: "user", status: "active" } });
    mockGetDashboardData.mockResolvedValue(FULL_DASHBOARD);

    const response = await GET(makeRequest({ weeks: "4" }) as any);

    expect(response.status).toBe(200);
    expect(mockGetDashboardData).toHaveBeenCalledWith("user-1", 4);
  });

  it("caps weeks at 52", async () => {
    mockRequireAuth.mockResolvedValue({ user: { id: "user-1", role: "user", status: "active" } });
    mockGetDashboardData.mockResolvedValue(FULL_DASHBOARD);

    await GET(makeRequest({ weeks: "100" }) as any);

    expect(mockGetDashboardData).toHaveBeenCalledWith("user-1", 52);
  });

  // --- New user (empty state) ---

  it("returns empty dashboard for new user with no data", async () => {
    mockRequireAuth.mockResolvedValue({ user: { id: "user-new", role: "user", status: "active" } });
    mockGetDashboardData.mockResolvedValue(EMPTY_DASHBOARD);

    const response = await GET(makeRequest() as any);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.current_scenario).toBeNull();
    expect(body.latest_assessment).toBeNull();
    expect(body.hec_trend).toEqual([]);
    expect(body.measurement_trend).toEqual([]);
    expect(body.vitality_latest).toBeNull();
    expect(body.meal_compliance.this_week).toBeNull();
    expect(body.meal_compliance.last_week).toBeNull();
  });

  // --- Partial data ---

  it("handles partial data (assessments but no measurements)", async () => {
    mockRequireAuth.mockResolvedValue({ user: { id: "user-1", role: "user", status: "active" } });
    const partial = {
      ...FULL_DASHBOARD,
      measurement_trend: [],
      meal_compliance: { this_week: null, last_week: null },
    };
    mockGetDashboardData.mockResolvedValue(partial);

    const response = await GET(makeRequest() as any);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.hec_trend).toHaveLength(2);
    expect(body.measurement_trend).toEqual([]);
    expect(body.meal_compliance.this_week).toBeNull();
  });

  it("handles partial data (no scenario detected)", async () => {
    mockRequireAuth.mockResolvedValue({ user: { id: "user-1", role: "user", status: "active" } });
    const partial = {
      ...FULL_DASHBOARD,
      current_scenario: null,
    };
    mockGetDashboardData.mockResolvedValue(partial);

    const response = await GET(makeRequest() as any);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.current_scenario).toBeNull();
    expect(body.latest_assessment).toBeDefined();
  });

  // --- Large week range ---

  it("handles large week range (52 weeks)", async () => {
    mockRequireAuth.mockResolvedValue({ user: { id: "user-1", role: "user", status: "active" } });
    const manyWeeks = {
      ...FULL_DASHBOARD,
      hec_trend: Array.from({ length: 52 }, (_, i) => ({
        week_of: `2025-${String(Math.floor(i / 4) + 1).padStart(2, "0")}-${String((i % 4) * 7 + 1).padStart(2, "0")}`,
        total_hec: 15 + Math.floor(Math.random() * 10),
      })),
      measurement_trend: Array.from({ length: 52 }, (_, i) => ({
        week_of: `2025-${String(Math.floor(i / 4) + 1).padStart(2, "0")}-${String((i % 4) * 7 + 1).padStart(2, "0")}`,
        weight: 170 - i * 0.3,
        total_inches: 115 - i * 0.2,
      })),
    };
    mockGetDashboardData.mockResolvedValue(manyWeeks);

    const response = await GET(makeRequest({ weeks: "52" }) as any);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(mockGetDashboardData).toHaveBeenCalledWith("user-1", 52);
    expect(body.hec_trend).toHaveLength(52);
    expect(body.measurement_trend).toHaveLength(52);
  });

  // --- Error handling ---

  it("returns 500 when service throws", async () => {
    mockRequireAuth.mockResolvedValue({ user: { id: "user-1", role: "user", status: "active" } });
    mockGetDashboardData.mockRejectedValue(new Error("DB connection error"));

    const response = await GET(makeRequest() as any);
    const body = await response.json();

    expect(response.status).toBe(500);
    expect(body.error).toBe("Failed to retrieve dashboard data. Please try again.");
  });

  // --- Auth scoping ---

  it("passes authenticated user ID to service (auth-scoped)", async () => {
    mockRequireAuth.mockResolvedValue({ user: { id: "user-42", role: "user", status: "active" } });
    mockGetDashboardData.mockResolvedValue(EMPTY_DASHBOARD);

    await GET(makeRequest() as any);

    expect(mockGetDashboardData).toHaveBeenCalledWith("user-42", 12);
  });

  it("different users get different data (auth-scoped isolation)", async () => {
    mockRequireAuth.mockResolvedValue({ user: { id: "user-A", role: "user", status: "active" } });
    mockGetDashboardData.mockResolvedValue(FULL_DASHBOARD);

    await GET(makeRequest() as any);

    expect(mockGetDashboardData).toHaveBeenCalledWith("user-A", 12);

    vi.clearAllMocks();
    mockRequireAuth.mockResolvedValue({ user: { id: "user-B", role: "user", status: "active" } });
    mockGetDashboardData.mockResolvedValue(EMPTY_DASHBOARD);

    await GET(makeRequest() as any);

    expect(mockGetDashboardData).toHaveBeenCalledWith("user-B", 12);
  });
});
