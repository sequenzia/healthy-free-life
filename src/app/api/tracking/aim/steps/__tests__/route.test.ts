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
}));

// Mock aim queries
const mockGetStepsWithCompletions = vi.fn();
const mockMarkStepTried = vi.fn();
const mockUnmarkStepTried = vi.fn();
vi.mock("@/lib/aim", () => ({
  getStepsWithCompletions: (...args: unknown[]) =>
    mockGetStepsWithCompletions(...args),
  markStepTried: (...args: unknown[]) => mockMarkStepTried(...args),
  unmarkStepTried: (...args: unknown[]) => mockUnmarkStepTried(...args),
  getModificationStepById: (id: string) => {
    const validIds = [
      "s1-step-1", "s1-step-2", "s1-step-3",
      "s2-step-1", "s2-step-2", "s2-step-3", "s2-step-4", "s2-step-5",
      "s3-step-1", "s3-step-2", "s3-step-3", "s3-step-4",
      "s4-step-1", "s4-step-2", "s4-step-3", "s4-step-4", "s4-step-5", "s4-step-6",
    ];
    if (validIds.includes(id)) {
      return { id, scenario: parseInt(id.charAt(1), 10), order: parseInt(id.split("-")[2], 10), title: "Test", description: "Test" };
    }
    return undefined;
  },
}));

import { GET, POST } from "../route";

const BASE_URL = "http://localhost/api/tracking/aim/steps";

function makeGetRequest(params?: Record<string, string>): Request {
  const url = new URL(BASE_URL);
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      url.searchParams.set(key, value);
    }
  }
  return new Request(url.toString());
}

function makePostRequest(body: unknown): Request {
  return new Request(BASE_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

const MOCK_STEPS = [
  { id: "s1-step-1", scenario: 1, order: 1, title: "Continue", description: "Keep going", tried: false, completedAt: null },
  { id: "s1-step-2", scenario: 1, order: 2, title: "Monitor", description: "Track progress", tried: true, completedAt: "2026-02-20T00:00:00.000Z" },
];

describe("GET /api/tracking/aim/steps", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 401 when not authenticated", async () => {
    const error = new Error("Authentication required");
    (error as unknown as { statusCode: number }).statusCode = 401;
    mockRequireAuth.mockRejectedValue(error);

    const response = await GET(makeGetRequest({ scenario: "1" }) as any);
    const body = await response.json();

    expect(response.status).toBe(401);
    expect(body.error).toBe("Authentication required");
  });

  it("returns 400 when scenario parameter is missing", async () => {
    mockRequireAuth.mockResolvedValue({ user: { id: "user-1" } });

    const response = await GET(makeGetRequest() as any);
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.code).toBe("MISSING_PARAMETER");
  });

  it("returns 400 for invalid scenario parameter", async () => {
    mockRequireAuth.mockResolvedValue({ user: { id: "user-1" } });

    const response = await GET(makeGetRequest({ scenario: "5" }) as any);
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.code).toBe("INVALID_PARAMETER");
  });

  it("returns 400 for non-numeric scenario parameter", async () => {
    mockRequireAuth.mockResolvedValue({ user: { id: "user-1" } });

    const response = await GET(makeGetRequest({ scenario: "abc" }) as any);
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.code).toBe("INVALID_PARAMETER");
  });

  it("returns 400 for zero scenario parameter", async () => {
    mockRequireAuth.mockResolvedValue({ user: { id: "user-1" } });

    const response = await GET(makeGetRequest({ scenario: "0" }) as any);
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.code).toBe("INVALID_PARAMETER");
  });

  it("returns steps for valid scenario", async () => {
    mockRequireAuth.mockResolvedValue({ user: { id: "user-1" } });
    mockGetStepsWithCompletions.mockResolvedValue(MOCK_STEPS);

    const response = await GET(makeGetRequest({ scenario: "1" }) as any);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.scenario).toBe(1);
    expect(body.steps).toHaveLength(2);
    expect(body.steps[0].tried).toBe(false);
    expect(body.steps[1].tried).toBe(true);
    expect(mockGetStepsWithCompletions).toHaveBeenCalledWith("user-1", 1);
  });

  it("returns steps for all valid scenarios (1-4)", async () => {
    mockRequireAuth.mockResolvedValue({ user: { id: "user-1" } });
    mockGetStepsWithCompletions.mockResolvedValue([]);

    for (const scenario of [1, 2, 3, 4]) {
      const response = await GET(makeGetRequest({ scenario: String(scenario) }) as any);
      const body = await response.json();

      expect(response.status).toBe(200);
      expect(body.scenario).toBe(scenario);
    }
  });

  it("returns 500 when service throws", async () => {
    mockRequireAuth.mockResolvedValue({ user: { id: "user-1" } });
    mockGetStepsWithCompletions.mockRejectedValue(new Error("DB error"));

    const response = await GET(makeGetRequest({ scenario: "1" }) as any);
    const body = await response.json();

    expect(response.status).toBe(500);
    expect(body.error).toContain("Failed to retrieve");
  });
});

describe("POST /api/tracking/aim/steps", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 401 when not authenticated", async () => {
    const error = new Error("Authentication required");
    (error as unknown as { statusCode: number }).statusCode = 401;
    mockRequireAuth.mockRejectedValue(error);

    const response = await POST(makePostRequest({ stepId: "s1-step-1", tried: true }) as any);
    const body = await response.json();

    expect(response.status).toBe(401);
    expect(body.error).toBe("Authentication required");
  });

  it("returns 400 for invalid request body", async () => {
    mockRequireAuth.mockResolvedValue({ user: { id: "user-1" } });

    const response = await POST(new Request(BASE_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "not json",
    }) as any);
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.code).toBe("INVALID_BODY");
  });

  it("returns 400 when stepId is missing", async () => {
    mockRequireAuth.mockResolvedValue({ user: { id: "user-1" } });

    const response = await POST(makePostRequest({ tried: true }) as any);
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.code).toBe("INVALID_PARAMETER");
    expect(body.error.message).toContain("stepId");
  });

  it("returns 400 when tried is missing", async () => {
    mockRequireAuth.mockResolvedValue({ user: { id: "user-1" } });

    const response = await POST(makePostRequest({ stepId: "s1-step-1" }) as any);
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.code).toBe("INVALID_PARAMETER");
    expect(body.error.message).toContain("tried");
  });

  it("returns 404 for unknown step ID", async () => {
    mockRequireAuth.mockResolvedValue({ user: { id: "user-1" } });

    const response = await POST(makePostRequest({ stepId: "nonexistent", tried: true }) as any);
    const body = await response.json();

    expect(response.status).toBe(404);
    expect(body.error.code).toBe("NOT_FOUND");
  });

  it("marks a step as tried", async () => {
    mockRequireAuth.mockResolvedValue({ user: { id: "user-1" } });
    mockMarkStepTried.mockResolvedValue({ success: true, alreadyMarked: false });

    const response = await POST(makePostRequest({ stepId: "s1-step-1", tried: true }) as any);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.success).toBe(true);
    expect(body.alreadyMarked).toBe(false);
    expect(mockMarkStepTried).toHaveBeenCalledWith("user-1", "s1-step-1");
  });

  it("unmarks a step as tried", async () => {
    mockRequireAuth.mockResolvedValue({ user: { id: "user-1" } });
    mockUnmarkStepTried.mockResolvedValue({ success: true, wasMarked: true });

    const response = await POST(makePostRequest({ stepId: "s1-step-1", tried: false }) as any);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.success).toBe(true);
    expect(body.wasMarked).toBe(true);
    expect(mockUnmarkStepTried).toHaveBeenCalledWith("user-1", "s1-step-1");
  });

  it("returns 500 when service throws", async () => {
    mockRequireAuth.mockResolvedValue({ user: { id: "user-1" } });
    mockMarkStepTried.mockRejectedValue(new Error("DB error"));

    const response = await POST(makePostRequest({ stepId: "s1-step-1", tried: true }) as any);
    const body = await response.json();

    expect(response.status).toBe(500);
    expect(body.error).toContain("Failed to update");
  });

  it("is auth-scoped to the current user", async () => {
    mockRequireAuth.mockResolvedValue({ user: { id: "user-42" } });
    mockMarkStepTried.mockResolvedValue({ success: true, alreadyMarked: false });

    await POST(makePostRequest({ stepId: "s1-step-1", tried: true }) as any);

    expect(mockMarkStepTried).toHaveBeenCalledWith("user-42", "s1-step-1");
  });
});
