import { and, count, desc, eq, sql, ilike } from "drizzle-orm";

import { db } from "@/db";
import { notifications } from "@/db/schema/notification";
import { users } from "@/db/schema/user";

/**
 * Alert subtypes derived from the notification title pattern.
 * Cron jobs create alerts with specific title prefixes:
 * - "Inactive user: ..." -> inactive
 * - "HEC decline: ..." -> hec_decline
 * - "Stuck scenario: ..." -> stuck_scenario
 */
export type AlertSubtype = "inactive" | "hec_decline" | "stuck_scenario" | "unknown";

export interface AdminAlert {
  id: string;
  userId: string;
  title: string;
  body: string;
  isRead: boolean;
  createdAt: Date;
  subtype: AlertSubtype;
  /** The affected user's ID (parsed from alert body or null) */
  affectedUserId: string | null;
  affectedUserName: string | null;
  affectedUserStatus: "invited" | "active" | "inactive" | null;
}

export interface ListAlertsParams {
  subtype?: AlertSubtype | "all";
  page?: number;
  pageSize?: number;
  includeRead?: boolean;
}

export interface ListAlertsResult {
  alerts: AdminAlert[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

/**
 * Derive alert subtype from notification title.
 */
export function getAlertSubtype(title: string): AlertSubtype {
  if (title.startsWith("Inactive user:")) return "inactive";
  if (title.startsWith("HEC decline:")) return "hec_decline";
  if (title.startsWith("Stuck scenario:")) return "stuck_scenario";
  return "unknown";
}

/**
 * Extract the affected user's name from the alert title.
 * e.g., "Inactive user: John Doe" -> "John Doe"
 */
function extractUserNameFromTitle(title: string): string | null {
  const match = title.match(/^(?:Inactive user|HEC decline|Stuck scenario):\s*(.+)$/);
  return match?.[1] ?? null;
}

/**
 * List admin alerts with filtering and pagination.
 * Alerts are notifications of type 'alert' directed to admin users.
 */
export async function listAdminAlerts(
  adminUserId: string,
  params: ListAlertsParams = {},
): Promise<ListAlertsResult> {
  const {
    subtype = "all",
    page = 1,
    pageSize = 20,
    includeRead = true,
  } = params;

  const conditions = [
    eq(notifications.userId, adminUserId),
    eq(notifications.type, "alert"),
  ];

  if (!includeRead) {
    conditions.push(eq(notifications.isRead, false));
  }

  // Filter by subtype using title prefix matching
  if (subtype !== "all") {
    const prefixMap: Record<Exclude<AlertSubtype, "unknown">, string> = {
      inactive: "Inactive user:%",
      hec_decline: "HEC decline:%",
      stuck_scenario: "Stuck scenario:%",
    };
    if (subtype !== "unknown" && prefixMap[subtype]) {
      conditions.push(ilike(notifications.title, prefixMap[subtype]));
    }
  }

  const whereClause = and(...conditions);

  const [totalResult] = await db
    .select({ count: count() })
    .from(notifications)
    .where(whereClause);

  const total = totalResult?.count ?? 0;
  const offset = (page - 1) * pageSize;

  const rows = await db
    .select()
    .from(notifications)
    .where(whereClause)
    .orderBy(desc(notifications.createdAt))
    .limit(pageSize)
    .offset(offset);

  // For each alert, try to look up the affected user
  const alertsWithUsers: AdminAlert[] = await Promise.all(
    rows.map(async (row) => {
      const subtypeValue = getAlertSubtype(row.title);
      const affectedName = extractUserNameFromTitle(row.title);

      let affectedUserId: string | null = null;
      let affectedUserName: string | null = affectedName;
      let affectedUserStatus: "invited" | "active" | "inactive" | null = null;

      if (affectedName) {
        const [affectedUser] = await db
          .select({
            id: users.id,
            name: users.name,
            status: users.status,
          })
          .from(users)
          .where(eq(users.name, affectedName))
          .limit(1);

        if (affectedUser) {
          affectedUserId = affectedUser.id;
          affectedUserName = affectedUser.name;
          affectedUserStatus = affectedUser.status;
        }
      }

      return {
        id: row.id,
        userId: row.userId,
        title: row.title,
        body: row.body,
        isRead: row.isRead,
        createdAt: row.createdAt,
        subtype: subtypeValue,
        affectedUserId,
        affectedUserName,
        affectedUserStatus,
      };
    }),
  );

  return {
    alerts: alertsWithUsers,
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
  };
}

/**
 * Get the count of unread/unacknowledged admin alerts.
 * Used for the alert badge in the admin nav.
 */
export async function getAdminAlertCount(adminUserId: string): Promise<number> {
  const [row] = await db
    .select({ count: count() })
    .from(notifications)
    .where(
      and(
        eq(notifications.userId, adminUserId),
        eq(notifications.type, "alert"),
        eq(notifications.isRead, false),
      ),
    );
  return row?.count ?? 0;
}

/**
 * Dismiss (acknowledge) an alert by marking it as read.
 * Returns true if the alert was found and updated.
 */
export async function dismissAlert(
  alertId: string,
  adminUserId: string,
): Promise<boolean> {
  const result = await db
    .update(notifications)
    .set({ isRead: true })
    .where(
      and(
        eq(notifications.id, alertId),
        eq(notifications.userId, adminUserId),
        eq(notifications.type, "alert"),
      ),
    )
    .returning({ id: notifications.id });
  return result.length > 0;
}

/**
 * Dismiss all unread alerts for an admin user.
 * Returns the count of alerts dismissed.
 */
export async function dismissAllAlerts(adminUserId: string): Promise<number> {
  const result = await db
    .update(notifications)
    .set({ isRead: true })
    .where(
      and(
        eq(notifications.userId, adminUserId),
        eq(notifications.type, "alert"),
        eq(notifications.isRead, false),
      ),
    )
    .returning({ id: notifications.id });
  return result.length;
}
