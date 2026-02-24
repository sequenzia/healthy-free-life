import { describe, expect, it, vi, beforeEach } from "vitest";

// Mock the database module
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
  };
  return { db: mockDb };
});

vi.mock("@/db/schema", () => ({
  users: { email: "email" },
  invitations: { email: "email" },
}));

vi.mock("drizzle-orm", () => ({
  eq: vi.fn((col, val) => ({ col, val })),
  or: vi.fn((...args: unknown[]) => args),
}));

import { db } from "@/db";
import { validateSignIn, validateGoogleSignIn } from "../validate-sign-in";

const mockUserFindFirst = db.query.users.findFirst as ReturnType<typeof vi.fn>;
const mockInvitationFindFirst = db.query.invitations.findFirst as ReturnType<
  typeof vi.fn
>;

beforeEach(() => {
  vi.clearAllMocks();
});

describe("validateSignIn", () => {
  it("allows active users", async () => {
    mockUserFindFirst.mockResolvedValue({
      id: "user-1",
      status: "active",
    });
    const result = await validateSignIn("active@example.com");
    expect(result.allowed).toBe(true);
    expect(result.userId).toBe("user-1");
  });

  it("allows invited users", async () => {
    mockUserFindFirst.mockResolvedValue({
      id: "user-2",
      status: "invited",
    });
    const result = await validateSignIn("invited@example.com");
    expect(result.allowed).toBe(true);
    expect(result.userId).toBe("user-2");
  });

  it("rejects inactive users", async () => {
    mockUserFindFirst.mockResolvedValue({
      id: "user-3",
      status: "inactive",
    });
    const result = await validateSignIn("inactive@example.com");
    expect(result.allowed).toBe(false);
    expect(result.reason).toContain("deactivated");
  });

  it("allows users with pending invitation (no user record)", async () => {
    mockUserFindFirst.mockResolvedValue(undefined);
    mockInvitationFindFirst.mockResolvedValue({
      id: "inv-1",
      status: "pending",
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });
    const result = await validateSignIn("pending@example.com");
    expect(result.allowed).toBe(true);
  });

  it("rejects expired invitations", async () => {
    mockUserFindFirst.mockResolvedValue(undefined);
    mockInvitationFindFirst.mockResolvedValue({
      id: "inv-2",
      status: "expired",
      expiresAt: new Date(Date.now() - 1000),
    });
    const result = await validateSignIn("expired@example.com");
    expect(result.allowed).toBe(false);
    expect(result.reason).toContain("expired");
  });

  it("rejects invitations past expiry date even if status is pending", async () => {
    mockUserFindFirst.mockResolvedValue(undefined);
    mockInvitationFindFirst.mockResolvedValue({
      id: "inv-3",
      status: "pending",
      expiresAt: new Date(Date.now() - 1000),
    });
    const result = await validateSignIn("expired-pending@example.com");
    expect(result.allowed).toBe(false);
    expect(result.reason).toContain("expired");
  });

  it("rejects users with no user record and no invitation", async () => {
    mockUserFindFirst.mockResolvedValue(undefined);
    mockInvitationFindFirst.mockResolvedValue(undefined);
    const result = await validateSignIn("stranger@example.com");
    expect(result.allowed).toBe(false);
    expect(result.reason).toContain("not associated with an invitation");
  });
});

describe("validateGoogleSignIn", () => {
  it("rejects unregistered Google email", async () => {
    mockUserFindFirst.mockResolvedValue(undefined);
    mockInvitationFindFirst.mockResolvedValue(undefined);
    const result = await validateGoogleSignIn("stranger@gmail.com");
    expect(result.allowed).toBe(false);
    expect(result.reason).toContain("not associated with an invitation");
  });

  it("allows registered Google email", async () => {
    mockUserFindFirst.mockResolvedValue({
      id: "user-google",
      status: "active",
    });
    const result = await validateGoogleSignIn("registered@gmail.com");
    expect(result.allowed).toBe(true);
  });
});
