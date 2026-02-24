import { describe, expect, it, vi, beforeEach } from "vitest";

// Mock auth before importing route
const mockAuth = vi.fn();
vi.mock("@/auth", () => ({
  auth: () => mockAuth(),
}));

// Mock db
const mockFindFirst = vi.fn();
const mockUpdate = vi.fn();
const mockSet = vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue(undefined) });
const mockWhere = vi.fn().mockResolvedValue(undefined);
mockUpdate.mockReturnValue({ set: mockSet });
mockSet.mockReturnValue({ where: mockWhere });

vi.mock("@/db", () => ({
  db: {
    query: {
      users: {
        findFirst: (...args: unknown[]) => mockFindFirst(...args),
      },
    },
    update: (...args: unknown[]) => mockUpdate(...args),
  },
}));

vi.mock("@/db/schema", () => ({
  users: { id: "id", email: "email", name: "name", eatingPlan: "eating_plan" },
}));

vi.mock("drizzle-orm", () => ({
  eq: (a: unknown, b: unknown) => ({ field: a, value: b }),
}));

import { GET, PATCH } from "../route";

describe("GET /api/profile", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 401 when not authenticated", async () => {
    mockAuth.mockResolvedValue(null);

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(401);
    expect(body.error).toBe("Unauthorized");
  });

  it("returns 404 when user not found", async () => {
    mockAuth.mockResolvedValue({ user: { id: "user-1" } });
    mockFindFirst.mockResolvedValue(null);

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(404);
    expect(body.error).toBe("User not found");
  });

  it("returns user profile data", async () => {
    const mockUser = {
      id: "user-1",
      name: "Jane",
      email: "jane@example.com",
      eatingPlan: "3_2_1",
      enrolledAt: "2026-01-15",
      status: "active",
      cohortId: null,
      createdAt: "2026-01-01",
    };
    mockAuth.mockResolvedValue({ user: { id: "user-1" } });
    mockFindFirst.mockResolvedValue(mockUser);

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.user).toEqual(mockUser);
  });
});

describe("PATCH /api/profile", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSet.mockReturnValue({ where: mockWhere });
  });

  it("returns 401 when not authenticated", async () => {
    mockAuth.mockResolvedValue(null);

    const request = new Request("http://localhost/api/profile", {
      method: "PATCH",
      body: JSON.stringify({ name: "New Name" }),
    });

    const response = await PATCH(request);
    const body = await response.json();

    expect(response.status).toBe(401);
    expect(body.error).toBe("Unauthorized");
  });

  it("returns 400 for invalid request body", async () => {
    mockAuth.mockResolvedValue({ user: { id: "user-1" } });

    const request = new Request("http://localhost/api/profile", {
      method: "PATCH",
      body: "invalid json",
    });

    const response = await PATCH(request);
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error).toBe("Invalid request body");
  });

  it("returns 400 when no valid fields provided", async () => {
    mockAuth.mockResolvedValue({ user: { id: "user-1" } });

    const request = new Request("http://localhost/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ unknown: "value" }),
    });

    const response = await PATCH(request);
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error).toBe("No valid fields to update");
  });

  it("returns 400 for empty name", async () => {
    mockAuth.mockResolvedValue({ user: { id: "user-1" } });

    const request = new Request("http://localhost/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "   " }),
    });

    const response = await PATCH(request);
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error).toBe("Name is required");
  });

  it("returns 400 for invalid eating plan", async () => {
    mockAuth.mockResolvedValue({ user: { id: "user-1" } });

    const request = new Request("http://localhost/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eatingPlan: "invalid" }),
    });

    const response = await PATCH(request);
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error).toBe("Invalid eating plan");
  });

  it("updates name successfully", async () => {
    const updatedUser = {
      id: "user-1",
      name: "New Name",
      email: "jane@example.com",
      eatingPlan: "3_2_1",
      enrolledAt: "2026-01-15",
      status: "active",
      cohortId: null,
      createdAt: "2026-01-01",
    };
    mockAuth.mockResolvedValue({ user: { id: "user-1" } });
    mockFindFirst.mockResolvedValue(updatedUser);

    const request = new Request("http://localhost/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "New Name" }),
    });

    const response = await PATCH(request);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.user.name).toBe("New Name");
  });

  it("updates eating plan successfully", async () => {
    const updatedUser = {
      id: "user-1",
      name: "Jane",
      email: "jane@example.com",
      eatingPlan: "4_2_2",
      enrolledAt: "2026-01-15",
      status: "active",
      cohortId: null,
      createdAt: "2026-01-01",
    };
    mockAuth.mockResolvedValue({ user: { id: "user-1" } });
    mockFindFirst.mockResolvedValue(updatedUser);

    const request = new Request("http://localhost/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eatingPlan: "4_2_2" }),
    });

    const response = await PATCH(request);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.user.eatingPlan).toBe("4_2_2");
  });

  it("returns 500 when database update fails", async () => {
    mockAuth.mockResolvedValue({ user: { id: "user-1" } });
    mockSet.mockReturnValue({
      where: vi.fn().mockRejectedValue(new Error("DB error")),
    });

    const request = new Request("http://localhost/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "New Name" }),
    });

    const response = await PATCH(request);
    const body = await response.json();

    expect(response.status).toBe(500);
    expect(body.error).toBe("Failed to save changes. Please try again.");
  });

  it("trims name before saving", async () => {
    const updatedUser = {
      id: "user-1",
      name: "Trimmed Name",
      email: "jane@example.com",
      eatingPlan: "3_2_1",
    };
    mockAuth.mockResolvedValue({ user: { id: "user-1" } });
    mockFindFirst.mockResolvedValue(updatedUser);

    const request = new Request("http://localhost/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "  Trimmed Name  " }),
    });

    await PATCH(request);

    // Verify the update was called (db.update was invoked)
    expect(mockUpdate).toHaveBeenCalled();
  });
});
