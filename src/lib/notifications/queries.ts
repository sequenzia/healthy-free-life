import { and, count, desc, eq, sql } from "drizzle-orm";

import { db } from "@/db";
import { notifications } from "@/db/schema/notification";
import { notificationPreferences } from "@/db/schema/notification-preferences";

const DEFAULT_PAGE_SIZE = 20;

export async function getNotifications(
  userId: string,
  options: { limit?: number; offset?: number } = {},
): Promise<{
  notifications: (typeof notifications.$inferSelect)[];
  total: number;
  unreadCount: number;
  hasMore: boolean;
}> {
  const limit = options.limit ?? DEFAULT_PAGE_SIZE;
  const offset = options.offset ?? 0;

  const [items, [totalRow], [unreadRow]] = await Promise.all([
    db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, userId))
      .orderBy(desc(notifications.createdAt))
      .limit(limit)
      .offset(offset),
    db
      .select({ count: count() })
      .from(notifications)
      .where(eq(notifications.userId, userId)),
    db
      .select({ count: count() })
      .from(notifications)
      .where(
        and(
          eq(notifications.userId, userId),
          eq(notifications.isRead, false),
        ),
      ),
  ]);

  const total = totalRow?.count ?? 0;
  const unreadCount = unreadRow?.count ?? 0;

  return {
    notifications: items,
    total,
    unreadCount,
    hasMore: offset + limit < total,
  };
}

export async function getUnreadCount(userId: string): Promise<number> {
  const [row] = await db
    .select({ count: count() })
    .from(notifications)
    .where(
      and(
        eq(notifications.userId, userId),
        eq(notifications.isRead, false),
      ),
    );
  return row?.count ?? 0;
}

export async function markNotificationAsRead(
  notificationId: string,
  userId: string,
): Promise<boolean> {
  const result = await db
    .update(notifications)
    .set({ isRead: true })
    .where(
      and(
        eq(notifications.id, notificationId),
        eq(notifications.userId, userId),
      ),
    )
    .returning({ id: notifications.id });
  return result.length > 0;
}

export async function markAllNotificationsAsRead(userId: string): Promise<number> {
  const result = await db
    .update(notifications)
    .set({ isRead: true })
    .where(
      and(
        eq(notifications.userId, userId),
        eq(notifications.isRead, false),
      ),
    )
    .returning({ id: notifications.id });
  return result.length;
}

export async function getNotificationPreferences(
  userId: string,
): Promise<typeof notificationPreferences.$inferSelect | null> {
  const result = await db
    .select()
    .from(notificationPreferences)
    .where(eq(notificationPreferences.userId, userId))
    .limit(1);
  return result[0] ?? null;
}

export async function upsertNotificationPreferences(
  userId: string,
  prefs: {
    emailReminders?: boolean;
    weeklyReminderDay?: number;
    weeklyReminderHour?: number;
    weeklyReminderMinute?: number;
    timezone?: string;
  },
): Promise<typeof notificationPreferences.$inferSelect> {
  const [result] = await db
    .insert(notificationPreferences)
    .values({
      userId,
      ...prefs,
    })
    .onConflictDoUpdate({
      target: notificationPreferences.userId,
      set: {
        ...prefs,
        updatedAt: sql`now()`,
      },
    })
    .returning();
  return result;
}
