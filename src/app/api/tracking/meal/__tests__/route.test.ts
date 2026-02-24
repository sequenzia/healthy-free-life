import { NextRequest } from "next/server";
import { describe, expect, it, vi, beforeEach } from "vitest";

// Mock auth
const mockAuth = vi.fn();
vi.mock("@/auth", () => ({
  auth: () => mockAuth(),
}));

// Mock meal queries
const mockUpsertMealEntry = vi.fn();
const mockGetMealsByDate = vi.fn();
const mockGetMealsByDateRange = vi.fn();
const mockValidateMealEntry = vi.fn();

vi.mock("@/lib/tracking/meal-queries", () => ({
  validateMealEntry: (...args: unknown[]) => mockValidateMealEntry(...args),
  upsertMealEntry: (...args: unknown[]) => mockUpsertMealEntry(...args),
  getMealsByDate: (...args: unknown[]) => mockGetMealsByDate(...args),
  getMealsByDateRange: (...args: unknown[]) => mockGetMealsByDateRange(...args),
}));

import { POST, GET } from "../route";

function makeRequest(
  method: string,
  url: string,
  body?: Record<string, unknown>,
): NextRequest {
  const init: { method: string; headers?: Record<string, string>; body?: string } = { method };
  if (body) {
    init.headers = { "Content-Type": "application/json" };
    init.body = JSON.stringify(body);
  }
  return new NextRequest(url, init);
}

describe("POST /api/tracking/meal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockValidateMealEntry.mockReturnValue([]);
  });

  it("returns 401 when not authenticated", async () => {
    mockAuth.mockResolvedValue(null);

    const request = makeRequest("POST", "http://localhost/api/tracking/meal", {
      date: "2026-02-20",
      meal_slot: 1,
      protein: true,
      greens: true,
      fats: false,
      starch: false,
    });

    const response = await POST(request);
    expect(response.status).toBe(401);
  });

  it("returns 400 for invalid JSON body", async () => {
    mockAuth.mockResolvedValue({ user: { id: "user-1" } });

    const request = new NextRequest("http://localhost/api/tracking/meal", {
      method: "POST",
      body: "not json",
    } as { method: string; body: string });

    const response = await POST(request);
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error).toBe("Invalid request body");
  });

  it("returns 400 with validation errors for invalid meal_slot", async () => {
    mockAuth.mockResolvedValue({ user: { id: "user-1" } });
    mockValidateMealEntry.mockReturnValue([
      { field: "meal_slot", message: "Must be an integer between 1 and 5" },
    ]);

    const request = makeRequest("POST", "http://localhost/api/tracking/meal", {
      date: "2026-02-20",
      meal_slot: 10,
      protein: true,
      greens: true,
      fats: false,
      starch: false,
    });

    const response = await POST(request);
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error.code).toBe("VALIDATION_ERROR");
    expect(body.error.details).toHaveLength(1);
    expect(body.error.details[0].field).toBe("meal_slot");
  });

  it("returns 400 with field errors for invalid HEC scores", async () => {
    mockAuth.mockResolvedValue({ user: { id: "user-1" } });
    mockValidateMealEntry.mockReturnValue([
      { field: "hec_hunger", message: "Must be an integer between 1 and 10" },
      { field: "hec_energy", message: "Must be an integer between 1 and 10" },
    ]);

    const request = makeRequest("POST", "http://localhost/api/tracking/meal", {
      date: "2026-02-20",
      meal_slot: 1,
      protein: true,
      greens: true,
      fats: false,
      starch: false,
      hec_hunger: 0,
      hec_energy: 11,
    });

    const response = await POST(request);
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error.code).toBe("VALIDATION_ERROR");
    expect(body.error.details).toHaveLength(2);
    expect(body.error.details[0].field).toBe("hec_hunger");
    expect(body.error.details[1].field).toBe("hec_energy");
  });

  it("creates meal entry with ABCD checkboxes and returns formatted response", async () => {
    mockAuth.mockResolvedValue({ user: { id: "user-1" } });

    const mockEntry = {
      id: "uuid-1",
      userId: "user-1",
      date: "2026-02-20",
      mealSlot: 1,
      protein: true,
      greens: true,
      fats: true,
      starch: false,
      hecHunger: 8,
      hecEnergy: 7,
      hecCravings: 9,
      notes: "Chicken salad",
      createdAt: new Date("2026-02-20T12:00:00Z"),
      updatedAt: new Date("2026-02-20T12:00:00Z"),
    };
    mockUpsertMealEntry.mockResolvedValue(mockEntry);

    const request = makeRequest("POST", "http://localhost/api/tracking/meal", {
      date: "2026-02-20",
      meal_slot: 1,
      protein: true,
      greens: true,
      fats: true,
      starch: false,
      hec_hunger: 8,
      hec_energy: 7,
      hec_cravings: 9,
      notes: "Chicken salad",
    });

    const response = await POST(request);
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.id).toBe("uuid-1");
    expect(body.meal_slot).toBe(1);
    expect(body.protein).toBe(true);
    expect(body.greens).toBe(true);
    expect(body.fats).toBe(true);
    expect(body.starch).toBe(false);
    expect(body.hec_hunger).toBe(8);
    expect(body.hec_energy).toBe(7);
    expect(body.hec_cravings).toBe(9);
    expect(body.hec_total).toBe(24);
    expect(body.notes).toBe("Chicken salad");
    expect(body.created_at).toBe("2026-02-20T12:00:00.000Z");
  });

  it("creates meal entry without HEC (accepted)", async () => {
    mockAuth.mockResolvedValue({ user: { id: "user-1" } });

    const mockEntry = {
      id: "uuid-2",
      userId: "user-1",
      date: "2026-02-20",
      mealSlot: 2,
      protein: true,
      greens: false,
      fats: true,
      starch: false,
      hecHunger: null,
      hecEnergy: null,
      hecCravings: null,
      notes: null,
      createdAt: new Date("2026-02-20T12:00:00Z"),
      updatedAt: new Date("2026-02-20T12:00:00Z"),
    };
    mockUpsertMealEntry.mockResolvedValue(mockEntry);

    const request = makeRequest("POST", "http://localhost/api/tracking/meal", {
      date: "2026-02-20",
      meal_slot: 2,
      protein: true,
      greens: false,
      fats: true,
      starch: false,
    });

    const response = await POST(request);
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.hec_hunger).toBeNull();
    expect(body.hec_total).toBeNull();
  });

  it("accepts snack slot (5)", async () => {
    mockAuth.mockResolvedValue({ user: { id: "user-1" } });

    const mockEntry = {
      id: "uuid-3",
      userId: "user-1",
      date: "2026-02-20",
      mealSlot: 5,
      protein: true,
      greens: false,
      fats: false,
      starch: false,
      hecHunger: null,
      hecEnergy: null,
      hecCravings: null,
      notes: null,
      createdAt: new Date("2026-02-20T12:00:00Z"),
      updatedAt: new Date("2026-02-20T12:00:00Z"),
    };
    mockUpsertMealEntry.mockResolvedValue(mockEntry);

    const request = makeRequest("POST", "http://localhost/api/tracking/meal", {
      date: "2026-02-20",
      meal_slot: 5,
      protein: true,
      greens: false,
      fats: false,
      starch: false,
    });

    const response = await POST(request);
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.meal_slot).toBe(5);
  });

  it("calls upsertMealEntry for same day/slot (upsert behavior)", async () => {
    mockAuth.mockResolvedValue({ user: { id: "user-1" } });

    const mockEntry = {
      id: "uuid-1",
      userId: "user-1",
      date: "2026-02-20",
      mealSlot: 1,
      protein: true,
      greens: true,
      fats: true,
      starch: true,
      hecHunger: 7,
      hecEnergy: 8,
      hecCravings: 6,
      notes: "Updated meal",
      createdAt: new Date("2026-02-20T12:00:00Z"),
      updatedAt: new Date("2026-02-20T14:00:00Z"),
    };
    mockUpsertMealEntry.mockResolvedValue(mockEntry);

    const request = makeRequest("POST", "http://localhost/api/tracking/meal", {
      date: "2026-02-20",
      meal_slot: 1,
      protein: true,
      greens: true,
      fats: true,
      starch: true,
      hec_hunger: 7,
      hec_energy: 8,
      hec_cravings: 6,
      notes: "Updated meal",
    });

    const response = await POST(request);
    expect(response.status).toBe(200);
    expect(mockUpsertMealEntry).toHaveBeenCalledWith(
      "user-1",
      expect.objectContaining({
        date: "2026-02-20",
        mealSlot: 1,
      }),
    );
  });

  it("returns 500 when upsert fails", async () => {
    mockAuth.mockResolvedValue({ user: { id: "user-1" } });
    mockUpsertMealEntry.mockRejectedValue(new Error("DB error"));

    const request = makeRequest("POST", "http://localhost/api/tracking/meal", {
      date: "2026-02-20",
      meal_slot: 1,
      protein: true,
      greens: true,
      fats: false,
      starch: false,
    });

    const response = await POST(request);
    expect(response.status).toBe(500);
  });
});

describe("GET /api/tracking/meal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 401 when not authenticated", async () => {
    mockAuth.mockResolvedValue(null);

    const request = makeRequest(
      "GET",
      "http://localhost/api/tracking/meal?date=2026-02-20",
    );

    const response = await GET(request);
    expect(response.status).toBe(401);
  });

  it("retrieves meals for a specific date", async () => {
    mockAuth.mockResolvedValue({ user: { id: "user-1" } });

    const mockMeals = [
      {
        id: "uuid-1",
        date: "2026-02-20",
        mealSlot: 1,
        protein: true,
        greens: true,
        fats: false,
        starch: false,
        hecHunger: 8,
        hecEnergy: 7,
        hecCravings: 9,
        notes: null,
        createdAt: new Date("2026-02-20T12:00:00Z"),
      },
      {
        id: "uuid-2",
        date: "2026-02-20",
        mealSlot: 2,
        protein: true,
        greens: false,
        fats: true,
        starch: true,
        hecHunger: null,
        hecEnergy: null,
        hecCravings: null,
        notes: "Lunch",
        createdAt: new Date("2026-02-20T15:00:00Z"),
      },
    ];
    mockGetMealsByDate.mockResolvedValue(mockMeals);

    const request = makeRequest(
      "GET",
      "http://localhost/api/tracking/meal?date=2026-02-20",
    );

    const response = await GET(request);
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.date).toBe("2026-02-20");
    expect(body.meals).toHaveLength(2);
    expect(body.meals[0].meal_slot).toBe(1);
    expect(body.meals[0].hec_total).toBe(24);
    expect(body.meals[1].meal_slot).toBe(2);
    expect(body.meals[1].hec_total).toBeNull();
  });

  it("retrieves meals for a date range", async () => {
    mockAuth.mockResolvedValue({ user: { id: "user-1" } });

    const mockMeals = [
      {
        id: "uuid-1",
        date: "2026-02-18",
        mealSlot: 1,
        protein: true,
        greens: true,
        fats: false,
        starch: false,
        hecHunger: null,
        hecEnergy: null,
        hecCravings: null,
        notes: null,
        createdAt: new Date("2026-02-18T12:00:00Z"),
      },
      {
        id: "uuid-2",
        date: "2026-02-20",
        mealSlot: 1,
        protein: true,
        greens: true,
        fats: true,
        starch: false,
        hecHunger: 7,
        hecEnergy: 8,
        hecCravings: 6,
        notes: null,
        createdAt: new Date("2026-02-20T12:00:00Z"),
      },
    ];
    mockGetMealsByDateRange.mockResolvedValue(mockMeals);

    const request = makeRequest(
      "GET",
      "http://localhost/api/tracking/meal?start_date=2026-02-18&end_date=2026-02-20",
    );

    const response = await GET(request);
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.start_date).toBe("2026-02-18");
    expect(body.end_date).toBe("2026-02-20");
    expect(body.meals).toHaveLength(2);
  });

  it("returns 400 for invalid date format", async () => {
    mockAuth.mockResolvedValue({ user: { id: "user-1" } });

    const request = makeRequest(
      "GET",
      "http://localhost/api/tracking/meal?date=bad-date",
    );

    const response = await GET(request);
    expect(response.status).toBe(400);
  });

  it("returns 400 when start_date is after end_date", async () => {
    mockAuth.mockResolvedValue({ user: { id: "user-1" } });

    const request = makeRequest(
      "GET",
      "http://localhost/api/tracking/meal?start_date=2026-02-25&end_date=2026-02-20",
    );

    const response = await GET(request);
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error).toContain("start_date must be before");
  });

  it("returns today's meals when no date parameters given", async () => {
    mockAuth.mockResolvedValue({ user: { id: "user-1" } });
    mockGetMealsByDate.mockResolvedValue([]);

    const request = makeRequest("GET", "http://localhost/api/tracking/meal");

    const response = await GET(request);
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.date).toBeDefined();
    expect(body.meals).toEqual([]);
  });

  it("returns 400 for invalid date range format", async () => {
    mockAuth.mockResolvedValue({ user: { id: "user-1" } });

    const request = makeRequest(
      "GET",
      "http://localhost/api/tracking/meal?start_date=bad&end_date=2026-02-20",
    );

    const response = await GET(request);
    expect(response.status).toBe(400);
  });
});
