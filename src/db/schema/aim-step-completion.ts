import {
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

import { users } from "./user";

/**
 * Tracks which AIM modification steps a user has marked as "tried".
 * The stepId references the structured data in src/lib/aim/modification-steps.ts.
 * A row existing means the step has been tried; deleting the row un-marks it.
 */
export const aimStepCompletions = pgTable(
  "aim_step_completions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id),
    stepId: varchar("step_id", { length: 50 }).notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("idx_aim_step_user_step").on(table.userId, table.stepId),
  ],
);
