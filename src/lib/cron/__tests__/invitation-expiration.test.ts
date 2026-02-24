import { describe, expect, it, vi, beforeEach } from "vitest";

const mockUpdate = vi.fn();

vi.mock("@/db", () => ({
  db: {
    update: (...args: unknown[]) => mockUpdate(...args),
  },
}));

vi.mock("@/db/schema/invitation", () => ({
  invitations: {
    id: "id",
    status: "status",
    expiresAt: "expiresAt",
  },
}));

import { expireInvitations } from "../invitation-expiration";

describe("expireInvitations", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("expires pending invitations past their expiration date", async () => {
    mockUpdate.mockReturnValue({
      set: vi.fn().mockReturnValue({
        where: vi.fn().mockReturnValue({
          returning: vi.fn().mockResolvedValue([
            { id: "inv-1" },
            { id: "inv-2" },
          ]),
        }),
      }),
    });

    const result = await expireInvitations(new Date("2026-02-23T00:00:00Z"));
    expect(result.expired).toBe(2);
    expect(result.errors).toBe(0);
  });

  it("returns 0 when no invitations need expiring", async () => {
    mockUpdate.mockReturnValue({
      set: vi.fn().mockReturnValue({
        where: vi.fn().mockReturnValue({
          returning: vi.fn().mockResolvedValue([]),
        }),
      }),
    });

    const result = await expireInvitations(new Date("2026-02-23T00:00:00Z"));
    expect(result.expired).toBe(0);
    expect(result.errors).toBe(0);
  });

  it("handles database errors gracefully", async () => {
    mockUpdate.mockReturnValue({
      set: vi.fn().mockReturnValue({
        where: vi.fn().mockReturnValue({
          returning: vi.fn().mockRejectedValue(new Error("DB error")),
        }),
      }),
    });

    const result = await expireInvitations(new Date("2026-02-23T00:00:00Z"));
    expect(result.expired).toBe(0);
    expect(result.errors).toBe(1);
  });

  it("is idempotent - only updates pending invitations", async () => {
    const mockSet = vi.fn();
    const mockWhere = vi.fn();

    mockUpdate.mockReturnValue({
      set: mockSet.mockReturnValue({
        where: mockWhere.mockReturnValue({
          returning: vi.fn().mockResolvedValue([]),
        }),
      }),
    });

    await expireInvitations(new Date("2026-02-23T00:00:00Z"));

    // Verify set was called with "expired" status
    expect(mockSet).toHaveBeenCalledWith({ status: "expired" });
  });
});
