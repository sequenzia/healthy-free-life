import { sql } from "drizzle-orm";
import {
  check,
  date,
  index,
  integer,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

import { users } from "./user";

export const weeklyAssessments = pgTable(
  "weekly_assessments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id),
    weekOf: date("week_of", { mode: "string" }).notNull(),
    hunger: integer("hunger"),
    energy: integer("energy"),
    cravings: integer("cravings"),
    totalHec: integer("total_hec").generatedAlwaysAs(
      () => sql`"hunger" + "energy" + "cravings"`,
    ),
    sleep: integer("sleep"),
    mood: integer("mood"),
    skin: integer("skin"),
    digestion: integer("digestion"),
    pain: integer("pain"),
    stressManagement: integer("stress_management"),
    totalVitality: integer("total_vitality").generatedAlwaysAs(
      () => sql`"sleep" + "mood" + "skin" + "digestion" + "pain" + "stress_management"`,
    ),
    scenario: integer("scenario"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    uniqueIndex("idx_assessment_user_week").on(table.userId, table.weekOf),
    index("idx_assessment_user").on(table.userId),
    check(
      "chk_hunger_range",
      sql`"hunger" IS NULL OR ("hunger" >= 1 AND "hunger" <= 10)`,
    ),
    check(
      "chk_energy_range",
      sql`"energy" IS NULL OR ("energy" >= 1 AND "energy" <= 10)`,
    ),
    check(
      "chk_cravings_range",
      sql`"cravings" IS NULL OR ("cravings" >= 1 AND "cravings" <= 10)`,
    ),
    check(
      "chk_sleep_range",
      sql`"sleep" IS NULL OR ("sleep" >= 1 AND "sleep" <= 10)`,
    ),
    check(
      "chk_mood_range",
      sql`"mood" IS NULL OR ("mood" >= 1 AND "mood" <= 10)`,
    ),
    check(
      "chk_skin_range",
      sql`"skin" IS NULL OR ("skin" >= 1 AND "skin" <= 10)`,
    ),
    check(
      "chk_digestion_range",
      sql`"digestion" IS NULL OR ("digestion" >= 1 AND "digestion" <= 10)`,
    ),
    check(
      "chk_pain_range",
      sql`"pain" IS NULL OR ("pain" >= 1 AND "pain" <= 10)`,
    ),
    check(
      "chk_stress_management_range",
      sql`"stress_management" IS NULL OR ("stress_management" >= 1 AND "stress_management" <= 10)`,
    ),
    check(
      "chk_scenario_range",
      sql`"scenario" IS NULL OR ("scenario" >= 1 AND "scenario" <= 4)`,
    ),
  ],
);
