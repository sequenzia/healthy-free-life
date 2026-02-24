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
        findMany: vi.fn(),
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

vi.mock("../tokens", () => ({
  generateInvitationToken: vi.fn(() => "mock-token-uuid"),
  calculateExpiryDate: vi.fn(
    () => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  ),
}));

import { db } from "@/db";
import {
  createInvitation,
  validateInvitationToken,
  acceptInvitation,
  listInvitations,
  getInvitationByToken,
  getInvitationById,
  resendInvitation,
} from "../service";

const mockUserFindFirst = db.query.users.findFirst as ReturnType<typeof vi.fn>;
const mockInvitationFindFirst = db.query.invitations.findFirst as ReturnType<
  typeof vi.fn
>;
const mockInvitationFindMany = db.query.invitations.findMany as ReturnType<
  typeof vi.fn
>;
const mockInsert = db.insert as ReturnType<typeof vi.fn>;
const mockUpdate = db.update as ReturnType<typeof vi.fn>;

function setupMockInsert(returnValue: unknown) {
  const chain = {
    values: vi.fn().mockReturnThis(),
    returning: vi.fn().mockResolvedValue([returnValue]),
  };
  mockInsert.mockReturnValue(chain);
  return chain;
}

function setupMockUpdate() {
  const chain = {
    set: vi.fn().mockReturnThis(),
    where: vi.fn().mockResolvedValue(undefined),
  };
  mockUpdate.mockReturnValue(chain);
  return chain;
}

function setupMockUpdateReturning(returnValue: unknown) {
  const returningFn = vi.fn().mockResolvedValue([returnValue]);
  const whereFn = vi.fn().mockReturnValue({ returning: returningFn });
  const setFn = vi.fn().mockReturnValue({ where: whereFn });
  const chain = { set: setFn, where: whereFn, returning: returningFn };
  mockUpdate.mockReturnValue(chain);
  return chain;
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("createInvitation", () => {
  it("creates an invitation for a new email", async () => {
    mockUserFindFirst.mockResolvedValue(undefined);
    mockInvitationFindFirst.mockResolvedValue(undefined);

    const mockInvitation = {
      id: "inv-1",
      email: "new@example.com",
      token: "mock-token-uuid",
      invitedBy: "admin-1",
      status: "pending",
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      createdAt: new Date(),
    };
    setupMockInsert(mockInvitation);

    const result = await createInvitation({
      email: "new@example.com",
      invitedBy: "admin-1",
    });

    expect(result.token).toBe("mock-token-uuid");
    expect(result.invitation).toEqual(mockInvitation);
  });

  it("throws if email is already registered", async () => {
    mockUserFindFirst.mockResolvedValue({ id: "user-1" });

    await expect(
      createInvitation({
        email: "registered@example.com",
        invitedBy: "admin-1",
      }),
    ).rejects.toThrow("This email is already registered");
  });

  it("throws if a pending invitation already exists", async () => {
    mockUserFindFirst.mockResolvedValue(undefined);
    mockInvitationFindFirst.mockResolvedValue({
      id: "inv-existing",
      status: "pending",
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    await expect(
      createInvitation({
        email: "pending@example.com",
        invitedBy: "admin-1",
      }),
    ).rejects.toThrow("A pending invitation already exists for this email");
  });

  it("allows new invitation for expired existing invitation", async () => {
    mockUserFindFirst.mockResolvedValue(undefined);
    mockInvitationFindFirst.mockResolvedValue({
      id: "inv-old",
      status: "expired",
      expiresAt: new Date(Date.now() - 1000),
    });

    const mockInvitation = {
      id: "inv-new",
      email: "old@example.com",
      token: "mock-token-uuid",
      invitedBy: "admin-1",
      status: "pending",
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      createdAt: new Date(),
    };
    setupMockInsert(mockInvitation);

    const result = await createInvitation({
      email: "old@example.com",
      invitedBy: "admin-1",
    });

    expect(result.token).toBe("mock-token-uuid");
  });

  it("lowercases the email", async () => {
    mockUserFindFirst.mockResolvedValue(undefined);
    mockInvitationFindFirst.mockResolvedValue(undefined);

    const mockInvitation = {
      id: "inv-1",
      email: "test@example.com",
      token: "mock-token-uuid",
      invitedBy: "admin-1",
      status: "pending",
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      createdAt: new Date(),
    };
    const insertChain = setupMockInsert(mockInvitation);

    await createInvitation({
      email: "Test@Example.com",
      invitedBy: "admin-1",
    });

    expect(insertChain.values).toHaveBeenCalledWith(
      expect.objectContaining({ email: "test@example.com" }),
    );
  });
});

describe("validateInvitationToken", () => {
  it("returns invalid for non-existent token", async () => {
    mockInvitationFindFirst.mockResolvedValue(undefined);

    const result = await validateInvitationToken("non-existent");
    expect(result.valid).toBe(false);
    expect(result.reason).toContain("invalid");
  });

  it("returns invalid for already-accepted token", async () => {
    mockInvitationFindFirst.mockResolvedValue({
      id: "inv-1",
      email: "used@example.com",
      status: "accepted",
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    const result = await validateInvitationToken("used-token");
    expect(result.valid).toBe(false);
    expect(result.reason).toContain("already been used");
  });

  it("returns invalid for expired token (status expired)", async () => {
    mockInvitationFindFirst.mockResolvedValue({
      id: "inv-2",
      email: "expired@example.com",
      status: "expired",
      expiresAt: new Date(Date.now() - 1000),
    });

    const result = await validateInvitationToken("expired-token");
    expect(result.valid).toBe(false);
    expect(result.reason).toContain("expired");
  });

  it("returns invalid for token past expiry date even if pending", async () => {
    mockInvitationFindFirst.mockResolvedValue({
      id: "inv-3",
      email: "stale@example.com",
      status: "pending",
      expiresAt: new Date(Date.now() - 1000),
    });
    setupMockUpdate();

    const result = await validateInvitationToken("stale-token");
    expect(result.valid).toBe(false);
    expect(result.reason).toContain("expired");
  });

  it("updates status to expired for stale pending invitations", async () => {
    mockInvitationFindFirst.mockResolvedValue({
      id: "inv-stale",
      email: "stale@example.com",
      status: "pending",
      expiresAt: new Date(Date.now() - 1000),
    });
    const updateChain = setupMockUpdate();

    await validateInvitationToken("stale-token");
    expect(mockUpdate).toHaveBeenCalled();
    expect(updateChain.set).toHaveBeenCalledWith({ status: "expired" });
  });

  it("returns valid for pending token within expiry", async () => {
    mockInvitationFindFirst.mockResolvedValue({
      id: "inv-4",
      email: "valid@example.com",
      status: "pending",
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    const result = await validateInvitationToken("valid-token");
    expect(result.valid).toBe(true);
    expect(result.invitation?.email).toBe("valid@example.com");
  });
});

describe("acceptInvitation", () => {
  it("updates the invitation status to accepted", async () => {
    const updateChain = setupMockUpdate();

    await acceptInvitation("inv-1");

    expect(mockUpdate).toHaveBeenCalled();
    expect(updateChain.set).toHaveBeenCalledWith({ status: "accepted" });
  });
});

describe("getInvitationByToken", () => {
  it("returns the invitation for a valid token", async () => {
    const mockInvitation = {
      id: "inv-1",
      email: "test@example.com",
      token: "some-token",
      status: "pending",
    };
    mockInvitationFindFirst.mockResolvedValue(mockInvitation);

    const result = await getInvitationByToken("some-token");
    expect(result).toEqual(mockInvitation);
  });

  it("returns undefined for non-existent token", async () => {
    mockInvitationFindFirst.mockResolvedValue(undefined);

    const result = await getInvitationByToken("missing");
    expect(result).toBeUndefined();
  });
});

describe("listInvitations", () => {
  it("lists all invitations when filter is 'all'", async () => {
    const mockInvitations = [
      { id: "1", status: "pending" },
      { id: "2", status: "accepted" },
    ];
    mockInvitationFindMany.mockResolvedValue(mockInvitations);

    const result = await listInvitations("all");
    expect(result).toEqual(mockInvitations);
    expect(mockInvitationFindMany).toHaveBeenCalled();
  });

  it("lists filtered invitations by status", async () => {
    const mockInvitations = [{ id: "1", status: "pending" }];
    mockInvitationFindMany.mockResolvedValue(mockInvitations);

    const result = await listInvitations("pending");
    expect(result).toEqual(mockInvitations);
  });

  it("defaults to 'all' when no filter provided", async () => {
    mockInvitationFindMany.mockResolvedValue([]);

    await listInvitations();
    expect(mockInvitationFindMany).toHaveBeenCalled();
  });
});

describe("getInvitationById", () => {
  it("returns the invitation for a valid ID", async () => {
    const mockInvitation = {
      id: "inv-1",
      email: "test@example.com",
      token: "some-token",
      status: "pending",
    };
    mockInvitationFindFirst.mockResolvedValue(mockInvitation);

    const result = await getInvitationById("inv-1");
    expect(result).toEqual(mockInvitation);
  });

  it("returns undefined for non-existent ID", async () => {
    mockInvitationFindFirst.mockResolvedValue(undefined);

    const result = await getInvitationById("missing-id");
    expect(result).toBeUndefined();
  });
});

describe("resendInvitation", () => {
  it("resends an expired invitation with new token and expiry", async () => {
    const expiredInvitation = {
      id: "inv-expired",
      email: "expired@example.com",
      token: "old-token",
      invitedBy: "admin-1",
      status: "expired",
      expiresAt: new Date(Date.now() - 1000),
      createdAt: new Date(),
    };
    mockInvitationFindFirst.mockResolvedValue(expiredInvitation);

    const updatedInvitation = {
      ...expiredInvitation,
      token: "mock-token-uuid",
      status: "pending",
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    };
    setupMockUpdateReturning(updatedInvitation);

    const result = await resendInvitation("inv-expired");

    expect(result.token).toBe("mock-token-uuid");
    expect(result.invitation.status).toBe("pending");
  });

  it("auto-expires a stale pending invitation then resends it", async () => {
    const staleInvitation = {
      id: "inv-stale",
      email: "stale@example.com",
      token: "old-token",
      invitedBy: "admin-1",
      status: "pending",
      expiresAt: new Date(Date.now() - 1000),
      createdAt: new Date(),
    };
    mockInvitationFindFirst.mockResolvedValue(staleInvitation);

    const updatedInvitation = {
      ...staleInvitation,
      token: "mock-token-uuid",
      status: "pending",
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    };

    // First update: set status to expired, second update: resend
    const firstUpdate = {
      set: vi.fn().mockReturnValue({
        where: vi.fn().mockResolvedValue(undefined),
      }),
    };
    const secondUpdate = {
      set: vi.fn().mockReturnValue({
        where: vi.fn().mockReturnValue({
          returning: vi.fn().mockResolvedValue([updatedInvitation]),
        }),
      }),
    };
    mockUpdate
      .mockReturnValueOnce(firstUpdate)
      .mockReturnValueOnce(secondUpdate);

    const result = await resendInvitation("inv-stale");

    expect(result.token).toBe("mock-token-uuid");
    expect(mockUpdate).toHaveBeenCalledTimes(2);
  });

  it("throws if invitation not found", async () => {
    mockInvitationFindFirst.mockResolvedValue(undefined);

    await expect(resendInvitation("non-existent")).rejects.toThrow(
      "Invitation not found",
    );
  });

  it("throws if invitation is still pending and not expired", async () => {
    const pendingInvitation = {
      id: "inv-pending",
      email: "pending@example.com",
      token: "valid-token",
      invitedBy: "admin-1",
      status: "pending",
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      createdAt: new Date(),
    };
    mockInvitationFindFirst.mockResolvedValue(pendingInvitation);

    await expect(resendInvitation("inv-pending")).rejects.toThrow(
      'Cannot resend invitation with status "pending"',
    );
  });

  it("throws if invitation is already accepted", async () => {
    const acceptedInvitation = {
      id: "inv-accepted",
      email: "accepted@example.com",
      token: "used-token",
      invitedBy: "admin-1",
      status: "accepted",
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      createdAt: new Date(),
    };
    mockInvitationFindFirst.mockResolvedValue(acceptedInvitation);

    await expect(resendInvitation("inv-accepted")).rejects.toThrow(
      'Cannot resend invitation with status "accepted"',
    );
  });
});
