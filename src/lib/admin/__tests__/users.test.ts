import { describe, expect, it, vi, beforeEach } from "vitest";

// Mock the database module
vi.mock("@/db", () => {
  const mockDb = {
    query: {
      users: {
        findFirst: vi.fn(),
      },
      cohorts: {
        findFirst: vi.fn(),
        findMany: vi.fn(),
      },
    },
    select: vi.fn(),
    insert: vi.fn(),
    update: vi.fn(),
  };
  return { db: mockDb };
});

vi.mock("@/db/schema", () => ({
  users: {
    id: "id",
    email: "email",
    name: "name",
    role: "role",
    status: "status",
    cohortId: "cohort_id",
    enrolledAt: "enrolled_at",
    createdAt: "created_at",
  },
  cohorts: {
    id: "id",
    name: "name",
    startDate: "start_date",
    isActive: "is_active",
  },
  invitationQueue: {
    id: "id",
    email: "email",
    invitedBy: "invited_by",
    cohortId: "cohort_id",
    status: "status",
    nextRetryAt: "next_retry_at",
  },
}));

vi.mock("drizzle-orm", () => ({
  eq: vi.fn((col, val) => ({ col, val, op: "eq" })),
  ilike: vi.fn((col, val) => ({ col, val, op: "ilike" })),
  or: vi.fn((...args: unknown[]) => ({ args, op: "or" })),
  and: vi.fn((...args: unknown[]) => ({ args, op: "and" })),
  sql: vi.fn(),
  desc: vi.fn((col) => ({ direction: "desc", col })),
  count: vi.fn(() => "count"),
}));

import { db } from "@/db";
import {
  listUsers,
  updateUser,
  listCohorts,
  validateEmailBatch,
  queueInvitation,
  getUserStatusCounts,
} from "../users";

const mockSelect = db.select as ReturnType<typeof vi.fn>;
const mockInsert = db.insert as ReturnType<typeof vi.fn>;
const mockUpdate = db.update as ReturnType<typeof vi.fn>;
const mockUserFindFirst = db.query.users.findFirst as ReturnType<typeof vi.fn>;
const mockCohortFindFirst = db.query.cohorts.findFirst as ReturnType<typeof vi.fn>;
const mockCohortFindMany = db.query.cohorts.findMany as ReturnType<typeof vi.fn>;

function setupMockSelect(countResult: number, userRows: unknown[]) {
  let callCount = 0;
  const selectChain = {
    from: vi.fn().mockReturnThis(),
    leftJoin: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    orderBy: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    offset: vi.fn().mockImplementation(function (this: typeof selectChain) {
      callCount++;
      // First call is for count, second for rows
      if (callCount <= 1) return Promise.resolve(userRows);
      return Promise.resolve(userRows);
    }),
  };

  // For count query
  const countChain = {
    from: vi.fn().mockReturnThis(),
    where: vi.fn().mockResolvedValue([{ count: countResult }]),
  };

  let selectCallCount = 0;
  mockSelect.mockImplementation(() => {
    selectCallCount++;
    if (selectCallCount % 2 === 1) return countChain;
    return selectChain;
  });

  return { countChain, selectChain };
}

function setupMockUpdate(returnValue: unknown) {
  const chain = {
    set: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    returning: vi.fn().mockResolvedValue([returnValue]),
  };
  mockUpdate.mockReturnValue(chain);
  return chain;
}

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
});

describe("listUsers", () => {
  it("returns paginated user results", async () => {
    const mockUsers = [
      {
        id: "u1",
        email: "alice@example.com",
        name: "Alice",
        role: "user",
        status: "active",
        cohortId: null,
        cohortName: null,
        enrolledAt: new Date(),
        createdAt: new Date(),
      },
    ];

    setupMockSelect(1, mockUsers);

    const result = await listUsers({ page: 1, pageSize: 20 });

    expect(result.total).toBe(1);
    expect(result.users).toEqual(mockUsers);
    expect(result.page).toBe(1);
    expect(result.pageSize).toBe(20);
    expect(result.totalPages).toBe(1);
  });

  it("calculates totalPages correctly", async () => {
    setupMockSelect(45, []);

    const result = await listUsers({ page: 1, pageSize: 20 });

    expect(result.totalPages).toBe(3);
  });

  it("defaults to page 1 and pageSize 20", async () => {
    setupMockSelect(0, []);

    const result = await listUsers();

    expect(result.page).toBe(1);
    expect(result.pageSize).toBe(20);
  });
});

describe("updateUser", () => {
  it("updates user status", async () => {
    mockUserFindFirst.mockResolvedValue({
      id: "u1",
      email: "alice@example.com",
      name: "Alice",
      status: "active",
      enrolledAt: null,
    });

    const updated = {
      id: "u1",
      email: "alice@example.com",
      name: "Alice",
      role: "user",
      status: "inactive",
      cohortId: null,
      enrolledAt: null,
      createdAt: new Date(),
    };
    setupMockUpdate(updated);

    const result = await updateUser({ userId: "u1", status: "inactive" });

    expect(result.status).toBe("inactive");
    expect(result.id).toBe("u1");
  });

  it("throws if user not found", async () => {
    mockUserFindFirst.mockResolvedValue(undefined);

    await expect(
      updateUser({ userId: "missing", status: "inactive" }),
    ).rejects.toThrow("User not found");
  });

  it("throws if no fields to update", async () => {
    mockUserFindFirst.mockResolvedValue({
      id: "u1",
      email: "alice@example.com",
      name: "Alice",
    });

    await expect(updateUser({ userId: "u1" })).rejects.toThrow(
      "No fields to update",
    );
  });

  it("sets enrolledAt when activating a user without enrollment date", async () => {
    mockUserFindFirst.mockResolvedValue({
      id: "u1",
      email: "bob@example.com",
      name: "Bob",
      status: "invited",
      enrolledAt: null,
    });

    const updated = {
      id: "u1",
      email: "bob@example.com",
      name: "Bob",
      role: "user",
      status: "active",
      cohortId: null,
      enrolledAt: new Date(),
      createdAt: new Date(),
    };
    const updateChain = setupMockUpdate(updated);

    await updateUser({ userId: "u1", status: "active" });

    expect(updateChain.set).toHaveBeenCalledWith(
      expect.objectContaining({
        status: "active",
        enrolledAt: expect.any(Date),
      }),
    );
  });

  it("resolves cohort name after update", async () => {
    mockUserFindFirst.mockResolvedValue({
      id: "u1",
      email: "alice@example.com",
      name: "Alice",
      status: "active",
      enrolledAt: new Date(),
    });

    const updated = {
      id: "u1",
      email: "alice@example.com",
      name: "Alice",
      role: "user",
      status: "active",
      cohortId: "c1",
      enrolledAt: new Date(),
      createdAt: new Date(),
    };
    setupMockUpdate(updated);
    mockCohortFindFirst.mockResolvedValue({ name: "Cohort A" });

    const result = await updateUser({ userId: "u1", cohortId: "c1" });

    expect(result.cohortName).toBe("Cohort A");
  });
});

describe("listCohorts", () => {
  it("returns active cohorts", async () => {
    const mockCohorts = [
      { id: "c1", name: "Cohort A", startDate: "2026-01-15" },
      { id: "c2", name: "Cohort B", startDate: "2026-03-01" },
    ];
    mockCohortFindMany.mockResolvedValue(mockCohorts);

    const result = await listCohorts();

    expect(result).toEqual(mockCohorts);
  });
});

describe("validateEmailBatch", () => {
  it("accepts valid emails", () => {
    const result = validateEmailBatch(["alice@example.com", "bob@test.org"]);

    expect(result.valid).toEqual(["alice@example.com", "bob@test.org"]);
    expect(result.invalid).toHaveLength(0);
  });

  it("rejects invalid email format", () => {
    const result = validateEmailBatch(["not-an-email", "valid@test.com"]);

    expect(result.valid).toEqual(["valid@test.com"]);
    expect(result.invalid).toHaveLength(1);
    expect(result.invalid[0].reason).toBe("Invalid email format");
  });

  it("detects duplicate emails in batch", () => {
    const result = validateEmailBatch([
      "alice@example.com",
      "alice@example.com",
    ]);

    expect(result.valid).toEqual(["alice@example.com"]);
    expect(result.invalid).toHaveLength(1);
    expect(result.invalid[0].reason).toBe("Duplicate email in batch");
  });

  it("handles mixed valid and invalid emails", () => {
    const result = validateEmailBatch([
      "valid@test.com",
      "bad-email",
      "another@example.com",
      "valid@test.com",
      "",
    ]);

    expect(result.valid).toEqual(["valid@test.com", "another@example.com"]);
    expect(result.invalid).toHaveLength(2);
  });

  it("trims and lowercases emails", () => {
    const result = validateEmailBatch(["  Alice@Example.COM  "]);

    expect(result.valid).toEqual(["alice@example.com"]);
  });

  it("skips empty strings", () => {
    const result = validateEmailBatch(["", "  ", "valid@test.com"]);

    expect(result.valid).toEqual(["valid@test.com"]);
    expect(result.invalid).toHaveLength(0);
  });
});

describe("queueInvitation", () => {
  it("inserts into invitation queue", async () => {
    const queued = {
      id: "q1",
      email: "alice@example.com",
      invitedBy: "admin-1",
      cohortId: null,
      status: "pending",
      nextRetryAt: new Date(Date.now() + 60_000),
      createdAt: new Date(),
    };
    setupMockInsert(queued);

    const result = await queueInvitation({
      email: "Alice@Example.com",
      invitedBy: "admin-1",
    });

    expect(result.email).toBe("alice@example.com");
    expect(result.status).toBe("pending");
  });

  it("includes cohortId when provided", async () => {
    const queued = {
      id: "q2",
      email: "bob@example.com",
      invitedBy: "admin-1",
      cohortId: "c1",
      status: "pending",
      nextRetryAt: new Date(),
      createdAt: new Date(),
    };
    const insertChain = setupMockInsert(queued);

    await queueInvitation({
      email: "bob@example.com",
      invitedBy: "admin-1",
      cohortId: "c1",
    });

    expect(insertChain.values).toHaveBeenCalledWith(
      expect.objectContaining({ cohortId: "c1" }),
    );
  });
});

describe("getUserStatusCounts", () => {
  it("returns counts by status", async () => {
    const rows = [
      { status: "active", count: 10 },
      { status: "invited", count: 5 },
      { status: "inactive", count: 2 },
    ];

    const chain = {
      from: vi.fn().mockReturnThis(),
      groupBy: vi.fn().mockResolvedValue(rows),
    };
    mockSelect.mockReturnValue(chain);

    const result = await getUserStatusCounts();

    expect(result.total).toBe(17);
    expect(result.active).toBe(10);
    expect(result.invited).toBe(5);
    expect(result.inactive).toBe(2);
  });

  it("returns zeros when no users exist", async () => {
    const chain = {
      from: vi.fn().mockReturnThis(),
      groupBy: vi.fn().mockResolvedValue([]),
    };
    mockSelect.mockReturnValue(chain);

    const result = await getUserStatusCounts();

    expect(result.total).toBe(0);
    expect(result.active).toBe(0);
    expect(result.invited).toBe(0);
    expect(result.inactive).toBe(0);
  });
});
