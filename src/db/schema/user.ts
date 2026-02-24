import {
  index,
  integer,
  pgEnum,
  pgTable,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

import { cohorts } from "./cohort";

export const userRoleEnum = pgEnum("user_role", ["user", "admin"]);
export const eatingPlanEnum = pgEnum("eating_plan", ["3_2_1", "4_2_2", "3_3"]);
export const userStatusEnum = pgEnum("user_status", ["invited", "active", "inactive"]);

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: varchar("email", { length: 255 }).notNull().unique(),
    name: varchar("name", { length: 255 }).notNull(),
    emailVerified: timestamp("email_verified", { mode: "date", withTimezone: true }),
    image: varchar("image", { length: 512 }),
    passwordHash: varchar("password_hash", { length: 255 }),
    role: userRoleEnum("role").notNull().default("user"),
    eatingPlan: eatingPlanEnum("eating_plan").default("3_2_1"),
    enrolledAt: timestamp("enrolled_at", { withTimezone: true }),
    status: userStatusEnum("status").notNull().default("invited"),
    cohortId: uuid("cohort_id").references(() => cohorts.id),
    failedLoginAttempts: integer("failed_login_attempts").notNull().default(0),
    lockedUntil: timestamp("locked_until", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("idx_user_email").on(table.email),
    index("idx_user_status").on(table.status),
    index("idx_user_cohort").on(table.cohortId),
  ],
);
