import {
  boolean,
  integer,
  pgTable,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

import { users } from "./user";

export const notificationPreferences = pgTable("notification_preferences", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .unique()
    .references(() => users.id),
  emailReminders: boolean("email_reminders").notNull().default(true),
  weeklyReminderDay: integer("weekly_reminder_day").notNull().default(1), // 0=Sun, 1=Mon, ..., 6=Sat
  weeklyReminderHour: integer("weekly_reminder_hour").notNull().default(9), // 0-23
  weeklyReminderMinute: integer("weekly_reminder_minute").notNull().default(0), // 0-59
  timezone: varchar("timezone", { length: 64 }).notNull().default("America/New_York"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});
