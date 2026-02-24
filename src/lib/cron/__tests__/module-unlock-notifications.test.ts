import { describe, expect, it, vi, beforeEach } from "vitest";

vi.mock("@/db", () => ({
  db: {
    select: vi.fn(),
    insert: vi.fn(),
  },
}));

vi.mock("@/db/schema/user", () => ({
  users: { id: "id", name: "name", email: "email", status: "status", enrolledAt: "enrolledAt" },
}));

vi.mock("@/db/schema/course-module", () => ({
  courseModules: { id: "id", title: "title", unlockDayOffset: "unlockDayOffset", isPublished: "isPublished", sortOrder: "sortOrder" },
}));

vi.mock("@/db/schema/notification", () => ({
  notifications: { id: "id", userId: "userId", type: "type", title: "title", body: "body" },
}));

vi.mock("@/lib/course/queries", () => ({
  isModuleUnlocked: vi.fn(),
}));

import { db } from "@/db";
import { isModuleUnlocked } from "@/lib/course/queries";
import { sendModuleUnlockNotifications } from "../module-unlock-notifications";

const mockDb = db as unknown as {
  select: ReturnType<typeof vi.fn>;
  insert: ReturnType<typeof vi.fn>;
};

const mockIsModuleUnlocked = vi.mocked(isModuleUnlocked);

function makeChain(data: unknown[]): unknown {
  const thenFn = (resolve: (v: unknown) => void) => resolve(data);
  const chain: Record<string, unknown> = {};
  for (const m of ["from", "where", "orderBy", "limit", "offset", "groupBy", "values"]) {
    chain[m] = vi.fn().mockReturnValue(chain);
  }
  chain.then = thenFn;
  return chain;
}

describe("sendModuleUnlockNotifications", () => {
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

  it("returns 0 when no enrolled users exist", async () => {
    setupSelectCalls([]);

    const result = await sendModuleUnlockNotifications(new Date("2026-02-23T00:00:00Z"));
    expect(result).toEqual({ sent: 0, skipped: 0, errors: 0 });
  });

  it("returns 0 when users have no enrollment date", async () => {
    setupSelectCalls(
      [{ id: "user-1", name: "Alice", enrolledAt: null }],
    );

    const result = await sendModuleUnlockNotifications(new Date("2026-02-23T00:00:00Z"));
    expect(result).toEqual({ sent: 0, skipped: 0, errors: 0 });
  });

  it("returns 0 when no published modules exist", async () => {
    setupSelectCalls(
      [{ id: "user-1", name: "Alice", enrolledAt: new Date("2026-02-01") }],
      [],
    );

    const result = await sendModuleUnlockNotifications(new Date("2026-02-23T00:00:00Z"));
    expect(result.sent).toBe(0);
  });

  it("sends notification when module unlocks today", async () => {
    setupSelectCalls(
      [{ id: "user-1", name: "Alice", enrolledAt: new Date("2026-02-16") }],
      [{ id: "mod-1", title: "Week 2: Basics", unlockDayOffset: 7 }],
      [],
    );

    mockIsModuleUnlocked
      .mockReturnValueOnce(true)
      .mockReturnValueOnce(false);

    mockDb.insert.mockReturnValue(makeChain(undefined as unknown as unknown[]));

    const result = await sendModuleUnlockNotifications(new Date("2026-02-23T00:00:00Z"));
    expect(result.sent).toBe(1);
    expect(mockDb.insert).toHaveBeenCalled();
  });

  it("skips modules already unlocked yesterday (not new)", async () => {
    setupSelectCalls(
      [{ id: "user-1", name: "Alice", enrolledAt: new Date("2026-02-01") }],
      [{ id: "mod-1", title: "Week 1: Intro", unlockDayOffset: 0 }],
    );

    mockIsModuleUnlocked
      .mockReturnValueOnce(true)
      .mockReturnValueOnce(true);

    const result = await sendModuleUnlockNotifications(new Date("2026-02-23T00:00:00Z"));
    expect(result.sent).toBe(0);
  });

  it("skips modules not yet unlocked", async () => {
    setupSelectCalls(
      [{ id: "user-1", name: "Alice", enrolledAt: new Date("2026-02-20") }],
      [{ id: "mod-1", title: "Week 4", unlockDayOffset: 28 }],
    );

    mockIsModuleUnlocked.mockReturnValueOnce(false);

    const result = await sendModuleUnlockNotifications(new Date("2026-02-23T00:00:00Z"));
    expect(result.sent).toBe(0);
  });

  it("skips if notification already exists (idempotent)", async () => {
    setupSelectCalls(
      [{ id: "user-1", name: "Alice", enrolledAt: new Date("2026-02-16") }],
      [{ id: "mod-1", title: "Week 2", unlockDayOffset: 7 }],
      [{ id: "existing-notif" }],
    );

    mockIsModuleUnlocked
      .mockReturnValueOnce(true)
      .mockReturnValueOnce(false);

    const result = await sendModuleUnlockNotifications(new Date("2026-02-23T00:00:00Z"));
    expect(result.skipped).toBe(1);
    expect(result.sent).toBe(0);
  });

  it("handles insert errors gracefully", async () => {
    setupSelectCalls(
      [{ id: "user-1", name: "Alice", enrolledAt: new Date("2026-02-16") }],
      [{ id: "mod-1", title: "Week 2", unlockDayOffset: 7 }],
      [],
    );

    mockIsModuleUnlocked
      .mockReturnValueOnce(true)
      .mockReturnValueOnce(false);

    mockDb.insert.mockReturnValue({
      values: vi.fn().mockRejectedValue(new Error("DB error")),
    });

    const result = await sendModuleUnlockNotifications(new Date("2026-02-23T00:00:00Z"));
    expect(result.errors).toBe(1);
    expect(result.sent).toBe(0);
  });

  it("handles multiple users and modules", async () => {
    setupSelectCalls(
      [
        { id: "user-1", name: "Alice", enrolledAt: new Date("2026-02-16") },
        { id: "user-2", name: "Bob", enrolledAt: new Date("2026-02-16") },
      ],
      [{ id: "mod-1", title: "Week 2", unlockDayOffset: 7 }],
      [],
      [],
    );

    mockIsModuleUnlocked
      .mockReturnValueOnce(true).mockReturnValueOnce(false)
      .mockReturnValueOnce(true).mockReturnValueOnce(false);

    mockDb.insert.mockReturnValue(makeChain(undefined as unknown as unknown[]));

    const result = await sendModuleUnlockNotifications(new Date("2026-02-23T00:00:00Z"));
    expect(result.sent).toBe(2);
  });
});
