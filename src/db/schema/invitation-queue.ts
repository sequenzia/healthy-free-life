import {
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

export const inviteQueueStatusEnum = pgEnum("invite_queue_status", [
  "pending",
  "processing",
  "sent",
  "failed",
]);

export const invitationQueue = pgTable(
  "invitation_queue",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: varchar("email", { length: 255 }).notNull(),
    invitedBy: uuid("invited_by").notNull(),
    cohortId: uuid("cohort_id"),
    status: inviteQueueStatusEnum("status").notNull().default("pending"),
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
    index("idx_invite_queue_status").on(table.status),
    index("idx_invite_queue_email").on(table.email),
    index("idx_invite_queue_next_retry").on(table.nextRetryAt),
  ],
);

export type InvitationQueueInsert = typeof invitationQueue.$inferInsert;
export type InvitationQueueSelect = typeof invitationQueue.$inferSelect;
