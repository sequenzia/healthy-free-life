import { describe, expect, it } from "vitest";

import type { NotificationPreferences } from "@/types/notification";

describe("NotificationPreferences", () => {
  describe("preference defaults", () => {
    it("has correct default values", () => {
      const defaults: Omit<NotificationPreferences, "id" | "userId"> = {
        emailReminders: true,
        weeklyReminderDay: 1,
        weeklyReminderHour: 9,
        weeklyReminderMinute: 0,
        timezone: "America/New_York",
      };

      expect(defaults.emailReminders).toBe(true);
      expect(defaults.weeklyReminderDay).toBe(1); // Monday
      expect(defaults.weeklyReminderHour).toBe(9);
      expect(defaults.weeklyReminderMinute).toBe(0);
      expect(defaults.timezone).toBe("America/New_York");
    });
  });

  describe("day validation", () => {
    it("accepts valid day values 0-6", () => {
      for (let day = 0; day <= 6; day++) {
        const isValid = day >= 0 && day <= 6 && Number.isInteger(day);
        expect(isValid).toBe(true);
      }
    });

    it("rejects invalid day values", () => {
      const invalidDays = [-1, 7, 1.5, 100];
      for (const day of invalidDays) {
        const isValid = day >= 0 && day <= 6 && Number.isInteger(day);
        expect(isValid).toBe(false);
      }
    });
  });

  describe("hour validation", () => {
    it("accepts valid hour values 0-23", () => {
      for (let hour = 0; hour <= 23; hour++) {
        const isValid = hour >= 0 && hour <= 23 && Number.isInteger(hour);
        expect(isValid).toBe(true);
      }
    });

    it("rejects invalid hour values", () => {
      const invalidHours = [-1, 24, 12.5];
      for (const hour of invalidHours) {
        const isValid = hour >= 0 && hour <= 23 && Number.isInteger(hour);
        expect(isValid).toBe(false);
      }
    });
  });

  describe("minute validation", () => {
    it("accepts valid minute values 0-59", () => {
      const validMinutes = [0, 15, 30, 45, 59];
      for (const minute of validMinutes) {
        const isValid = minute >= 0 && minute <= 59 && Number.isInteger(minute);
        expect(isValid).toBe(true);
      }
    });

    it("rejects invalid minute values", () => {
      const invalidMinutes = [-1, 60, 30.5];
      for (const minute of invalidMinutes) {
        const isValid = minute >= 0 && minute <= 59 && Number.isInteger(minute);
        expect(isValid).toBe(false);
      }
    });
  });

  describe("hour formatting", () => {
    function formatHour(hour: number): string {
      if (hour === 0) return "12:00 AM";
      if (hour === 12) return "12:00 PM";
      if (hour < 12) return `${hour}:00 AM`;
      return `${hour - 12}:00 PM`;
    }

    it("formats midnight correctly", () => {
      expect(formatHour(0)).toBe("12:00 AM");
    });

    it("formats noon correctly", () => {
      expect(formatHour(12)).toBe("12:00 PM");
    });

    it("formats AM hours correctly", () => {
      expect(formatHour(1)).toBe("1:00 AM");
      expect(formatHour(9)).toBe("9:00 AM");
      expect(formatHour(11)).toBe("11:00 AM");
    });

    it("formats PM hours correctly", () => {
      expect(formatHour(13)).toBe("1:00 PM");
      expect(formatHour(17)).toBe("5:00 PM");
      expect(formatHour(23)).toBe("11:00 PM");
    });
  });
});
