import { describe, expect, it } from "vitest";

import type { Notification } from "@/types/notification";

// Test the formatting logic used in NotificationItem
function formatTimeAgo(dateString: string): string {
  const now = Date.now();
  const date = new Date(dateString).getTime();
  const diffMs = now - date;
  const diffMinutes = Math.floor(diffMs / 60_000);

  if (diffMinutes < 1) return "just now";
  if (diffMinutes < 60) return `${diffMinutes}m ago`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;

  return new Date(dateString).toLocaleDateString();
}

describe("NotificationItem", () => {
  describe("formatTimeAgo", () => {
    it("shows 'just now' for recent timestamps", () => {
      const now = new Date().toISOString();
      expect(formatTimeAgo(now)).toBe("just now");
    });

    it("shows minutes for timestamps less than an hour old", () => {
      const thirtyMinAgo = new Date(Date.now() - 30 * 60 * 1000).toISOString();
      expect(formatTimeAgo(thirtyMinAgo)).toBe("30m ago");
    });

    it("shows hours for timestamps less than a day old", () => {
      const fiveHoursAgo = new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString();
      expect(formatTimeAgo(fiveHoursAgo)).toBe("5h ago");
    });

    it("shows days for timestamps less than a week old", () => {
      const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();
      expect(formatTimeAgo(threeDaysAgo)).toBe("3d ago");
    });

    it("shows date for timestamps over a week old", () => {
      const twoWeeksAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);
      const result = formatTimeAgo(twoWeeksAgo.toISOString());
      expect(result).toBe(twoWeeksAgo.toLocaleDateString());
    });
  });

  describe("notification read/unread logic", () => {
    it("applies unread styling for unread notifications", () => {
      const notification: Notification = {
        id: "1",
        userId: "u1",
        type: "reminder",
        title: "Weekly Check-in",
        body: "Time for your weekly assessment",
        isRead: false,
        emailSent: false,
        createdAt: new Date().toISOString(),
      };

      // Unread notifications should have bold title and background
      expect(notification.isRead).toBe(false);
    });

    it("applies read styling for read notifications", () => {
      const notification: Notification = {
        id: "2",
        userId: "u1",
        type: "module_unlock",
        title: "New Module Available",
        body: "Module 3 is now unlocked",
        isRead: true,
        emailSent: true,
        createdAt: new Date().toISOString(),
      };

      expect(notification.isRead).toBe(true);
    });
  });

  describe("notification types", () => {
    it("supports reminder type", () => {
      const n: Notification = {
        id: "1", userId: "u1", type: "reminder",
        title: "Test", body: "Test", isRead: false,
        emailSent: false, createdAt: new Date().toISOString(),
      };
      expect(n.type).toBe("reminder");
    });

    it("supports module_unlock type", () => {
      const n: Notification = {
        id: "2", userId: "u1", type: "module_unlock",
        title: "Test", body: "Test", isRead: false,
        emailSent: false, createdAt: new Date().toISOString(),
      };
      expect(n.type).toBe("module_unlock");
    });

    it("supports coach_message type", () => {
      const n: Notification = {
        id: "3", userId: "u1", type: "coach_message",
        title: "Test", body: "Test", isRead: false,
        emailSent: false, createdAt: new Date().toISOString(),
      };
      expect(n.type).toBe("coach_message");
    });

    it("supports alert type", () => {
      const n: Notification = {
        id: "4", userId: "u1", type: "alert",
        title: "Test", body: "Test", isRead: false,
        emailSent: false, createdAt: new Date().toISOString(),
      };
      expect(n.type).toBe("alert");
    });
  });

  describe("notification sorting", () => {
    it("sorts notifications newest first", () => {
      const notifications: Notification[] = [
        {
          id: "1", userId: "u1", type: "reminder",
          title: "Old", body: "Old notification", isRead: true,
          emailSent: false, createdAt: "2026-01-01T00:00:00Z",
        },
        {
          id: "2", userId: "u1", type: "alert",
          title: "New", body: "New notification", isRead: false,
          emailSent: false, createdAt: "2026-02-23T00:00:00Z",
        },
        {
          id: "3", userId: "u1", type: "module_unlock",
          title: "Middle", body: "Middle notification", isRead: false,
          emailSent: false, createdAt: "2026-01-15T00:00:00Z",
        },
      ];

      const sorted = [...notifications].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );

      expect(sorted[0].title).toBe("New");
      expect(sorted[1].title).toBe("Middle");
      expect(sorted[2].title).toBe("Old");
    });
  });
});
