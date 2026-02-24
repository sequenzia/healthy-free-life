import {
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

import { users } from "./user";

export const syncActionEnum = pgEnum("sync_action", [
  "create_member",
  "attach_hub",
  "detach_hub",
]);

export const syncStatusEnum = pgEnum("sync_status", [
  "pending",
  "processing",
  "completed",
  "failed",
]);

export const membershipSyncQueue = pgTable(
  "membership_sync_queue",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id),
    action: syncActionEnum("action").notNull(),
    status: syncStatusEnum("sync_status").notNull().default("pending"),
    payload: jsonb("payload"),
    attempts: integer("attempts").notNull().default(0),
    maxAttempts: integer("max_attempts").notNull().default(3),
    lastError: text("last_error"),
    lastAttemptAt: timestamp("last_attempt_at", { withTimezone: true }),
    nextRetryAt: timestamp("next_retry_at", { withTimezone: true }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("idx_sync_queue_status").on(table.status),
    index("idx_sync_queue_user").on(table.userId),
    index("idx_sync_queue_next_retry").on(table.nextRetryAt),
  ],
);

export type MembershipSyncQueueInsert = typeof membershipSyncQueue.$inferInsert;
export type MembershipSyncQueueSelect = typeof membershipSyncQueue.$inferSelect;
