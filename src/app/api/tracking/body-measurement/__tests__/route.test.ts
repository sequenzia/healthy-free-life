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

// Mock tracking service
const mockUpsert = vi.fn();
const mockGetHistory = vi.fn();
vi.mock("@/lib/tracking/body-measurement", () => ({
  validateMeasurementInput: vi.fn().mockImplementation((input: Record<string, unknown>) => {
    const errors: { field: string; message: string }[] = [];
    const warnings: { field: string; message: string }[] = [];

    if (!input.week_of || typeof input.week_of !== "string") {
      errors.push({ field: "week_of", message: "week_of is required and must be a date string (YYYY-MM-DD)" });
    } else {
      const date = new Date(input.week_of + "T00:00:00Z");
      if (isNaN(date.getTime()) || date.getUTCDay() !== 1) {
        errors.push({ field: "week_of", message: "week_of must be a valid Monday date in YYYY-MM-DD format" });
      }
    }

    const fields = ["weight", "bust", "waist", "hips", "chest", "upper_arm_left", "upper_arm_right", "thigh_left", "thigh_right"];
    for (const field of fields) {
      const value = input[field];
      if (value === null || value === undefined) continue;
      if (typeof value !== "number" || isNaN(value)) {
        errors.push({ field, message: `${field} must be a valid number` });
        continue;
      }
      if (value === 0) {
        errors.push({ field, message: "Please enter a valid measurement" });
        continue;
      }
      if (value < 0) {
        errors.push({ field, message: `${field} must be a positive number` });
        continue;
      }
      if (value > 500) {
        warnings.push({ field, message: "This seems unusually high. Please verify your entry." });
      }
    }

    return { errors, warnings };
  }),
  upsertBodyMeasurement: (...args: unknown[]) => mockUpsert(...args),
  getBodyMeasurementHistory: (...args: unknown[]) => mockGetHistory(...args),
}));

import { POST, GET } from "../route";

const AuthenticationError = (
  await import("@/lib/auth/session")
).AuthenticationError as unknown as new (msg?: string) => Error & {
  statusCode: number;
};

describe("POST /api/tracking/body-measurement", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 401 when unauthenticated", async () => {
    mockRequireAuth.mockRejectedValue(new AuthenticationError());

    const request = new Request("http://localhost/api/tracking/body-measurement", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ week_of: "2026-02-16", weight: 165 }),
    });

    const response = await POST(request as unknown as import("next/server").NextRequest);
    const body = await response.json();

    expect(response.status).toBe(401);
    expect(body.error).toBe("Authentication required");
  });

  it("returns 400 for invalid JSON body", async () => {
    mockRequireAuth.mockResolvedValue({ user: { id: "user-1" } });

    const request = new Request("http://localhost/api/tracking/body-measurement", {
      method: "POST",
      body: "not json",
    });

    const response = await POST(request as unknown as import("next/server").NextRequest);
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error).toBe("Invalid request body");
  });

  it("returns 400 with field-specific errors for missing week_of", async () => {
    mockRequireAuth.mockResolvedValue({ user: { id: "user-1" } });

    const request = new Request("http://localhost/api/tracking/body-measurement", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ weight: 165 }),
    });

    const response = await POST(request as unknown as import("next/server").NextRequest);
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.code).toBe("VALIDATION_ERROR");
    expect(body.error.details).toContainEqual(
      expect.objectContaining({ field: "week_of" }),
    );
  });

  it("returns 400 with field-specific errors for non-Monday date", async () => {
    mockRequireAuth.mockResolvedValue({ user: { id: "user-1" } });

    const request = new Request("http://localhost/api/tracking/body-measurement", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ week_of: "2026-02-17", weight: 165 }),
    });

    const response = await POST(request as unknown as import("next/server").NextRequest);
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.code).toBe("VALIDATION_ERROR");
    expect(body.error.details).toContainEqual(
      expect.objectContaining({
        field: "week_of",
        message: expect.stringContaining("Monday"),
      }),
    );
  });

  it("returns 400 for zero measurement values", async () => {
    mockRequireAuth.mockResolvedValue({ user: { id: "user-1" } });

    const request = new Request("http://localhost/api/tracking/body-measurement", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ week_of: "2026-02-16", waist: 0 }),
    });

    const response = await POST(request as unknown as import("next/server").NextRequest);
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.details).toContainEqual(
      expect.objectContaining({
        field: "waist",
        message: "Please enter a valid measurement",
      }),
    );
  });

  it("creates measurement successfully with partial fields", async () => {
    const mockResult = {
      measurement: {
        id: "m-1",
        week_of: "2026-02-16",
        weight: 165.5,
        bust: 38.0,
        waist: 32.5,
        hips: 40.0,
        chest: null,
        upper_arm_left: null,
        upper_arm_right: null,
        thigh_left: null,
        thigh_right: null,
        total_inches: 110.5,
        change_from_previous: null,
        created_at: "2026-02-22T10:00:00.000Z",
      },
      warnings: [],
    };
    mockRequireAuth.mockResolvedValue({ user: { id: "user-1" } });
    mockUpsert.mockResolvedValue(mockResult);

    const request = new Request("http://localhost/api/tracking/body-measurement", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        week_of: "2026-02-16",
        weight: 165.5,
        bust: 38.0,
        waist: 32.5,
        hips: 40.0,
      }),
    });

    const response = await POST(request as unknown as import("next/server").NextRequest);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.id).toBe("m-1");
    expect(body.total_inches).toBe(110.5);
    expect(body.change_from_previous).toBeNull();
    expect(body.warnings).toBeUndefined();
  });

  it("returns measurement with change_from_previous when not first entry", async () => {
    const mockResult = {
      measurement: {
        id: "m-2",
        week_of: "2026-02-23",
        weight: 164.0,
        bust: 37.5,
        waist: 32.0,
        hips: 39.5,
        chest: null,
        upper_arm_left: null,
        upper_arm_right: null,
        thigh_left: null,
        thigh_right: null,
        total_inches: 109.0,
        change_from_previous: {
          weight: -1.5,
          total_inches: -1.5,
          direction: "losing",
        },
        created_at: "2026-02-23T10:00:00.000Z",
      },
      warnings: [],
    };
    mockRequireAuth.mockResolvedValue({ user: { id: "user-1" } });
    mockUpsert.mockResolvedValue(mockResult);

    const request = new Request("http://localhost/api/tracking/body-measurement", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        week_of: "2026-02-23",
        weight: 164.0,
        bust: 37.5,
        waist: 32.0,
        hips: 39.5,
      }),
    });

    const response = await POST(request as unknown as import("next/server").NextRequest);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.change_from_previous).toEqual({
      weight: -1.5,
      total_inches: -1.5,
      direction: "losing",
    });
  });

  it("includes warnings in response for unrealistically high values", async () => {
    const mockResult = {
      measurement: {
        id: "m-3",
        week_of: "2026-02-16",
        weight: 501,
        bust: null,
        waist: null,
        hips: null,
        chest: null,
        upper_arm_left: null,
        upper_arm_right: null,
        thigh_left: null,
        thigh_right: null,
        total_inches: null,
        change_from_previous: null,
        created_at: "2026-02-22T10:00:00.000Z",
      },
      warnings: [
        {
          field: "weight",
          message: "This seems unusually high. Please verify your entry.",
        },
      ],
    };
    mockRequireAuth.mockResolvedValue({ user: { id: "user-1" } });
    mockUpsert.mockResolvedValue(mockResult);

    const request = new Request("http://localhost/api/tracking/body-measurement", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ week_of: "2026-02-16", weight: 501 }),
    });

    const response = await POST(request as unknown as import("next/server").NextRequest);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.warnings).toHaveLength(1);
    expect(body.warnings[0].field).toBe("weight");
  });

  it("returns 500 when database operation fails", async () => {
    mockRequireAuth.mockResolvedValue({ user: { id: "user-1" } });
    mockUpsert.mockRejectedValue(new Error("DB error"));

    const request = new Request("http://localhost/api/tracking/body-measurement", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ week_of: "2026-02-16", weight: 165 }),
    });

    const response = await POST(request as unknown as import("next/server").NextRequest);
    const body = await response.json();

    expect(response.status).toBe(500);
    expect(body.error).toBe("Failed to save measurement. Please try again.");
  });

  it("passes correct user ID and input to upsert service", async () => {
    mockRequireAuth.mockResolvedValue({ user: { id: "user-42" } });
    mockUpsert.mockResolvedValue({
      measurement: {
        id: "m-1",
        week_of: "2026-02-16",
        weight: 165,
        bust: null,
        waist: null,
        hips: null,
        chest: null,
        upper_arm_left: null,
        upper_arm_right: null,
        thigh_left: null,
        thigh_right: null,
        total_inches: null,
        change_from_previous: null,
        created_at: "2026-02-22T10:00:00.000Z",
      },
      warnings: [],
    });

    const request = new Request("http://localhost/api/tracking/body-measurement", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ week_of: "2026-02-16", weight: 165 }),
    });

    await POST(request as unknown as import("next/server").NextRequest);

    expect(mockUpsert).toHaveBeenCalledWith(
      "user-42",
      expect.objectContaining({
        week_of: "2026-02-16",
        weight: 165,
      }),
    );
  });
});

describe("GET /api/tracking/body-measurement", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 401 when unauthenticated", async () => {
    mockRequireAuth.mockRejectedValue(new AuthenticationError());

    const request = new Request("http://localhost/api/tracking/body-measurement");

    const response = await GET(request as unknown as import("next/server").NextRequest);
    const body = await response.json();

    expect(response.status).toBe(401);
    expect(body.error).toBe("Authentication required");
  });

  it("returns measurement history with default 12 weeks", async () => {
    const mockHistory = {
      measurements: [
        {
          id: "m-2",
          week_of: "2026-02-23",
          weight: 164,
          bust: 37.5,
          waist: 32,
          hips: 39.5,
          chest: null,
          upper_arm_left: null,
          upper_arm_right: null,
          thigh_left: null,
          thigh_right: null,
          total_inches: 109,
          change_from_previous: {
            weight: -1.5,
            total_inches: -1.5,
            direction: "losing",
          },
          created_at: "2026-02-23T10:00:00.000Z",
        },
        {
          id: "m-1",
          week_of: "2026-02-16",
          weight: 165.5,
          bust: 38,
          waist: 32.5,
          hips: 40,
          chest: null,
          upper_arm_left: null,
          upper_arm_right: null,
          thigh_left: null,
          thigh_right: null,
          total_inches: 110.5,
          change_from_previous: null,
          created_at: "2026-02-22T10:00:00.000Z",
        },
      ],
    };
    mockRequireAuth.mockResolvedValue({ user: { id: "user-1" } });
    mockGetHistory.mockResolvedValue(mockHistory);

    const request = new Request("http://localhost/api/tracking/body-measurement");

    const response = await GET(request as unknown as import("next/server").NextRequest);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.measurements).toHaveLength(2);
    expect(body.measurements[0].week_of).toBe("2026-02-23");
    expect(body.measurements[1].week_of).toBe("2026-02-16");
    expect(mockGetHistory).toHaveBeenCalledWith("user-1", 12);
  });

  it("passes custom weeks param to service", async () => {
    mockRequireAuth.mockResolvedValue({ user: { id: "user-1" } });
    mockGetHistory.mockResolvedValue({ measurements: [] });

    const request = new Request(
      "http://localhost/api/tracking/body-measurement?weeks=24",
    );

    await GET(request as unknown as import("next/server").NextRequest);

    expect(mockGetHistory).toHaveBeenCalledWith("user-1", 24);
  });

  it("clamps weeks param to minimum of 1", async () => {
    mockRequireAuth.mockResolvedValue({ user: { id: "user-1" } });
    mockGetHistory.mockResolvedValue({ measurements: [] });

    const request = new Request(
      "http://localhost/api/tracking/body-measurement?weeks=0",
    );

    await GET(request as unknown as import("next/server").NextRequest);

    expect(mockGetHistory).toHaveBeenCalledWith("user-1", 1);
  });

  it("clamps weeks param to maximum of 104", async () => {
    mockRequireAuth.mockResolvedValue({ user: { id: "user-1" } });
    mockGetHistory.mockResolvedValue({ measurements: [] });

    const request = new Request(
      "http://localhost/api/tracking/body-measurement?weeks=200",
    );

    await GET(request as unknown as import("next/server").NextRequest);

    expect(mockGetHistory).toHaveBeenCalledWith("user-1", 104);
  });

  it("returns descending order with first entry having no change", async () => {
    const mockHistory = {
      measurements: [
        {
          id: "m-1",
          week_of: "2026-02-16",
          weight: 165.5,
          bust: 38,
          waist: 32.5,
          hips: 40,
          chest: null,
          upper_arm_left: null,
          upper_arm_right: null,
          thigh_left: null,
          thigh_right: null,
          total_inches: 110.5,
          change_from_previous: null,
          created_at: "2026-02-22T10:00:00.000Z",
        },
      ],
    };
    mockRequireAuth.mockResolvedValue({ user: { id: "user-1" } });
    mockGetHistory.mockResolvedValue(mockHistory);

    const request = new Request("http://localhost/api/tracking/body-measurement");

    const response = await GET(request as unknown as import("next/server").NextRequest);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.measurements[0].change_from_previous).toBeNull();
  });

  it("returns 500 when database query fails", async () => {
    mockRequireAuth.mockResolvedValue({ user: { id: "user-1" } });
    mockGetHistory.mockRejectedValue(new Error("DB error"));

    const request = new Request("http://localhost/api/tracking/body-measurement");

    const response = await GET(request as unknown as import("next/server").NextRequest);
    const body = await response.json();

    expect(response.status).toBe(500);
    expect(body.error).toBe("Failed to retrieve measurements. Please try again.");
  });
});
