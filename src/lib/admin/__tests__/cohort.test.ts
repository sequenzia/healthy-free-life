import { describe, expect, it, vi, beforeEach } from "vitest";

// Mock the database module
vi.mock("@/db", () => {
  const mockDb = {
    query: {
      cohorts: {
        findFirst: vi.fn(),
      },
    },
    select: vi.fn(),
  };
  return { db: mockDb };
});

vi.mock("@/db/schema", () => ({
  cohorts: {
    id: "id",
    name: "name",
    startDate: "start_date",
    isActive: "is_active",
  },
  users: {
    id: "id",
    name: "name",
    cohortId: "cohort_id",
    status: "status",
  },
  weeklyAssessments: {
    id: "id",
    userId: "user_id",
    weekOf: "week_of",
    totalHec: "total_hec",
    scenario: "scenario",
  },
  mealEntries: {
    id: "id",
    userId: "user_id",
    date: "date",
    protein: "protein",
    greens: "greens",
    mealSlot: "meal_slot",
  },
  notifications: {
    id: "id",
    userId: "user_id",
    type: "type",
    body: "body",
    isRead: "is_read",
    createdAt: "created_at",
  },
}));

vi.mock("drizzle-orm", () => ({
  eq: vi.fn((col, val) => ({ col, val, op: "eq" })),
  and: vi.fn((...args: unknown[]) => ({ args, op: "and" })),
  gte: vi.fn((col, val) => ({ col, val, op: "gte" })),
  inArray: vi.fn((col, vals) => ({ col, vals, op: "inArray" })),
  desc: vi.fn((col) => ({ direction: "desc", col })),
  sql: Object.assign(
    vi.fn((..._args: unknown[]) => ({ sql: true })),
    {
      join: vi.fn((..._args: unknown[]) => ({ join: true })),
    },
  ),
}));

import { db } from "@/db";
import { getCohortOverview, getCurrentWeekStart } from "../cohort";

const mockCohortFindFirst = db.query.cohorts.findFirst as ReturnType<typeof vi.fn>;
const mockSelect = db.select as ReturnType<typeof vi.fn>;

/**
 * Helper to set up a sequence of mock select calls.
 * Each entry in `responses` corresponds to one db.select() call.
 */
function setupMockSelectSequence(responses: unknown[][]) {
  let callIndex = 0;
  mockSelect.mockImplementation(() => {
    const response = responses[callIndex] ?? [];
    callIndex++;
    const chain = {
      from: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      groupBy: vi.fn().mockReturnThis(),
      orderBy: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      then: vi.fn(),
    };
    // Make the chain thenable (resolves when awaited)
    const promise = Promise.resolve(response);
    chain.from.mockReturnValue({
      where: vi.fn().mockReturnValue({
        groupBy: vi.fn().mockResolvedValue(response),
        orderBy: vi.fn().mockReturnValue({
          limit: vi.fn().mockResolvedValue(response),
        }),
        then: (resolve: (v: unknown) => void) => promise.then(resolve),
        [Symbol.toStringTag]: "Promise",
      }),
      leftJoin: vi.fn().mockReturnValue({
        where: vi.fn().mockResolvedValue(response),
      }),
      then: (resolve: (v: unknown) => void) => promise.then(resolve),
      [Symbol.toStringTag]: "Promise",
    });
    return chain;
  });
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("getCurrentWeekStart", () => {
  it("returns Monday for a Wednesday date", () => {
    // 2026-02-25 is a Wednesday
    const result = getCurrentWeekStart(new Date("2026-02-25T12:00:00Z"));
    expect(result).toBe("2026-02-23");
  });

  it("returns Monday for a Monday date", () => {
    const result = getCurrentWeekStart(new Date("2026-02-23T12:00:00Z"));
    expect(result).toBe("2026-02-23");
  });

  it("returns Monday for a Sunday date", () => {
    // 2026-03-01 is a Sunday
    const result = getCurrentWeekStart(new Date("2026-03-01T12:00:00Z"));
    expect(result).toBe("2026-02-23");
  });

  it("returns Monday for a Saturday date", () => {
    // 2026-02-28 is a Saturday
    const result = getCurrentWeekStart(new Date("2026-02-28T12:00:00Z"));
    expect(result).toBe("2026-02-23");
  });
});

describe("getCohortOverview", () => {
  it("throws when cohort not found", async () => {
    mockCohortFindFirst.mockResolvedValue(undefined);

    await expect(getCohortOverview("missing-id")).rejects.toThrow(
      "Cohort not found",
    );
  });

  it("returns zeros for empty cohort", async () => {
    mockCohortFindFirst.mockResolvedValue({
      id: "c1",
      name: "Spring 2026",
      startDate: "2026-03-01",
    });

    // Cohort users query returns empty
    setupMockSelectSequence([[]]);

    const result = await getCohortOverview("c1");

    expect(result.totalUsers).toBe(0);
    expect(result.activeThisWeek).toBe(0);
    expect(result.averageHec).toBe(0);
    expect(result.averageCompliance).toBe(0);
    expect(result.scenarioDistribution).toEqual({
      scenario1: 0,
      scenario2: 0,
      scenario3: 0,
      scenario4: 0,
    });
    expect(result.engagement.percentTrackedThisWeek).toBe(0);
    expect(result.engagement.usersTrackedThisWeek).toBe(0);
    expect(result.alerts).toEqual([]);
  });

  it("returns correct cohort info", async () => {
    mockCohortFindFirst.mockResolvedValue({
      id: "c1",
      name: "Spring 2026",
      startDate: "2026-03-01",
    });

    setupMockSelectSequence([[]]);

    const result = await getCohortOverview("c1");

    expect(result.cohort).toEqual({
      id: "c1",
      name: "Spring 2026",
      startDate: "2026-03-01",
    });
  });

  it("returns correct total user count", async () => {
    mockCohortFindFirst.mockResolvedValue({
      id: "c1",
      name: "Spring 2026",
      startDate: "2026-03-01",
    });

    // Users query
    const users = [
      { id: "u1", name: "Alice" },
      { id: "u2", name: "Bob" },
      { id: "u3", name: "Charlie" },
    ];

    // Set up: users, assessmentUsersThisWeek, mealUsersThisWeek, hecResult, complianceResult, scenarioRows, alertRows
    setupMockSelectSequence([
      users,
      [], // assessment users
      [], // meal users
      [{ avgHec: 0 }], // avg hec
      [{ totalMeals: 0, compliantMeals: 0 }], // compliance
      [], // scenario distribution
      [], // alerts
    ]);

    const result = await getCohortOverview("c1", new Date("2026-02-23T12:00:00Z"));

    expect(result.totalUsers).toBe(3);
  });

  it("counts active users this week from assessments and meals", async () => {
    mockCohortFindFirst.mockResolvedValue({
      id: "c1",
      name: "Test",
      startDate: "2026-01-01",
    });

    const users = [
      { id: "u1", name: "Alice" },
      { id: "u2", name: "Bob" },
      { id: "u3", name: "Charlie" },
    ];

    setupMockSelectSequence([
      users,
      [{ userId: "u1" }], // assessment user
      [{ userId: "u2" }], // meal user (different)
      [{ avgHec: 15.5 }],
      [{ totalMeals: 5, compliantMeals: 3 }],
      [],
      [],
    ]);

    const result = await getCohortOverview("c1", new Date("2026-02-23T12:00:00Z"));

    expect(result.activeThisWeek).toBe(2);
  });

  it("deduplicates users active in both assessments and meals", async () => {
    mockCohortFindFirst.mockResolvedValue({
      id: "c1",
      name: "Test",
      startDate: "2026-01-01",
    });

    const users = [
      { id: "u1", name: "Alice" },
      { id: "u2", name: "Bob" },
    ];

    setupMockSelectSequence([
      users,
      [{ userId: "u1" }], // assessment
      [{ userId: "u1" }], // meal (same user)
      [{ avgHec: 18 }],
      [{ totalMeals: 3, compliantMeals: 2 }],
      [],
      [],
    ]);

    const result = await getCohortOverview("c1", new Date("2026-02-23T12:00:00Z"));

    expect(result.activeThisWeek).toBe(1);
  });

  it("returns zero active when all users inactive", async () => {
    mockCohortFindFirst.mockResolvedValue({
      id: "c1",
      name: "Test",
      startDate: "2026-01-01",
    });

    const users = [
      { id: "u1", name: "Alice" },
      { id: "u2", name: "Bob" },
    ];

    setupMockSelectSequence([
      users,
      [], // no assessments
      [], // no meals
      [{ avgHec: 0 }],
      [{ totalMeals: 0, compliantMeals: 0 }],
      [],
      [],
    ]);

    const result = await getCohortOverview("c1", new Date("2026-02-23T12:00:00Z"));

    expect(result.activeThisWeek).toBe(0);
    expect(result.engagement.usersTrackedThisWeek).toBe(0);
    expect(result.engagement.percentTrackedThisWeek).toBe(0);
  });

  it("computes average HEC from DB result", async () => {
    mockCohortFindFirst.mockResolvedValue({
      id: "c1",
      name: "Test",
      startDate: "2026-01-01",
    });

    setupMockSelectSequence([
      [{ id: "u1", name: "Alice" }, { id: "u2", name: "Bob" }],
      [{ userId: "u1" }, { userId: "u2" }],
      [],
      [{ avgHec: 18.5 }],
      [{ totalMeals: 6, compliantMeals: 4 }],
      [],
      [],
    ]);

    const result = await getCohortOverview("c1", new Date("2026-02-23T12:00:00Z"));

    expect(result.averageHec).toBe(18.5);
  });

  it("computes average compliance as ratio", async () => {
    mockCohortFindFirst.mockResolvedValue({
      id: "c1",
      name: "Test",
      startDate: "2026-01-01",
    });

    setupMockSelectSequence([
      [{ id: "u1", name: "Alice" }],
      [],
      [],
      [{ avgHec: 0 }],
      [{ totalMeals: 10, compliantMeals: 7 }],
      [],
      [],
    ]);

    const result = await getCohortOverview("c1", new Date("2026-02-23T12:00:00Z"));

    expect(result.averageCompliance).toBe(0.7);
  });

  it("returns zero compliance when no meals logged", async () => {
    mockCohortFindFirst.mockResolvedValue({
      id: "c1",
      name: "Test",
      startDate: "2026-01-01",
    });

    setupMockSelectSequence([
      [{ id: "u1", name: "Alice" }],
      [],
      [],
      [{ avgHec: 0 }],
      [{ totalMeals: 0, compliantMeals: 0 }],
      [],
      [],
    ]);

    const result = await getCohortOverview("c1", new Date("2026-02-23T12:00:00Z"));

    expect(result.averageCompliance).toBe(0);
  });

  it("maps scenario distribution correctly", async () => {
    mockCohortFindFirst.mockResolvedValue({
      id: "c1",
      name: "Test",
      startDate: "2026-01-01",
    });

    setupMockSelectSequence([
      [{ id: "u1", name: "A" }, { id: "u2", name: "B" }, { id: "u3", name: "C" }, { id: "u4", name: "D" }],
      [],
      [],
      [{ avgHec: 0 }],
      [{ totalMeals: 0, compliantMeals: 0 }],
      [
        { scenario: 1, count: 10 },
        { scenario: 2, count: 8 },
        { scenario: 3, count: 5 },
        { scenario: 4, count: 3 },
      ],
      [],
    ]);

    const result = await getCohortOverview("c1", new Date("2026-02-23T12:00:00Z"));

    expect(result.scenarioDistribution).toEqual({
      scenario1: 10,
      scenario2: 8,
      scenario3: 5,
      scenario4: 3,
    });
  });

  it("computes engagement percentage", async () => {
    mockCohortFindFirst.mockResolvedValue({
      id: "c1",
      name: "Test",
      startDate: "2026-01-01",
    });

    const users = [
      { id: "u1", name: "A" },
      { id: "u2", name: "B" },
      { id: "u3", name: "C" },
      { id: "u4", name: "D" },
    ];

    setupMockSelectSequence([
      users,
      [{ userId: "u1" }, { userId: "u2" }, { userId: "u3" }], // 3 with assessments
      [], // no meal-only users
      [{ avgHec: 15 }],
      [{ totalMeals: 9, compliantMeals: 6 }],
      [],
      [],
    ]);

    const result = await getCohortOverview("c1", new Date("2026-02-23T12:00:00Z"));

    expect(result.engagement.usersTrackedThisWeek).toBe(3);
    expect(result.engagement.percentTrackedThisWeek).toBe(0.75);
  });

  it("includes alert notifications for cohort users", async () => {
    mockCohortFindFirst.mockResolvedValue({
      id: "c1",
      name: "Test",
      startDate: "2026-01-01",
    });

    const alertDate = new Date("2026-02-22T08:00:00Z");

    setupMockSelectSequence([
      [{ id: "u1", name: "Jane Doe" }],
      [],
      [],
      [{ avgHec: 0 }],
      [{ totalMeals: 0, compliantMeals: 0 }],
      [],
      [
        {
          userId: "u1",
          type: "alert",
          body: "No tracking data for 10 days",
          createdAt: alertDate,
        },
      ],
    ]);

    const result = await getCohortOverview("c1", new Date("2026-02-23T12:00:00Z"));

    expect(result.alerts).toHaveLength(1);
    expect(result.alerts[0]).toEqual({
      userId: "u1",
      userName: "Jane Doe",
      type: "alert",
      message: "No tracking data for 10 days",
      createdAt: alertDate,
    });
  });
});
