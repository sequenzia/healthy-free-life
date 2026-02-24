import { and, desc, eq, sql } from "drizzle-orm";

import { db } from "@/db";
import { notifications } from "@/db/schema/notification";
import { users } from "@/db/schema/user";
import { weeklyAssessments } from "@/db/schema/weekly-assessment";

export interface HecDeclineAlertResult {
  alerts: number;
  skipped: number;
  errors: number;
}

/** Minimum consecutive declining weeks to trigger alert. */
const DECLINE_THRESHOLD = 3;

/**
 * Detect users with 3+ consecutive weeks of declining HEC scores
 * and alert the coach.
 *
 * A "decline" means the HEC total for week N is lower than week N-1.
 * Null HEC values are skipped (incomplete assessments don't count).
 *
 * Skips:
 * - Inactive/invited users
 * - Users with fewer than 3 assessments with non-null HEC
 * - Users who already have a recent HEC decline alert (last 7 days, idempotent)
 */
export async function sendHecDeclineAlerts(
  now: Date = new Date(),
): Promise<HecDeclineAlertResult> {
  let alerts = 0;
  let skipped = 0;
  let errors = 0;

  const sevenDaysAgo = new Date(now);
  sevenDaysAgo.setUTCDate(sevenDaysAgo.getUTCDate() - 7);

  // Get active users
  const activeUsers = await db
    .select({ id: users.id, name: users.name, email: users.email })
    .from(users)
    .where(eq(users.status, "active"));

  if (activeUsers.length === 0) {
    return { alerts: 0, skipped: 0, errors: 0 };
  }

  // Get admin users (coaches)
  const adminUsers = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.role, "admin"));

  if (adminUsers.length === 0) {
    console.warn("[cron:hec-decline] No admin users found to receive alerts");
    return { alerts: 0, skipped: activeUsers.length, errors: 0 };
  }

  for (const user of activeUsers) {
    try {
      // Get recent assessments ordered most recent first
      const assessments = await db
        .select({
          weekOf: weeklyAssessments.weekOf,
          totalHec: weeklyAssessments.totalHec,
        })
        .from(weeklyAssessments)
        .where(eq(weeklyAssessments.userId, user.id))
        .orderBy(desc(weeklyAssessments.weekOf))
        .limit(20);

      // Filter to assessments with non-null HEC scores
      const withHec = assessments.filter((a) => a.totalHec !== null);

      if (withHec.length < DECLINE_THRESHOLD) {
        skipped++;
        continue;
      }

      // Count consecutive declines from the most recent assessment
      let consecutiveDeclines = 0;
      for (let i = 0; i < withHec.length - 1; i++) {
        if (withHec[i].totalHec! < withHec[i + 1].totalHec!) {
          consecutiveDeclines++;
        } else {
          break;
        }
      }

      if (consecutiveDeclines < DECLINE_THRESHOLD) {
        skipped++;
        continue;
      }

      // Check for existing alert in last 7 days (idempotent)
      const alertTitle = `HEC decline: ${user.name}`;
      const [existingAlert] = await db
        .select({ id: notifications.id })
        .from(notifications)
        .where(
          and(
            eq(notifications.type, "alert"),
            eq(notifications.title, alertTitle),
            sql`${notifications.createdAt} > ${sevenDaysAgo}`,
          ),
        )
        .limit(1);

      if (existingAlert) {
        skipped++;
        continue;
      }

      // Send alert to all admins
      const latestHec = withHec[0].totalHec;
      for (const admin of adminUsers) {
        await db.insert(notifications).values({
          userId: admin.id,
          type: "alert",
          title: alertTitle,
          body: `${user.name} (${user.email}) has ${consecutiveDeclines} consecutive weeks of declining HEC scores (current: ${latestHec}). Consider reviewing their program.`,
        });
      }
      alerts++;
    } catch (err) {
      console.error(
        `[cron:hec-decline] Failed to process user ${user.id}:`,
        err,
      );
      errors++;
    }
  }

  return { alerts, skipped, errors };
}
