import { describe, expect, it } from "vitest";
import { getTableColumns } from "drizzle-orm";

import { notificationPreferences } from "../schema/notification-preferences";

describe("notificationPreferences schema", () => {
  it("has all required columns", () => {
    const columns = getTableColumns(notificationPreferences);
    const columnNames = Object.keys(columns);

    expect(columnNames).toContain("id");
    expect(columnNames).toContain("userId");
    expect(columnNames).toContain("emailReminders");
    expect(columnNames).toContain("weeklyReminderDay");
    expect(columnNames).toContain("weeklyReminderHour");
    expect(columnNames).toContain("weeklyReminderMinute");
    expect(columnNames).toContain("timezone");
    expect(columnNames).toContain("createdAt");
    expect(columnNames).toContain("updatedAt");
  });

  it("has correct column count", () => {
    const columns = getTableColumns(notificationPreferences);
    expect(Object.keys(columns)).toHaveLength(9);
  });

  it("has uuid primary key", () => {
    const columns = getTableColumns(notificationPreferences);
    expect(columns.id.dataType).toBe("string");
    expect(columns.id.primary).toBe(true);
  });

  it("has userId as non-null with unique constraint", () => {
    const columns = getTableColumns(notificationPreferences);
    expect(columns.userId.notNull).toBe(true);
    expect(columns.userId.isUnique).toBe(true);
  });

  it("has correct defaults for emailReminders", () => {
    const columns = getTableColumns(notificationPreferences);
    expect(columns.emailReminders.notNull).toBe(true);
    expect(columns.emailReminders.hasDefault).toBe(true);
  });

  it("has correct defaults for weeklyReminderDay", () => {
    const columns = getTableColumns(notificationPreferences);
    expect(columns.weeklyReminderDay.notNull).toBe(true);
    expect(columns.weeklyReminderDay.hasDefault).toBe(true);
  });

  it("has correct defaults for weeklyReminderHour", () => {
    const columns = getTableColumns(notificationPreferences);
    expect(columns.weeklyReminderHour.notNull).toBe(true);
    expect(columns.weeklyReminderHour.hasDefault).toBe(true);
  });

  it("has correct defaults for timezone", () => {
    const columns = getTableColumns(notificationPreferences);
    expect(columns.timezone.notNull).toBe(true);
    expect(columns.timezone.hasDefault).toBe(true);
  });

  it("has timestamps for createdAt and updatedAt", () => {
    const columns = getTableColumns(notificationPreferences);
    expect(columns.createdAt.notNull).toBe(true);
    expect(columns.createdAt.hasDefault).toBe(true);
    expect(columns.updatedAt.notNull).toBe(true);
    expect(columns.updatedAt.hasDefault).toBe(true);
  });
});
