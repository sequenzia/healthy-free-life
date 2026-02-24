import { describe, expect, it, vi, beforeEach } from "vitest";

// Mock the auth module
vi.mock("@/auth", () => ({
  auth: vi.fn(),
}));

import { auth } from "@/auth";
import {
  getSession,
  requireAuth,
  requireAdmin,
  handleAuthError,
  AuthenticationError,
  AuthorizationError,
} from "../session";

const mockAuth = auth as ReturnType<typeof vi.fn>;

beforeEach(() => {
  vi.clearAllMocks();
});

const mockUserSession = {
  user: {
    id: "user-1",
    name: "Test User",
    email: "user@example.com",
    image: null,
    role: "user" as const,
    status: "active" as const,
  },
};

const mockAdminSession = {
  user: {
    id: "admin-1",
    name: "Admin User",
    email: "admin@example.com",
    image: null,
    role: "admin" as const,
    status: "active" as const,
  },
};

describe("getSession", () => {
  it("returns session for authenticated user", async () => {
    mockAuth.mockResolvedValue(mockUserSession);
    const session = await getSession();
    expect(session).toEqual(mockUserSession);
  });

  it("returns session for admin user", async () => {
    mockAuth.mockResolvedValue(mockAdminSession);
    const session = await getSession();
    expect(session).toEqual(mockAdminSession);
  });

  it("returns null when no session exists", async () => {
    mockAuth.mockResolvedValue(null);
    const session = await getSession();
    expect(session).toBeNull();
  });

  it("returns null when session has no user", async () => {
    mockAuth.mockResolvedValue({ user: undefined });
    const session = await getSession();
    expect(session).toBeNull();
  });

  it("returns null when session user has no id", async () => {
    mockAuth.mockResolvedValue({
      user: { name: "Test", email: "test@example.com" },
    });
    const session = await getSession();
    expect(session).toBeNull();
  });
});

describe("requireAuth", () => {
  it("returns session for authenticated user", async () => {
    mockAuth.mockResolvedValue(mockUserSession);
    const session = await requireAuth();
    expect(session).toEqual(mockUserSession);
  });

  it("throws AuthenticationError when not authenticated", async () => {
    mockAuth.mockResolvedValue(null);
    await expect(requireAuth()).rejects.toThrow(AuthenticationError);
  });

  it("throws AuthenticationError with correct message", async () => {
    mockAuth.mockResolvedValue(null);
    await expect(requireAuth()).rejects.toThrow("Authentication required");
  });

  it("throws AuthenticationError when session has no user id", async () => {
    mockAuth.mockResolvedValue({
      user: { name: "Test", email: "test@example.com" },
    });
    await expect(requireAuth()).rejects.toThrow(AuthenticationError);
  });
});

describe("requireAdmin", () => {
  it("returns session for admin user", async () => {
    mockAuth.mockResolvedValue(mockAdminSession);
    const session = await requireAdmin();
    expect(session).toEqual(mockAdminSession);
  });

  it("throws AuthorizationError for non-admin user", async () => {
    mockAuth.mockResolvedValue(mockUserSession);
    await expect(requireAdmin()).rejects.toThrow(AuthorizationError);
  });

  it("throws AuthorizationError with correct message", async () => {
    mockAuth.mockResolvedValue(mockUserSession);
    await expect(requireAdmin()).rejects.toThrow("Insufficient permissions");
  });

  it("throws AuthenticationError when not authenticated", async () => {
    mockAuth.mockResolvedValue(null);
    await expect(requireAdmin()).rejects.toThrow(AuthenticationError);
  });
});

describe("AuthenticationError", () => {
  it("has statusCode 401", () => {
    const error = new AuthenticationError();
    expect(error.statusCode).toBe(401);
  });

  it("has default message", () => {
    const error = new AuthenticationError();
    expect(error.message).toBe("Authentication required");
  });

  it("accepts custom message", () => {
    const error = new AuthenticationError("Session expired");
    expect(error.message).toBe("Session expired");
  });

  it("has correct name", () => {
    const error = new AuthenticationError();
    expect(error.name).toBe("AuthenticationError");
  });
});

describe("AuthorizationError", () => {
  it("has statusCode 403", () => {
    const error = new AuthorizationError();
    expect(error.statusCode).toBe(403);
  });

  it("has default message", () => {
    const error = new AuthorizationError();
    expect(error.message).toBe("Insufficient permissions");
  });

  it("accepts custom message", () => {
    const error = new AuthorizationError("Admin access required");
    expect(error.message).toBe("Admin access required");
  });

  it("has correct name", () => {
    const error = new AuthorizationError();
    expect(error.name).toBe("AuthorizationError");
  });
});

describe("handleAuthError", () => {
  it("returns 401 Response for AuthenticationError", () => {
    const error = new AuthenticationError();
    const response = handleAuthError(error);
    expect(response).not.toBeNull();
    expect(response!.status).toBe(401);
  });

  it("returns 403 Response for AuthorizationError", () => {
    const error = new AuthorizationError();
    const response = handleAuthError(error);
    expect(response).not.toBeNull();
    expect(response!.status).toBe(403);
  });

  it("returns null for unknown error types", () => {
    const error = new Error("Something else");
    const response = handleAuthError(error);
    expect(response).toBeNull();
  });

  it("returns null for non-Error values", () => {
    const response = handleAuthError("string error");
    expect(response).toBeNull();
  });

  it("includes error message in AuthenticationError response body", async () => {
    const error = new AuthenticationError("Custom auth message");
    const response = handleAuthError(error);
    const body = await response!.json();
    expect(body).toEqual({ error: "Custom auth message" });
  });

  it("includes error message in AuthorizationError response body", async () => {
    const error = new AuthorizationError("Custom forbidden message");
    const response = handleAuthError(error);
    const body = await response!.json();
    expect(body).toEqual({ error: "Custom forbidden message" });
  });
});
