import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

import { users } from "./user";

export const mealEntries = pgTable(
  "meal_entries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id),
    date: date("date", { mode: "string" }).notNull(),
    mealSlot: integer("meal_slot").notNull(),
    protein: boolean("protein").notNull().default(false),
    greens: boolean("greens").notNull().default(false),
    fats: boolean("fats").notNull().default(false),
    starch: boolean("starch").notNull().default(false),
    hecHunger: integer("hec_hunger"),
    hecEnergy: integer("hec_energy"),
    hecCravings: integer("hec_cravings"),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    uniqueIndex("idx_meal_user_date_slot").on(table.userId, table.date, table.mealSlot),
    index("idx_meal_user_date").on(table.userId, table.date),
    check(
      "chk_meal_slot_range",
      sql`"meal_slot" >= 1 AND "meal_slot" <= 5`,
    ),
    check(
      "chk_hec_hunger_range",
      sql`"hec_hunger" IS NULL OR ("hec_hunger" >= 1 AND "hec_hunger" <= 10)`,
    ),
    check(
      "chk_hec_energy_range",
      sql`"hec_energy" IS NULL OR ("hec_energy" >= 1 AND "hec_energy" <= 10)`,
    ),
    check(
      "chk_hec_cravings_range",
      sql`"hec_cravings" IS NULL OR ("hec_cravings" >= 1 AND "hec_cravings" <= 10)`,
    ),
  ],
);
