import { sql } from "drizzle-orm";
import {
  date,
  index,
  numeric,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

import { users } from "./user";

export const bodyMeasurements = pgTable(
  "body_measurements",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id),
    weekOf: date("week_of", { mode: "string" }).notNull(),
    weight: numeric("weight", { precision: 5, scale: 1 }),
    bust: numeric("bust", { precision: 5, scale: 1 }),
    waist: numeric("waist", { precision: 5, scale: 1 }),
    hips: numeric("hips", { precision: 5, scale: 1 }),
    chest: numeric("chest", { precision: 5, scale: 1 }),
    upperArmLeft: numeric("upper_arm_left", { precision: 5, scale: 1 }),
    upperArmRight: numeric("upper_arm_right", { precision: 5, scale: 1 }),
    thighLeft: numeric("thigh_left", { precision: 5, scale: 1 }),
    thighRight: numeric("thigh_right", { precision: 5, scale: 1 }),
    totalInches: numeric("total_inches", { precision: 6, scale: 1 }).generatedAlwaysAs(
      () =>
        sql`COALESCE("bust", 0) + COALESCE("waist", 0) + COALESCE("hips", 0) + COALESCE("chest", 0) + COALESCE("upper_arm_left", 0) + COALESCE("upper_arm_right", 0) + COALESCE("thigh_left", 0) + COALESCE("thigh_right", 0)`,
    ),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    uniqueIndex("idx_measurement_user_week").on(table.userId, table.weekOf),
    index("idx_measurement_user").on(table.userId),
  ],
);
