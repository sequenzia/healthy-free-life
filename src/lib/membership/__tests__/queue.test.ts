import { beforeEach, describe, expect, it, vi } from "vitest";

import type { MembershipApiClient } from "../client";
import { enqueueSyncRetry, processSyncQueue } from "../queue";
import type { SyncQueueItem, SyncQueueRepository } from "../queue";

function createMockRepo(
  overrides?: Partial<SyncQueueRepository>,
): SyncQueueRepository {
  return {
    insert: vi.fn().mockImplementation(async (item) => ({
      id: "queue-1",
      ...item,
      completedAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    })),
    findPendingItems: vi.fn().mockResolvedValue([]),
    updateStatus: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

function createMockClient(
  overrides?: Partial<MembershipApiClient>,
): MembershipApiClient {
  return {
    createMember: vi.fn().mockResolvedValue({
      success: true,
      data: { id: "member-1", email: "test@example.com" },
      statusCode: 201,
    }),
    attachHub: vi.fn().mockResolvedValue({ success: true, statusCode: 200 }),
    detachHub: vi.fn().mockResolvedValue({ success: true, statusCode: 200 }),
    getFiles: vi.fn().mockResolvedValue({ success: true, data: [], statusCode: 200 }),
    request: vi.fn(),
    ...overrides,
  } as unknown as MembershipApiClient;
}

describe("enqueueSyncRetry", () => {
  it("inserts a pending queue item with retry metadata", async () => {
    const repo = createMockRepo();

    const result = await enqueueSyncRetry(repo, {
      userId: "user-1",
      action: "create_member",
      payload: { email: "user@example.com", firstName: "John" },
      error: "API unavailable",
    });

    expect(repo.insert).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: "user-1",
        action: "create_member",
        status: "pending",
        payload: { email: "user@example.com", firstName: "John" },
        attempts: 1,
        maxAttempts: 3,
        lastError: "API unavailable",
      }),
    );
    expect(result.id).toBe("queue-1");
  });

  it("sets nextRetryAt to 1 second from now (base backoff)", async () => {
    const repo = createMockRepo();

    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));

    await enqueueSyncRetry(repo, {
      userId: "user-1",
      action: "create_member",
      error: "Timeout",
    });

    const insertCall = (repo.insert as ReturnType<typeof vi.fn>).mock.calls[0][0];
    expect(insertCall.nextRetryAt.getTime()).toBe(
      new Date("2026-01-01T00:00:01Z").getTime(),
    );

    vi.useRealTimers();
  });

  it("uses null payload when none provided", async () => {
    const repo = createMockRepo();

    await enqueueSyncRetry(repo, {
      userId: "user-1",
      action: "detach_hub",
      error: "Network error",
    });

    const insertCall = (repo.insert as ReturnType<typeof vi.fn>).mock.calls[0][0];
    expect(insertCall.payload).toBeNull();
  });
});

describe("processSyncQueue", () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });

  it("returns zero counts when no pending items", async () => {
    const repo = createMockRepo();
    const client = createMockClient();

    const result = await processSyncQueue(repo, client, ["hub-1"]);

    expect(result).toEqual({ processed: 0, succeeded: 0, failed: 0 });
  });

  it("processes create_member action and marks as completed on success", async () => {
    const queueItem: SyncQueueItem = {
      id: "q-1",
      userId: "user-1",
      action: "create_member",
      status: "pending",
      payload: { email: "user@example.com", firstName: "John" },
      attempts: 1,
      maxAttempts: 3,
      lastError: "Previous failure",
      lastAttemptAt: null,
      nextRetryAt: new Date("2026-01-01"),
      completedAt: null,
    };

    const repo = createMockRepo({
      findPendingItems: vi.fn().mockResolvedValue([queueItem]),
    });
    const client = createMockClient();

    const result = await processSyncQueue(repo, client, ["hub-1"]);

    expect(result).toEqual({ processed: 1, succeeded: 1, failed: 0 });

    // Should mark as processing first
    expect(repo.updateStatus).toHaveBeenCalledWith("q-1", expect.objectContaining({
      status: "processing",
      attempts: 2,
    }));

    // Should mark as completed
    expect(repo.updateStatus).toHaveBeenCalledWith("q-1", expect.objectContaining({
      status: "completed",
    }));
  });

  it("processes attach_hub action", async () => {
    const queueItem: SyncQueueItem = {
      id: "q-2",
      userId: "user-2",
      action: "attach_hub",
      status: "pending",
      payload: { memberId: "member-2" },
      attempts: 0,
      maxAttempts: 3,
      lastError: null,
      lastAttemptAt: null,
      nextRetryAt: new Date("2026-01-01"),
      completedAt: null,
    };

    const repo = createMockRepo({
      findPendingItems: vi.fn().mockResolvedValue([queueItem]),
    });
    const client = createMockClient();

    await processSyncQueue(repo, client, ["hub-1"]);

    expect(client.attachHub).toHaveBeenCalledWith("member-2", ["hub-1"]);
  });

  it("processes detach_hub action", async () => {
    const queueItem: SyncQueueItem = {
      id: "q-3",
      userId: "user-3",
      action: "detach_hub",
      status: "pending",
      payload: { memberId: "member-3" },
      attempts: 0,
      maxAttempts: 3,
      lastError: null,
      lastAttemptAt: null,
      nextRetryAt: new Date("2026-01-01"),
      completedAt: null,
    };

    const repo = createMockRepo({
      findPendingItems: vi.fn().mockResolvedValue([queueItem]),
    });
    const client = createMockClient();

    await processSyncQueue(repo, client, ["hub-1"]);

    expect(client.detachHub).toHaveBeenCalledWith("member-3", ["hub-1"]);
  });

  it("marks item as failed after max attempts", async () => {
    const queueItem: SyncQueueItem = {
      id: "q-4",
      userId: "user-4",
      action: "create_member",
      status: "pending",
      payload: { email: "user@example.com" },
      attempts: 2,
      maxAttempts: 3,
      lastError: "Previous error",
      lastAttemptAt: null,
      nextRetryAt: new Date("2026-01-01"),
      completedAt: null,
    };

    const repo = createMockRepo({
      findPendingItems: vi.fn().mockResolvedValue([queueItem]),
    });
    const client = createMockClient({
      createMember: vi.fn().mockResolvedValue({
        success: false,
        error: "Still failing",
        statusCode: 503,
      }),
    } as unknown as Partial<MembershipApiClient>);

    const result = await processSyncQueue(repo, client, ["hub-1"]);

    expect(result).toEqual({ processed: 1, succeeded: 0, failed: 1 });

    // Should mark as permanently failed
    expect(repo.updateStatus).toHaveBeenCalledWith("q-4", expect.objectContaining({
      status: "failed",
      lastError: expect.any(String),
      nextRetryAt: null,
    }));
  });

  it("sets item back to pending with next retry time when retries remain", async () => {
    const queueItem: SyncQueueItem = {
      id: "q-5",
      userId: "user-5",
      action: "detach_hub",
      status: "pending",
      payload: { memberId: "member-5" },
      attempts: 0,
      maxAttempts: 3,
      lastError: null,
      lastAttemptAt: null,
      nextRetryAt: new Date("2026-01-01"),
      completedAt: null,
    };

    const repo = createMockRepo({
      findPendingItems: vi.fn().mockResolvedValue([queueItem]),
    });
    const client = createMockClient({
      detachHub: vi.fn().mockResolvedValue({
        success: false,
        error: "Temporary failure",
        statusCode: 500,
      }),
    } as unknown as Partial<MembershipApiClient>);

    await processSyncQueue(repo, client, ["hub-1"]);

    // Should set back to pending with a nextRetryAt in the future
    const updateCalls = (repo.updateStatus as ReturnType<typeof vi.fn>).mock.calls;
    const failUpdate = updateCalls.find(
      (call: unknown[]) => (call[1] as { status: string }).status === "pending",
    );
    expect(failUpdate).toBeDefined();
    expect(failUpdate![1].nextRetryAt).toBeInstanceOf(Date);
    expect(failUpdate![1].lastError).toBe("Temporary failure");
  });

  it("processes multiple items in a single batch", async () => {
    const items: SyncQueueItem[] = [
      {
        id: "q-a",
        userId: "user-a",
        action: "create_member",
        status: "pending",
        payload: { email: "a@example.com" },
        attempts: 0,
        maxAttempts: 3,
        lastError: null,
        lastAttemptAt: null,
        nextRetryAt: new Date("2026-01-01"),
        completedAt: null,
      },
      {
        id: "q-b",
        userId: "user-b",
        action: "detach_hub",
        status: "failed",
        payload: { memberId: "member-b" },
        attempts: 1,
        maxAttempts: 3,
        lastError: "Previous error",
        lastAttemptAt: null,
        nextRetryAt: new Date("2026-01-01"),
        completedAt: null,
      },
    ];

    const repo = createMockRepo({
      findPendingItems: vi.fn().mockResolvedValue(items),
    });
    const client = createMockClient();

    const result = await processSyncQueue(repo, client, ["hub-1"]);

    expect(result.processed).toBe(2);
    expect(result.succeeded).toBe(2);
  });
});
