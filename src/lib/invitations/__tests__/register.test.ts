import { describe, expect, it, vi, beforeEach } from "vitest";

// Mock database
vi.mock("@/db", () => {
  const mockDb = {
    query: {
      users: {
        findFirst: vi.fn(),
      },
      invitations: {
        findFirst: vi.fn(),
      },
    },
    insert: vi.fn(),
    update: vi.fn(),
  };
  return { db: mockDb };
});

vi.mock("@/db/schema", () => ({
  users: { email: "email", id: "id" },
  invitations: {
    email: "email",
    token: "token",
    id: "id",
    status: "status",
    createdAt: "created_at",
  },
}));

vi.mock("drizzle-orm", () => ({
  eq: vi.fn((col, val) => ({ col, val })),
  desc: vi.fn((col) => ({ direction: "desc", col })),
}));

// Mock password utilities
vi.mock("@/lib/auth/passwords", () => ({
  hashPassword: vi.fn(async () => "hashed-password"),
  validatePasswordStrength: vi.fn(() => ({ valid: true, message: "OK" })),
}));

// Mock the invitation service functions (validateInvitationToken, acceptInvitation)
vi.mock("../service", () => ({
  validateInvitationToken: vi.fn(),
  acceptInvitation: vi.fn(),
}));

import { db } from "@/db";
import { validatePasswordStrength } from "@/lib/auth/passwords";
import {
  validateInvitationToken,
  acceptInvitation,
} from "../service";
import { registerWithPassword } from "../register";

const mockUserFindFirst = db.query.users.findFirst as ReturnType<typeof vi.fn>;
const mockInsert = db.insert as ReturnType<typeof vi.fn>;
const mockValidateToken = validateInvitationToken as ReturnType<typeof vi.fn>;
const mockAcceptInvitation = acceptInvitation as ReturnType<typeof vi.fn>;
const mockValidatePasswordStrength = validatePasswordStrength as ReturnType<
  typeof vi.fn
>;

function setupMockInsert(returnValue: unknown) {
  const chain = {
    values: vi.fn().mockReturnThis(),
    returning: vi.fn().mockResolvedValue([returnValue]),
  };
  mockInsert.mockReturnValue(chain);
  return chain;
}

beforeEach(() => {
  vi.clearAllMocks();
  mockValidatePasswordStrength.mockReturnValue({ valid: true, message: "OK" });
  mockAcceptInvitation.mockResolvedValue(undefined);
});

describe("registerWithPassword", () => {
  const validInput = {
    token: "valid-token",
    name: "Jane Doe",
    email: "jane@example.com",
    password: "StrongPass1",
  };

  it("successfully registers a new user with a valid token", async () => {
    mockValidateToken.mockResolvedValue({
      valid: true,
      invitation: {
        id: "inv-1",
        email: "jane@example.com",
        status: "pending",
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });
    mockUserFindFirst.mockResolvedValue(undefined);
    setupMockInsert({ id: "user-new" });

    const result = await registerWithPassword(validInput);

    expect(result.success).toBe(true);
    expect(result.userId).toBe("user-new");
    expect(mockAcceptInvitation).toHaveBeenCalledWith("inv-1");
  });

  it("fails if the invitation token is invalid", async () => {
    mockValidateToken.mockResolvedValue({
      valid: false,
      reason: "This invitation is invalid. Please contact your coach.",
    });

    const result = await registerWithPassword({
      ...validInput,
      token: "invalid-token",
    });

    expect(result.success).toBe(false);
    expect(result.error).toContain("invalid");
  });

  it("fails if the invitation token is expired", async () => {
    mockValidateToken.mockResolvedValue({
      valid: false,
      reason: "This invitation has expired. Please contact your coach.",
    });

    const result = await registerWithPassword({
      ...validInput,
      token: "expired-token",
    });

    expect(result.success).toBe(false);
    expect(result.error).toContain("expired");
  });

  it("fails if the invitation token is already used", async () => {
    mockValidateToken.mockResolvedValue({
      valid: false,
      reason: "This invitation has already been used.",
    });

    const result = await registerWithPassword({
      ...validInput,
      token: "used-token",
    });

    expect(result.success).toBe(false);
    expect(result.error).toContain("already been used");
  });

  it("fails if email does not match the invitation", async () => {
    mockValidateToken.mockResolvedValue({
      valid: true,
      invitation: {
        id: "inv-1",
        email: "other@example.com",
        status: "pending",
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });

    const result = await registerWithPassword(validInput);

    expect(result.success).toBe(false);
    expect(result.error).toContain("Email does not match");
  });

  it("fails if the email is already registered", async () => {
    mockValidateToken.mockResolvedValue({
      valid: true,
      invitation: {
        id: "inv-1",
        email: "jane@example.com",
        status: "pending",
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });
    mockUserFindFirst.mockResolvedValue({ id: "existing-user" });

    const result = await registerWithPassword(validInput);

    expect(result.success).toBe(false);
    expect(result.error).toContain("already registered");
  });

  it("fails if password does not meet strength requirements", async () => {
    mockValidateToken.mockResolvedValue({
      valid: true,
      invitation: {
        id: "inv-1",
        email: "jane@example.com",
        status: "pending",
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });
    mockUserFindFirst.mockResolvedValue(undefined);
    mockValidatePasswordStrength.mockReturnValue({
      valid: false,
      message: "Password must be at least 8 characters",
    });

    const result = await registerWithPassword({
      ...validInput,
      password: "short",
    });

    expect(result.success).toBe(false);
    expect(result.error).toContain("Password must be at least 8 characters");
  });

  it("marks invitation as accepted after successful registration", async () => {
    mockValidateToken.mockResolvedValue({
      valid: true,
      invitation: {
        id: "inv-accept",
        email: "jane@example.com",
        status: "pending",
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });
    mockUserFindFirst.mockResolvedValue(undefined);
    setupMockInsert({ id: "user-new" });

    await registerWithPassword(validInput);

    expect(mockAcceptInvitation).toHaveBeenCalledWith("inv-accept");
  });

  it("creates user with status 'active'", async () => {
    mockValidateToken.mockResolvedValue({
      valid: true,
      invitation: {
        id: "inv-1",
        email: "jane@example.com",
        status: "pending",
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });
    mockUserFindFirst.mockResolvedValue(undefined);
    const insertChain = setupMockInsert({ id: "user-new" });

    await registerWithPassword(validInput);

    expect(insertChain.values).toHaveBeenCalledWith(
      expect.objectContaining({
        status: "active",
        email: "jane@example.com",
        name: "Jane Doe",
      }),
    );
  });

  it("handles case-insensitive email comparison", async () => {
    mockValidateToken.mockResolvedValue({
      valid: true,
      invitation: {
        id: "inv-1",
        email: "jane@example.com",
        status: "pending",
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });
    mockUserFindFirst.mockResolvedValue(undefined);
    setupMockInsert({ id: "user-new" });

    const result = await registerWithPassword({
      ...validInput,
      email: "Jane@Example.COM",
    });

    expect(result.success).toBe(true);
  });

  it("does not accept invitation if user creation fails", async () => {
    mockValidateToken.mockResolvedValue({
      valid: true,
      invitation: {
        id: "inv-1",
        email: "jane@example.com",
        status: "pending",
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });
    mockUserFindFirst.mockResolvedValue(undefined);

    // Simulate no rows returned from insert
    const chain = {
      values: vi.fn().mockReturnThis(),
      returning: vi.fn().mockResolvedValue([]),
    };
    mockInsert.mockReturnValue(chain);

    const result = await registerWithPassword(validInput);

    expect(result.success).toBe(false);
    expect(result.error).toContain("Failed to create account");
    expect(mockAcceptInvitation).not.toHaveBeenCalled();
  });
});
