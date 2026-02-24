import { describe, expect, it, vi, beforeEach } from "vitest";

vi.mock("@/db", () => ({
  db: {
    select: vi.fn(),
    insert: vi.fn(),
  },
}));

vi.mock("@/db/schema/user", () => ({
  users: { id: "id", name: "name", email: "email", status: "status", role: "role" },
}));

vi.mock("@/db/schema/weekly-assessment", () => ({
  weeklyAssessments: { userId: "userId", createdAt: "createdAt" },
}));

vi.mock("@/db/schema/notification", () => ({
  notifications: { id: "id", userId: "userId", type: "type", title: "title", body: "body", createdAt: "createdAt" },
}));

import { db } from "@/db";
import { sendInactiveAlerts } from "../inactive-alerts";

const mockDb = db as unknown as {
  select: ReturnType<typeof vi.fn>;
  insert: ReturnType<typeof vi.fn>;
};

function makeChain(data: unknown[]): unknown {
  const thenFn = (resolve: (v: unknown) => void) => resolve(data);
  const chain: Record<string, unknown> = {};
  for (const m of ["from", "where", "orderBy", "limit", "offset", "groupBy", "values"]) {
    chain[m] = vi.fn().mockReturnValue(chain);
  }
  chain.then = thenFn;
  return chain;
}

describe("sendInactiveAlerts", () => {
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

  it("returns 0 when no active users exist", async () => {
    setupSelectCalls([]);

    const result = await sendInactiveAlerts(new Date("2026-02-23T06:00:00Z"));
    expect(result).toEqual({ alerts: 0, skipped: 0, errors: 0 });
  });

  it("returns 0 when no admin users exist", async () => {
    setupSelectCalls(
      [{ id: "user-1", name: "Alice", email: "alice@test.com" }],
      [],
    );

    const result = await sendInactiveAlerts(new Date("2026-02-23T06:00:00Z"));
    expect(result.alerts).toBe(0);
    expect(result.skipped).toBe(1);
  });

  it("skips users who recently logged tracking data", async () => {
    const now = new Date("2026-02-23T06:00:00Z");
    const recentDate = new Date("2026-02-20T10:00:00Z");

    setupSelectCalls(
      [{ id: "user-1", name: "Alice", email: "alice@test.com" }],
      [{ id: "admin-1" }],
      [{ createdAt: recentDate }],
    );

    const result = await sendInactiveAlerts(now);
    expect(result.alerts).toBe(0);
    expect(result.skipped).toBe(1);
  });

  it("sends alert for users with no assessments at all", async () => {
    setupSelectCalls(
      [{ id: "user-1", name: "Alice", email: "alice@test.com" }],
      [{ id: "admin-1" }],
      [],
      [],
    );

    mockDb.insert.mockReturnValue(makeChain(undefined as unknown as unknown[]));

    const result = await sendInactiveAlerts(new Date("2026-02-23T06:00:00Z"));
    expect(result.alerts).toBe(1);
    expect(mockDb.insert).toHaveBeenCalled();
  });

  it("sends alert for users inactive 7+ days", async () => {
    const oldDate = new Date("2026-02-10T10:00:00Z");

    setupSelectCalls(
      [{ id: "user-1", name: "Alice", email: "alice@test.com" }],
      [{ id: "admin-1" }],
      [{ createdAt: oldDate }],
      [],
    );

    mockDb.insert.mockReturnValue(makeChain(undefined as unknown as unknown[]));

    const result = await sendInactiveAlerts(new Date("2026-02-23T06:00:00Z"));
    expect(result.alerts).toBe(1);
  });

  it("skips users who already have a recent inactive alert (idempotent)", async () => {
    setupSelectCalls(
      [{ id: "user-1", name: "Alice", email: "alice@test.com" }],
      [{ id: "admin-1" }],
      [],
      [{ id: "notif-1" }],
    );

    const result = await sendInactiveAlerts(new Date("2026-02-23T06:00:00Z"));
    expect(result.skipped).toBe(1);
    expect(result.alerts).toBe(0);
  });

  it("sends alerts to multiple admins", async () => {
    setupSelectCalls(
      [{ id: "user-1", name: "Alice", email: "alice@test.com" }],
      [{ id: "admin-1" }, { id: "admin-2" }],
      [],
      [],
    );

    mockDb.insert.mockReturnValue(makeChain(undefined as unknown as unknown[]));

    const result = await sendInactiveAlerts(new Date("2026-02-23T06:00:00Z"));
    expect(result.alerts).toBe(1);
    expect(mockDb.insert).toHaveBeenCalledTimes(2);
  });
});
