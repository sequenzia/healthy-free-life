import type { MembershipApiClient } from "./client";
import { calculateBackoffDelay } from "./client";
import { syncUserOnInvitation } from "./sync";

export type SyncAction = "create_member" | "attach_hub" | "detach_hub";
export type SyncQueueStatus = "pending" | "processing" | "completed" | "failed";

export interface SyncQueueItem {
  id: string;
  userId: string;
  action: SyncAction;
  status: SyncQueueStatus;
  payload: Record<string, unknown> | null;
  attempts: number;
  maxAttempts: number;
  lastError: string | null;
  lastAttemptAt: Date | null;
  nextRetryAt: Date | null;
  completedAt: Date | null;
}

export interface SyncQueueInsertParams {
  userId: string;
  action: SyncAction;
  payload?: Record<string, unknown>;
  error: string;
}

/**
 * Database operations interface for the sync queue.
 * Allows dependency injection for testing.
 */
export interface SyncQueueRepository {
  insert(item: {
    userId: string;
    action: SyncAction;
    status: SyncQueueStatus;
    payload: Record<string, unknown> | null;
    attempts: number;
    maxAttempts: number;
    lastError: string | null;
    lastAttemptAt: Date;
    nextRetryAt: Date;
  }): Promise<SyncQueueItem>;

  findPendingItems(now: Date, limit: number): Promise<SyncQueueItem[]>;

  updateStatus(
    id: string,
    update: Partial<Pick<SyncQueueItem, "status" | "lastAttemptAt" | "attempts" | "lastError" | "nextRetryAt" | "completedAt">>,
  ): Promise<void>;
}

/**
 * Enqueue a failed sync for later retry via cron job.
 */
export async function enqueueSyncRetry(
  repo: SyncQueueRepository,
  params: SyncQueueInsertParams,
): Promise<SyncQueueItem> {
  const nextRetryAt = new Date(Date.now() + calculateBackoffDelay(0));

  const result = await repo.insert({
    userId: params.userId,
    action: params.action,
    status: "pending",
    payload: params.payload ?? null,
    attempts: 1,
    maxAttempts: 3,
    lastError: params.error,
    lastAttemptAt: new Date(),
    nextRetryAt,
  });

  console.log(
    `[membership.io] Queued ${params.action} for user ${params.userId} (retry at ${nextRetryAt.toISOString()})`,
  );

  return result;
}

/**
 * Process pending items in the sync queue.
 * Called by a cron job to retry failed syncs.
 */
export async function processSyncQueue(
  repo: SyncQueueRepository,
  client: MembershipApiClient,
  hubIds: string[],
  limit: number = 10,
): Promise<{ processed: number; succeeded: number; failed: number }> {
  const now = new Date();
  const pendingItems = await repo.findPendingItems(now, limit);

  let succeeded = 0;
  let failed = 0;

  for (const item of pendingItems) {
    const newAttempts = item.attempts + 1;

    await repo.updateStatus(item.id, {
      status: "processing",
      lastAttemptAt: now,
      attempts: newAttempts,
    });

    const payload = item.payload ?? {};
    let result: { success: boolean; error?: string };

    switch (item.action) {
      case "create_member":
        result = await syncUserOnInvitation(
          client,
          payload.email as string,
          hubIds,
          payload.firstName as string | undefined,
          payload.lastName as string | undefined,
        );
        break;
      case "attach_hub":
        result = await client.attachHub(
          payload.memberId as string,
          hubIds,
        );
        break;
      case "detach_hub":
        result = await client.detachHub(
          payload.memberId as string,
          hubIds,
        );
        break;
      default:
        result = { success: false, error: `Unknown action: ${String(item.action)}` };
    }

    if (result.success) {
      await repo.updateStatus(item.id, {
        status: "completed",
        completedAt: new Date(),
      });
      succeeded++;
    } else {
      const isMaxAttempts = newAttempts >= item.maxAttempts;
      const nextRetryDelay = calculateBackoffDelay(newAttempts);

      await repo.updateStatus(item.id, {
        status: isMaxAttempts ? "failed" : "pending",
        lastError: result.error ?? "Unknown error",
        nextRetryAt: isMaxAttempts ? null : new Date(Date.now() + nextRetryDelay),
      });

      if (isMaxAttempts) {
        console.error(
          `[membership.io] Sync queue item ${item.id} failed after ${newAttempts} attempts: ${result.error}`,
        );
      }

      failed++;
    }
  }

  console.log(
    `[membership.io] Queue processed: ${pendingItems.length} items, ${succeeded} succeeded, ${failed} failed`,
  );

  return { processed: pendingItems.length, succeeded, failed };
}
