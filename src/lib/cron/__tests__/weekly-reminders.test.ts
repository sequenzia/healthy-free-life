import { describe, expect, it, vi, beforeEach } from "vitest";

vi.mock("@/db", () => ({
  db: {
    select: vi.fn(),
    insert: vi.fn(),
  },
}));

vi.mock("@/db/schema/user", () => ({
  users: { id: "id", name: "name", email: "email", status: "status" },
}));

vi.mock("@/db/schema/weekly-assessment", () => ({
  weeklyAssessments: { userId: "userId", weekOf: "weekOf" },
}));

vi.mock("@/db/schema/notification", () => ({
  notifications: { userId: "userId", type: "type", title: "title", body: "body", createdAt: "createdAt" },
}));

vi.mock("@/db/schema/notification-preferences", () => ({
  notificationPreferences: { userId: "userId", emailReminders: "emailReminders" },
}));

import { db } from "@/db";
import { getCurrentWeekStart, sendWeeklyReminders } from "../weekly-reminders";

const mockDb = db as unknown as {
  select: ReturnType<typeof vi.fn>;
  insert: ReturnType<typeof vi.fn>;
};

/**
 * Create a thenable chain mock: every method call returns itself,
 * and awaiting it resolves with the data.
 */
function makeChain(data: unknown[]): unknown {
  const thenFn = (resolve: (v: unknown) => void) => resolve(data);
  const chain: Record<string, unknown> = {};
  const methods = ["from", "where", "orderBy", "limit", "offset", "groupBy", "values"];
  for (const m of methods) {
    chain[m] = vi.fn().mockReturnValue(chain);
  }
  chain.then = thenFn;
  return chain;
}

describe("getCurrentWeekStart", () => {
  it("returns the Monday of the current week for a Monday date", () => {
    expect(getCurrentWeekStart(new Date("2026-02-23T10:00:00Z"))).toBe("2026-02-23");
  });

  it("returns the previous Monday for a Wednesday date", () => {
    expect(getCurrentWeekStart(new Date("2026-02-25T10:00:00Z"))).toBe("2026-02-23");
  });

  it("returns the previous Monday for a Sunday date", () => {
    expect(getCurrentWeekStart(new Date("2026-03-01T10:00:00Z"))).toBe("2026-02-23");
  });

  it("returns the previous Monday for a Saturday date", () => {
    expect(getCurrentWeekStart(new Date("2026-02-28T10:00:00Z"))).toBe("2026-02-23");
  });
});

describe("sendWeeklyReminders", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  function setupSelectCalls(...results: unknown[][]) {
    let idx = 0;
    mockDb.select.mockImplementation(() => {
      const data = results[idx] ?? [];
      idx++;
      return makeChain(data);
    });
  }

  it("returns 0 sent when no active users exist", async () => {
    setupSelectCalls([]);

    const result = await sendWeeklyReminders(new Date("2026-02-23T08:00:00Z"));
    expect(result).toEqual({ sent: 0, skipped: 0, errors: 0 });
  });

  it("skips users who already logged an assessment this week", async () => {
    setupSelectCalls(
      [{ id: "user-1", name: "Alice", email: "alice@test.com" }],
      [{ userId: "user-1" }],
      [],
      [],
    );

    const result = await sendWeeklyReminders(new Date("2026-02-23T08:00:00Z"));
    expect(result.skipped).toBe(1);
    expect(result.sent).toBe(0);
  });

  it("skips users with email reminders disabled", async () => {
    setupSelectCalls(
      [{ id: "user-1", name: "Alice", email: "alice@test.com" }],
      [],
      [{ userId: "user-1" }],
      [],
    );

    const result = await sendWeeklyReminders(new Date("2026-02-23T08:00:00Z"));
    expect(result.skipped).toBe(1);
    expect(result.sent).toBe(0);
  });

  it("skips users who already received a reminder this week (idempotent)", async () => {
    setupSelectCalls(
      [{ id: "user-1", name: "Alice", email: "alice@test.com" }],
      [],
      [],
      [{ userId: "user-1" }],
    );

    const result = await sendWeeklyReminders(new Date("2026-02-23T08:00:00Z"));
    expect(result.skipped).toBe(1);
    expect(result.sent).toBe(0);
  });

  it("sends reminders to users who need them", async () => {
    setupSelectCalls(
      [{ id: "user-1", name: "Alice", email: "alice@test.com" }],
      [],
      [],
      [],
    );

    mockDb.insert.mockReturnValue(makeChain(undefined as unknown as unknown[]));

    const result = await sendWeeklyReminders(new Date("2026-02-23T08:00:00Z"));
    expect(result.sent).toBe(1);
    expect(result.skipped).toBe(0);
    expect(mockDb.insert).toHaveBeenCalled();
  });

  it("counts errors when notification insert fails", async () => {
    setupSelectCalls(
      [{ id: "user-1", name: "Alice", email: "alice@test.com" }],
      [],
      [],
      [],
    );

    mockDb.insert.mockReturnValue({
      values: vi.fn().mockRejectedValue(new Error("DB error")),
    });

    const result = await sendWeeklyReminders(new Date("2026-02-23T08:00:00Z"));
    expect(result.errors).toBe(1);
    expect(result.sent).toBe(0);
  });

  it("handles multiple users with mixed status", async () => {
    setupSelectCalls(
      [
        { id: "user-1", name: "Alice", email: "alice@test.com" },
        { id: "user-2", name: "Bob", email: "bob@test.com" },
      ],
      [{ userId: "user-1" }],
      [],
      [],
    );

    mockDb.insert.mockReturnValue(makeChain(undefined as unknown as unknown[]));

    const result = await sendWeeklyReminders(new Date("2026-02-23T08:00:00Z"));
    expect(result.sent).toBe(1);
    expect(result.skipped).toBe(1);
  });
});
