import { describe, expect, it, vi, beforeEach } from "vitest";

// Mock auth before importing route
const mockAuth = vi.fn();
vi.mock("@/auth", () => ({
  auth: () => mockAuth(),
}));

// Mock tracking service
const mockUpsertWeeklyAssessment = vi.fn();
const mockGetWeeklyAssessmentHistory = vi.fn();
const mockValidateAssessmentInput = vi.fn();
const mockComputeHecStatus = vi.fn();

vi.mock("@/lib/tracking", () => ({
  validateAssessmentInput: (...args: unknown[]) =>
    mockValidateAssessmentInput(...args),
  upsertWeeklyAssessment: (...args: unknown[]) =>
    mockUpsertWeeklyAssessment(...args),
  getWeeklyAssessmentHistory: (...args: unknown[]) =>
    mockGetWeeklyAssessmentHistory(...args),
  computeHecStatus: (...args: unknown[]) => mockComputeHecStatus(...args),
}));

import { POST, GET } from "../route";

const BASE_URL = "http://localhost/api/tracking/weekly-assessment";

function makeRequest(
  body: Record<string, unknown>,
  method = "POST",
): Request {
  return new Request(BASE_URL, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("POST /api/tracking/weekly-assessment", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 401 when not authenticated", async () => {
    mockAuth.mockResolvedValue(null);

    const request = makeRequest({
      week_of: "2026-02-16",
      hunger: 7,
      energy: 8,
      cravings: 6,
    });

    const response = await POST(request as any);
    const body = await response.json();

    expect(response.status).toBe(401);
    expect(body.error).toBe("Unauthorized");
  });

  it("returns 400 for invalid request body", async () => {
    mockAuth.mockResolvedValue({ user: { id: "user-1" } });

    const request = new Request(BASE_URL, {
      method: "POST",
      body: "invalid json",
    });

    const response = await POST(request as any);
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error).toBe("Invalid request body");
  });

  it("returns 400 with field-specific errors when validation fails", async () => {
    mockAuth.mockResolvedValue({ user: { id: "user-1" } });
    mockValidateAssessmentInput.mockReturnValue([
      { field: "hunger", message: "hunger must be an integer between 1 and 10" },
      { field: "week_of", message: "week_of must be a valid Monday date" },
    ]);

    const request = makeRequest({
      week_of: "not-valid",
      hunger: 0,
      energy: 8,
      cravings: 6,
    });

    const response = await POST(request as any);
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.errors).toHaveLength(2);
    expect(body.errors[0].field).toBe("hunger");
    expect(body.errors[1].field).toBe("week_of");
  });

  it("creates new assessment with valid scores", async () => {
    mockAuth.mockResolvedValue({ user: { id: "user-1" } });
    mockValidateAssessmentInput.mockReturnValue([]);
    const mockAssessment = {
      id: "a-1",
      userId: "user-1",
      weekOf: "2026-02-16",
      hunger: 7,
      energy: 8,
      cravings: 6,
      totalHec: 21,
      sleep: null,
      mood: null,
      skin: null,
      digestion: null,
      pain: null,
      stressManagement: null,
      totalVitality: null,
      scenario: null,
      createdAt: new Date("2026-02-20"),
      updatedAt: new Date("2026-02-20"),
    };
    mockUpsertWeeklyAssessment.mockResolvedValue(mockAssessment);
    mockComputeHecStatus.mockReturnValue("great");

    const request = makeRequest({
      week_of: "2026-02-16",
      hunger: 7,
      energy: 8,
      cravings: 6,
    });

    const response = await POST(request as any);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.assessment).toBeDefined();
    expect(body.assessment.hecStatus).toBe("great");
    expect(mockUpsertWeeklyAssessment).toHaveBeenCalledWith("user-1", {
      week_of: "2026-02-16",
      hunger: 7,
      energy: 8,
      cravings: 6,
      sleep: null,
      mood: null,
      skin: null,
      digestion: null,
      pain: null,
      stress_management: null,
    });
  });

  it("creates assessment with optional vitality scores", async () => {
    mockAuth.mockResolvedValue({ user: { id: "user-1" } });
    mockValidateAssessmentInput.mockReturnValue([]);
    const mockAssessment = {
      id: "a-2",
      userId: "user-1",
      weekOf: "2026-02-16",
      hunger: 7,
      energy: 8,
      cravings: 6,
      totalHec: 21,
      sleep: 8,
      mood: 7,
      skin: null,
      digestion: null,
      pain: null,
      stressManagement: null,
      totalVitality: null,
      scenario: null,
      createdAt: new Date("2026-02-20"),
      updatedAt: new Date("2026-02-20"),
    };
    mockUpsertWeeklyAssessment.mockResolvedValue(mockAssessment);
    mockComputeHecStatus.mockReturnValue("great");

    const request = makeRequest({
      week_of: "2026-02-16",
      hunger: 7,
      energy: 8,
      cravings: 6,
      sleep: 8,
      mood: 7,
    });

    const response = await POST(request as any);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.assessment).toBeDefined();
    expect(mockUpsertWeeklyAssessment).toHaveBeenCalledWith(
      "user-1",
      expect.objectContaining({
        sleep: 8,
        mood: 7,
        skin: null,
      }),
    );
  });

  it("returns 500 when upsert fails", async () => {
    mockAuth.mockResolvedValue({ user: { id: "user-1" } });
    mockValidateAssessmentInput.mockReturnValue([]);
    mockUpsertWeeklyAssessment.mockRejectedValue(new Error("DB error"));

    const request = makeRequest({
      week_of: "2026-02-16",
      hunger: 7,
      energy: 8,
      cravings: 6,
    });

    const response = await POST(request as any);
    const body = await response.json();

    expect(response.status).toBe(500);
    expect(body.error).toBe("Failed to save assessment. Please try again.");
  });
});

describe("GET /api/tracking/weekly-assessment", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 401 when not authenticated", async () => {
    mockAuth.mockResolvedValue(null);

    const request = new Request(BASE_URL);

    const response = await GET(request as any);
    const body = await response.json();

    expect(response.status).toBe(401);
    expect(body.error).toBe("Unauthorized");
  });

  it("returns assessment history with default 12 weeks", async () => {
    mockAuth.mockResolvedValue({ user: { id: "user-1" } });
    const mockAssessments = [
      {
        id: "a-2",
        weekOf: "2026-02-16",
        hunger: 8,
        energy: 9,
        cravings: 7,
        totalHec: 24,
        hecStatus: "great",
      },
      {
        id: "a-1",
        weekOf: "2026-02-09",
        hunger: 5,
        energy: 4,
        cravings: 4,
        totalHec: 13,
        hecStatus: "out_of_check",
      },
    ];
    mockGetWeeklyAssessmentHistory.mockResolvedValue(mockAssessments);

    const request = new Request(BASE_URL);

    const response = await GET(request as any);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.assessments).toHaveLength(2);
    expect(body.assessments[0].weekOf).toBe("2026-02-16");
    expect(body.assessments[1].weekOf).toBe("2026-02-09");
    expect(mockGetWeeklyAssessmentHistory).toHaveBeenCalledWith("user-1", 12);
  });

  it("accepts custom weeks parameter", async () => {
    mockAuth.mockResolvedValue({ user: { id: "user-1" } });
    mockGetWeeklyAssessmentHistory.mockResolvedValue([]);

    const request = new Request(`${BASE_URL}?weeks=4`);

    const response = await GET(request as any);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.assessments).toHaveLength(0);
    expect(mockGetWeeklyAssessmentHistory).toHaveBeenCalledWith("user-1", 4);
  });

  it("caps weeks at 52", async () => {
    mockAuth.mockResolvedValue({ user: { id: "user-1" } });
    mockGetWeeklyAssessmentHistory.mockResolvedValue([]);

    const request = new Request(`${BASE_URL}?weeks=100`);

    await GET(request as any);

    expect(mockGetWeeklyAssessmentHistory).toHaveBeenCalledWith("user-1", 52);
  });

  it("enforces minimum weeks of 1", async () => {
    mockAuth.mockResolvedValue({ user: { id: "user-1" } });
    mockGetWeeklyAssessmentHistory.mockResolvedValue([]);

    const request = new Request(`${BASE_URL}?weeks=0`);

    await GET(request as any);

    expect(mockGetWeeklyAssessmentHistory).toHaveBeenCalledWith("user-1", 1);
  });

  it("returns empty array for first-week empty state", async () => {
    mockAuth.mockResolvedValue({ user: { id: "user-1" } });
    mockGetWeeklyAssessmentHistory.mockResolvedValue([]);

    const request = new Request(BASE_URL);

    const response = await GET(request as any);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.assessments).toEqual([]);
  });

  it("returns 500 when retrieval fails", async () => {
    mockAuth.mockResolvedValue({ user: { id: "user-1" } });
    mockGetWeeklyAssessmentHistory.mockRejectedValue(new Error("DB error"));

    const request = new Request(BASE_URL);

    const response = await GET(request as any);
    const body = await response.json();

    expect(response.status).toBe(500);
    expect(body.error).toBe(
      "Failed to retrieve assessments. Please try again.",
    );
  });
});
