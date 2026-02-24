import { describe, expect, it, vi, beforeEach } from "vitest";

// Mock the database module before importing lockout
vi.mock("@/db", () => {
  const mockDb = {
    query: {
      users: {
        findFirst: vi.fn(),
      },
    },
    update: vi.fn(),
  };
  return { db: mockDb };
});

vi.mock("@/db/schema", () => ({
  users: { email: "email" },
}));

vi.mock("drizzle-orm", () => ({
  eq: vi.fn((col, val) => ({ col, val })),
}));

import { db } from "@/db";
import {
  checkAccountLockout,
  recordFailedLogin,
  resetFailedLogins,
} from "../lockout";

const mockFindFirst = db.query.users.findFirst as ReturnType<typeof vi.fn>;
const mockUpdate = db.update as ReturnType<typeof vi.fn>;

function setupMockUpdate() {
  const chain = {
    set: vi.fn().mockReturnThis(),
    where: vi.fn().mockResolvedValue(undefined),
  };
  mockUpdate.mockReturnValue(chain);
  return chain;
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("checkAccountLockout", () => {
  it("returns unlocked for non-existent user", async () => {
    mockFindFirst.mockResolvedValue(undefined);
    const result = await checkAccountLockout("unknown@example.com");
    expect(result.isLocked).toBe(false);
    expect(result.remainingAttempts).toBe(5);
  });

  it("returns unlocked for user with no failed attempts", async () => {
    mockFindFirst.mockResolvedValue({
      failedLoginAttempts: 0,
      lockedUntil: null,
    });
    const result = await checkAccountLockout("user@example.com");
    expect(result.isLocked).toBe(false);
    expect(result.remainingAttempts).toBe(5);
  });

  it("returns locked for user with active lockout", async () => {
    const futureDate = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes in future
    mockFindFirst.mockResolvedValue({
      failedLoginAttempts: 5,
      lockedUntil: futureDate,
    });
    const result = await checkAccountLockout("locked@example.com");
    expect(result.isLocked).toBe(true);
    expect(result.remainingAttempts).toBe(0);
    expect(result.lockedUntil).toEqual(futureDate);
  });

  it("resets counter when lockout has expired", async () => {
    const pastDate = new Date(Date.now() - 1000); // 1 second in past
    mockFindFirst.mockResolvedValue({
      failedLoginAttempts: 5,
      lockedUntil: pastDate,
    });
    setupMockUpdate();
    const result = await checkAccountLockout("expired-lock@example.com");
    expect(result.isLocked).toBe(false);
    expect(result.remainingAttempts).toBe(5);
    expect(mockUpdate).toHaveBeenCalled();
  });

  it("returns correct remaining attempts for partial failures", async () => {
    mockFindFirst.mockResolvedValue({
      failedLoginAttempts: 3,
      lockedUntil: null,
    });
    const result = await checkAccountLockout("partial@example.com");
    expect(result.isLocked).toBe(false);
    expect(result.remainingAttempts).toBe(2);
  });
});

describe("recordFailedLogin", () => {
  it("returns unlocked for non-existent user", async () => {
    mockFindFirst.mockResolvedValue(undefined);
    const result = await recordFailedLogin("unknown@example.com");
    expect(result.isLocked).toBe(false);
  });

  it("increments failed attempt count", async () => {
    mockFindFirst.mockResolvedValue({ failedLoginAttempts: 2 });
    const chain = setupMockUpdate();
    const result = await recordFailedLogin("user@example.com");
    expect(result.isLocked).toBe(false);
    expect(result.remainingAttempts).toBe(2); // 5 - 3
    expect(chain.set).toHaveBeenCalledWith(
      expect.objectContaining({
        failedLoginAttempts: 3,
        lockedUntil: null,
      }),
    );
  });

  it("locks account after 5th failed attempt", async () => {
    mockFindFirst.mockResolvedValue({ failedLoginAttempts: 4 });
    const chain = setupMockUpdate();
    const result = await recordFailedLogin("user@example.com");
    expect(result.isLocked).toBe(true);
    expect(result.remainingAttempts).toBe(0);
    expect(result.lockedUntil).toBeDefined();
    expect(chain.set).toHaveBeenCalledWith(
      expect.objectContaining({
        failedLoginAttempts: 5,
      }),
    );
  });

  it("sets lockout duration to 15 minutes", async () => {
    mockFindFirst.mockResolvedValue({ failedLoginAttempts: 4 });
    setupMockUpdate();
    const beforeCall = Date.now();
    const result = await recordFailedLogin("user@example.com");
    const afterCall = Date.now();
    expect(result.lockedUntil).toBeDefined();
    const lockoutTime = result.lockedUntil!.getTime();
    // 15 minutes = 900000ms
    expect(lockoutTime).toBeGreaterThanOrEqual(beforeCall + 900000);
    expect(lockoutTime).toBeLessThanOrEqual(afterCall + 900000);
  });
});

describe("resetFailedLogins", () => {
  it("resets failed login attempts and lockout", async () => {
    const chain = setupMockUpdate();
    await resetFailedLogins("user@example.com");
    expect(chain.set).toHaveBeenCalledWith({
      failedLoginAttempts: 0,
      lockedUntil: null,
    });
  });
});
