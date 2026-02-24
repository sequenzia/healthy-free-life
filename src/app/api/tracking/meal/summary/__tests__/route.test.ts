import { NextRequest } from "next/server";
import { describe, expect, it, vi, beforeEach } from "vitest";

// Mock auth
const mockAuth = vi.fn();
vi.mock("@/auth", () => ({
  auth: () => mockAuth(),
}));

// Mock meal queries
const mockGetMonthlySummary = vi.fn();
vi.mock("@/lib/tracking/meal-queries", () => ({
  getMonthlySummary: (...args: unknown[]) => mockGetMonthlySummary(...args),
}));

import { GET } from "../route";

function makeRequest(url: string): NextRequest {
  return new NextRequest(url, { method: "GET" });
}

describe("GET /api/tracking/meal/summary", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 401 when not authenticated", async () => {
    mockAuth.mockResolvedValue(null);

    const request = makeRequest(
      "http://localhost/api/tracking/meal/summary?year=2026&month=2",
    );

    const response = await GET(request);
    expect(response.status).toBe(401);
  });

  it("returns monthly summary for the specified year/month", async () => {
    mockAuth.mockResolvedValue({ user: { id: "user-1" } });

    const mockSummary = [
      { date: "2026-02-01", totalMeals: 3, compliantMeals: 2, hasSnack: false },
      { date: "2026-02-02", totalMeals: 4, compliantMeals: 4, hasSnack: true },
      { date: "2026-02-03", totalMeals: 3, compliantMeals: 3, hasSnack: false },
    ];
    mockGetMonthlySummary.mockResolvedValue(mockSummary);

    const request = makeRequest(
      "http://localhost/api/tracking/meal/summary?year=2026&month=2",
    );

    const response = await GET(request);
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.year).toBe(2026);
    expect(body.month).toBe(2);
    expect(body.days).toHaveLength(3);
    expect(body.days[0]).toEqual({
      date: "2026-02-01",
      totalMeals: 3,
      compliantMeals: 2,
      hasSnack: false,
    });
    expect(mockGetMonthlySummary).toHaveBeenCalledWith("user-1", 2026, 2);
  });

  it("defaults to current month when no params provided", async () => {
    mockAuth.mockResolvedValue({ user: { id: "user-1" } });
    mockGetMonthlySummary.mockResolvedValue([]);

    const request = makeRequest("http://localhost/api/tracking/meal/summary");

    const response = await GET(request);
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.year).toBeDefined();
    expect(body.month).toBeDefined();
    expect(body.days).toEqual([]);
  });

  it("returns 400 for invalid year", async () => {
    mockAuth.mockResolvedValue({ user: { id: "user-1" } });

    const request = makeRequest(
      "http://localhost/api/tracking/meal/summary?year=abc&month=2",
    );

    const response = await GET(request);
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error).toContain("year");
  });

  it("returns 400 for invalid month (0)", async () => {
    mockAuth.mockResolvedValue({ user: { id: "user-1" } });

    const request = makeRequest(
      "http://localhost/api/tracking/meal/summary?year=2026&month=0",
    );

    const response = await GET(request);
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error).toContain("month");
  });

  it("returns 400 for invalid month (13)", async () => {
    mockAuth.mockResolvedValue({ user: { id: "user-1" } });

    const request = makeRequest(
      "http://localhost/api/tracking/meal/summary?year=2026&month=13",
    );

    const response = await GET(request);
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error).toContain("month");
  });

  it("returns 500 when query fails", async () => {
    mockAuth.mockResolvedValue({ user: { id: "user-1" } });
    mockGetMonthlySummary.mockRejectedValue(new Error("DB error"));

    const request = makeRequest(
      "http://localhost/api/tracking/meal/summary?year=2026&month=2",
    );

    const response = await GET(request);
    expect(response.status).toBe(500);
  });
});
