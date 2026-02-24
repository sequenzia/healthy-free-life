import { and, asc, eq } from "drizzle-orm";

import { db } from "@/db";
import { courseModules } from "@/db/schema/course-module";
import { notifications } from "@/db/schema/notification";
import { users } from "@/db/schema/user";
import { isModuleUnlocked } from "@/lib/course/queries";

export interface ModuleUnlockNotificationResult {
  sent: number;
  skipped: number;
  errors: number;
}

/**
 * Check for newly unlocked course modules and notify users.
 *
 * For each active user with an enrollment date, checks all published modules.
 * If a module is unlocked today (based on enrolledAt + unlockDayOffset) and the
 * user hasn't already received a notification for it, creates a module_unlock notification.
 *
 * Idempotent: checks for existing module_unlock notifications before creating new ones.
 */
export async function sendModuleUnlockNotifications(
  now: Date = new Date(),
): Promise<ModuleUnlockNotificationResult> {
  let sent = 0;
  let skipped = 0;
  let errors = 0;

  // Get active users with enrollment dates
  const activeUsers = await db
    .select({
      id: users.id,
      name: users.name,
      enrolledAt: users.enrolledAt,
    })
    .from(users)
    .where(eq(users.status, "active"));

  const enrolledUsers = activeUsers.filter((u) => u.enrolledAt !== null);

  if (enrolledUsers.length === 0) {
    return { sent: 0, skipped: 0, errors: 0 };
  }

  // Get all published modules
  const modules = await db
    .select({
      id: courseModules.id,
      title: courseModules.title,
      unlockDayOffset: courseModules.unlockDayOffset,
    })
    .from(courseModules)
    .where(eq(courseModules.isPublished, true))
    .orderBy(asc(courseModules.sortOrder));

  if (modules.length === 0) {
    return { sent: 0, skipped: enrolledUsers.length, errors: 0 };
  }

  for (const user of enrolledUsers) {
    for (const courseModule of modules) {
      try {
        // Check if module unlocks today
        const unlocked = isModuleUnlocked(user.enrolledAt, courseModule.unlockDayOffset, now);
        if (!unlocked) continue;

        // Check if unlocked yesterday (if so, it's not newly unlocked)
        const yesterday = new Date(now);
        yesterday.setUTCDate(yesterday.getUTCDate() - 1);
        const wasUnlockedYesterday = isModuleUnlocked(
          user.enrolledAt,
          courseModule.unlockDayOffset,
          yesterday,
        );
        if (wasUnlockedYesterday) continue;

        // Check if notification already exists for this module (idempotent)
        const notifTitle = `New module unlocked: ${courseModule.title}`;
        const [existing] = await db
          .select({ id: notifications.id })
          .from(notifications)
          .where(
            and(
              eq(notifications.userId, user.id),
              eq(notifications.type, "module_unlock"),
              eq(notifications.title, notifTitle),
            ),
          )
          .limit(1);

        if (existing) {
          skipped++;
          continue;
        }

        await db.insert(notifications).values({
          userId: user.id,
          type: "module_unlock",
          title: notifTitle,
          body: `A new course module "${courseModule.title}" is now available. Dive in and continue your progress!`,
        });
        sent++;
      } catch (err) {
        console.error(
          `[cron:module-unlock] Failed to notify user ${user.id} for module ${courseModule.id}:`,
          err,
        );
        errors++;
      }
    }
  }

  return { sent, skipped, errors };
}
