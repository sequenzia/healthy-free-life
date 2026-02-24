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
  weeklyAssessments: { userId: "userId", weekOf: "weekOf", totalHec: "totalHec" },
}));

vi.mock("@/db/schema/notification", () => ({
  notifications: { id: "id", userId: "userId", type: "type", title: "title", body: "body", createdAt: "createdAt" },
}));

import { db } from "@/db";
import { sendHecDeclineAlerts } from "../hec-decline-alerts";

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

describe("sendHecDeclineAlerts", () => {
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

    const result = await sendHecDeclineAlerts(new Date("2026-02-23T07:00:00Z"));
    expect(result).toEqual({ alerts: 0, skipped: 0, errors: 0 });
  });

  it("returns 0 when no admin users exist", async () => {
    setupSelectCalls(
      [{ id: "user-1", name: "Alice", email: "alice@test.com" }],
      [],
    );

    const result = await sendHecDeclineAlerts(new Date("2026-02-23T07:00:00Z"));
    expect(result.alerts).toBe(0);
    expect(result.skipped).toBe(1);
  });

  it("skips users with fewer than 3 assessments with HEC", async () => {
    setupSelectCalls(
      [{ id: "user-1", name: "Alice", email: "alice@test.com" }],
      [{ id: "admin-1" }],
      [
        { weekOf: "2026-02-16", totalHec: 18 },
        { weekOf: "2026-02-09", totalHec: 20 },
      ],
    );

    const result = await sendHecDeclineAlerts(new Date("2026-02-23T07:00:00Z"));
    expect(result.skipped).toBe(1);
    expect(result.alerts).toBe(0);
  });

  it("skips users without consecutive declines", async () => {
    setupSelectCalls(
      [{ id: "user-1", name: "Alice", email: "alice@test.com" }],
      [{ id: "admin-1" }],
      [
        { weekOf: "2026-02-23", totalHec: 20 },
        { weekOf: "2026-02-16", totalHec: 18 },
        { weekOf: "2026-02-09", totalHec: 22 },
        { weekOf: "2026-02-02", totalHec: 15 },
      ],
    );

    const result = await sendHecDeclineAlerts(new Date("2026-02-23T07:00:00Z"));
    expect(result.skipped).toBe(1);
    expect(result.alerts).toBe(0);
  });

  it("sends alert for 3+ consecutive weeks of declining HEC", async () => {
    setupSelectCalls(
      [{ id: "user-1", name: "Alice", email: "alice@test.com" }],
      [{ id: "admin-1" }],
      [
        { weekOf: "2026-02-23", totalHec: 10 },
        { weekOf: "2026-02-16", totalHec: 14 },
        { weekOf: "2026-02-09", totalHec: 18 },
        { weekOf: "2026-02-02", totalHec: 22 },
      ],
      [],
    );

    mockDb.insert.mockReturnValue(makeChain(undefined as unknown as unknown[]));

    const result = await sendHecDeclineAlerts(new Date("2026-02-23T07:00:00Z"));
    expect(result.alerts).toBe(1);
    expect(mockDb.insert).toHaveBeenCalled();
  });

  it("skips if existing alert was already sent this week (idempotent)", async () => {
    setupSelectCalls(
      [{ id: "user-1", name: "Alice", email: "alice@test.com" }],
      [{ id: "admin-1" }],
      [
        { weekOf: "2026-02-23", totalHec: 10 },
        { weekOf: "2026-02-16", totalHec: 14 },
        { weekOf: "2026-02-09", totalHec: 18 },
        { weekOf: "2026-02-02", totalHec: 22 },
      ],
      [{ id: "existing-notif" }],
    );

    const result = await sendHecDeclineAlerts(new Date("2026-02-23T07:00:00Z"));
    expect(result.skipped).toBe(1);
    expect(result.alerts).toBe(0);
  });

  it("ignores null HEC values when counting declines", async () => {
    setupSelectCalls(
      [{ id: "user-1", name: "Alice", email: "alice@test.com" }],
      [{ id: "admin-1" }],
      [
        { weekOf: "2026-02-23", totalHec: null },
        { weekOf: "2026-02-16", totalHec: 14 },
        { weekOf: "2026-02-09", totalHec: 18 },
        { weekOf: "2026-02-02", totalHec: 22 },
      ],
    );

    const result = await sendHecDeclineAlerts(new Date("2026-02-23T07:00:00Z"));
    expect(result.skipped).toBe(1);
    expect(result.alerts).toBe(0);
  });

  it("detects decline from most recent non-null values", async () => {
    setupSelectCalls(
      [{ id: "user-1", name: "Alice", email: "alice@test.com" }],
      [{ id: "admin-1" }],
      [
        { weekOf: "2026-02-23", totalHec: 8 },
        { weekOf: "2026-02-16", totalHec: 12 },
        { weekOf: "2026-02-09", totalHec: 16 },
        { weekOf: "2026-02-02", totalHec: 20 },
        { weekOf: "2026-01-26", totalHec: 24 },
      ],
      [],
    );

    mockDb.insert.mockReturnValue(makeChain(undefined as unknown as unknown[]));

    const result = await sendHecDeclineAlerts(new Date("2026-02-23T07:00:00Z"));
    expect(result.alerts).toBe(1);
  });
});
