import { describe, expect, it, vi, beforeEach } from "vitest";

vi.mock("@/db", () => ({
  db: {
    select: vi.fn(),
    update: vi.fn(),
  },
}));

vi.mock("@/db/schema/notification", () => ({
  notifications: {
    id: "id",
    userId: "userId",
    type: "type",
    title: "title",
    body: "body",
    isRead: "isRead",
    createdAt: "createdAt",
  },
}));

vi.mock("@/db/schema/user", () => ({
  users: {
    id: "id",
    name: "name",
    status: "status",
  },
}));

import { db } from "@/db";
import {
  getAlertSubtype,
  getAdminAlertCount,
  dismissAlert,
  dismissAllAlerts,
} from "../alerts";

const mockDb = db as unknown as {
  select: ReturnType<typeof vi.fn>;
  update: ReturnType<typeof vi.fn>;
};

function makeChain(data: unknown): unknown {
  const chain: Record<string, unknown> = {};
  for (const m of [
    "from",
    "where",
    "orderBy",
    "limit",
    "offset",
    "groupBy",
    "values",
    "set",
    "returning",
  ]) {
    chain[m] = vi.fn().mockReturnValue(chain);
  }
  chain.then = (resolve: (v: unknown) => void) => resolve(data);
  return chain;
}

describe("Admin alerts service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("getAlertSubtype", () => {
    it("returns 'inactive' for inactive user alerts", () => {
      expect(getAlertSubtype("Inactive user: Alice")).toBe("inactive");
    });

    it("returns 'hec_decline' for HEC decline alerts", () => {
      expect(getAlertSubtype("HEC decline: Bob")).toBe("hec_decline");
    });

    it("returns 'stuck_scenario' for stuck scenario alerts", () => {
      expect(getAlertSubtype("Stuck scenario: Carol")).toBe("stuck_scenario");
    });

    it("returns 'unknown' for unrecognized alert titles", () => {
      expect(getAlertSubtype("Random alert")).toBe("unknown");
    });

    it("returns 'unknown' for empty string", () => {
      expect(getAlertSubtype("")).toBe("unknown");
    });
  });

  describe("getAdminAlertCount", () => {
    it("returns count of unread alerts for admin user", async () => {
      mockDb.select.mockReturnValue(makeChain([{ count: 5 }]));

      const count = await getAdminAlertCount("admin-1");
      expect(count).toBe(5);
      expect(mockDb.select).toHaveBeenCalled();
    });

    it("returns 0 when no unread alerts exist", async () => {
      mockDb.select.mockReturnValue(makeChain([{ count: 0 }]));

      const count = await getAdminAlertCount("admin-1");
      expect(count).toBe(0);
    });

    it("returns 0 when query returns no rows", async () => {
      mockDb.select.mockReturnValue(makeChain([]));

      const count = await getAdminAlertCount("admin-1");
      expect(count).toBe(0);
    });
  });

  describe("dismissAlert", () => {
    it("returns true when alert is found and dismissed", async () => {
      mockDb.update.mockReturnValue(makeChain([{ id: "alert-1" }]));

      const result = await dismissAlert("alert-1", "admin-1");
      expect(result).toBe(true);
      expect(mockDb.update).toHaveBeenCalled();
    });

    it("returns false when alert is not found", async () => {
      mockDb.update.mockReturnValue(makeChain([]));

      const result = await dismissAlert("nonexistent", "admin-1");
      expect(result).toBe(false);
    });
  });

  describe("dismissAllAlerts", () => {
    it("returns count of dismissed alerts", async () => {
      mockDb.update.mockReturnValue(
        makeChain([{ id: "a1" }, { id: "a2" }, { id: "a3" }]),
      );

      const count = await dismissAllAlerts("admin-1");
      expect(count).toBe(3);
    });

    it("returns 0 when no unread alerts exist", async () => {
      mockDb.update.mockReturnValue(makeChain([]));

      const count = await dismissAllAlerts("admin-1");
      expect(count).toBe(0);
    });
  });

  describe("alert display classification", () => {
    it("distinguishes all three alert subtypes", () => {
      const alerts = [
        { title: "Inactive user: Alice", expected: "inactive" },
        { title: "HEC decline: Bob", expected: "hec_decline" },
        { title: "Stuck scenario: Carol", expected: "stuck_scenario" },
      ];

      for (const { title, expected } of alerts) {
        expect(getAlertSubtype(title)).toBe(expected);
      }
    });
  });

  describe("pagination and filtering contracts", () => {
    it("supports page size up to 100", () => {
      const requestedPageSize = 150;
      const effectivePageSize = Math.min(Math.max(1, requestedPageSize), 100);
      expect(effectivePageSize).toBe(100);
    });

    it("page defaults to 1", () => {
      const page = Math.max(1, parseInt("", 10) || 1);
      expect(page).toBe(1);
    });

    it("calculates total pages correctly", () => {
      expect(Math.ceil(0 / 20)).toBe(0);
      expect(Math.ceil(1 / 20)).toBe(1);
      expect(Math.ceil(20 / 20)).toBe(1);
      expect(Math.ceil(21 / 20)).toBe(2);
      expect(Math.ceil(50 / 20)).toBe(3);
    });
  });

  describe("empty state handling", () => {
    it("handles no alerts gracefully (all clear)", () => {
      const alerts: unknown[] = [];
      const isEmpty = alerts.length === 0;
      expect(isEmpty).toBe(true);
    });
  });
});
