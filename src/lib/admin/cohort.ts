import { and, eq, gte, sql, inArray, desc } from "drizzle-orm";

import { db } from "@/db";
import { cohorts, users, weeklyAssessments, mealEntries, notifications } from "@/db/schema";

export interface CohortOverview {
  cohort: {
    id: string;
    name: string;
    startDate: string;
  };
  totalUsers: number;
  activeThisWeek: number;
  averageHec: number;
  averageCompliance: number;
  scenarioDistribution: {
    scenario1: number;
    scenario2: number;
    scenario3: number;
    scenario4: number;
  };
  engagement: {
    percentTrackedThisWeek: number;
    usersTrackedThisWeek: number;
  };
  alerts: Array<{
    userId: string;
    userName: string;
    type: string;
    message: string;
    createdAt: Date;
  }>;
}

/**
 * Calculate the Monday (ISO week start) of the current week as YYYY-MM-DD.
 */
export function getCurrentWeekStart(now?: Date): string {
  const d = now ? new Date(now) : new Date();
  const day = d.getUTCDay();
  const diff = day === 0 ? 6 : day - 1;
  d.setUTCDate(d.getUTCDate() - diff);
  return d.toISOString().split("T")[0];
}

/**
 * Retrieve cohort-level analytics for the admin dashboard.
 *
 * Uses efficient SQL aggregation (GROUP BY, AVG, COUNT) to minimize queries.
 * Returns zeros for empty cohorts or when no data exists for the current week.
 */
export async function getCohortOverview(
  cohortId: string,
  now?: Date,
): Promise<CohortOverview> {
  // 1. Fetch cohort info
  const cohort = await db.query.cohorts.findFirst({
    where: eq(cohorts.id, cohortId),
    columns: { id: true, name: true, startDate: true },
  });

  if (!cohort) {
    throw new Error("Cohort not found");
  }

  // 2. Get all user IDs in this cohort
  const cohortUsers = await db
    .select({ id: users.id, name: users.name })
    .from(users)
    .where(eq(users.cohortId, cohortId));

  const totalUsers = cohortUsers.length;

  // Empty cohort shortcut
  if (totalUsers === 0) {
    return {
      cohort: { id: cohort.id, name: cohort.name, startDate: cohort.startDate },
      totalUsers: 0,
      activeThisWeek: 0,
      averageHec: 0,
      averageCompliance: 0,
      scenarioDistribution: {
        scenario1: 0,
        scenario2: 0,
        scenario3: 0,
        scenario4: 0,
      },
      engagement: {
        percentTrackedThisWeek: 0,
        usersTrackedThisWeek: 0,
      },
      alerts: [],
    };
  }

  const userIds = cohortUsers.map((u) => u.id);
  const userNameMap = new Map(cohortUsers.map((u) => [u.id, u.name]));
  const weekStart = getCurrentWeekStart(now);

  // 3. Active this week: users with weekly assessment OR meal entry this week
  const [assessmentUsersThisWeek, mealUsersThisWeek] = await Promise.all([
    db
      .select({ userId: weeklyAssessments.userId })
      .from(weeklyAssessments)
      .where(
        and(
          inArray(weeklyAssessments.userId, userIds),
          eq(weeklyAssessments.weekOf, weekStart),
        ),
      ),
    db
      .select({ userId: sql<string>`DISTINCT ${mealEntries.userId}` })
      .from(mealEntries)
      .where(
        and(
          inArray(mealEntries.userId, userIds),
          gte(mealEntries.date, weekStart),
        ),
      ),
  ]);

  const activeUserIds = new Set<string>();
  for (const row of assessmentUsersThisWeek) {
    activeUserIds.add(row.userId);
  }
  for (const row of mealUsersThisWeek) {
    activeUserIds.add(row.userId);
  }
  const activeThisWeek = activeUserIds.size;

  // 4. Average HEC this week (from weekly assessments that have totalHec)
  const [hecResult] = await db
    .select({
      avgHec: sql<number>`COALESCE(AVG(${weeklyAssessments.totalHec})::numeric(5,1), 0)`,
    })
    .from(weeklyAssessments)
    .where(
      and(
        inArray(weeklyAssessments.userId, userIds),
        eq(weeklyAssessments.weekOf, weekStart),
        sql`${weeklyAssessments.totalHec} IS NOT NULL`,
      ),
    );

  const averageHec = Number(hecResult?.avgHec ?? 0);

  // 5. Average compliance: percentage of compliant meals per user this week
  // Compliant = protein AND greens are true
  const [complianceResult] = await db
    .select({
      totalMeals: sql<number>`COALESCE(COUNT(*)::int, 0)`,
      compliantMeals: sql<number>`COALESCE(COUNT(*) FILTER (WHERE ${mealEntries.protein} = true AND ${mealEntries.greens} = true)::int, 0)`,
    })
    .from(mealEntries)
    .where(
      and(
        inArray(mealEntries.userId, userIds),
        gte(mealEntries.date, weekStart),
      ),
    );

  const totalMeals = complianceResult?.totalMeals ?? 0;
  const compliantMeals = complianceResult?.compliantMeals ?? 0;
  const averageCompliance = totalMeals > 0
    ? Math.round((compliantMeals / totalMeals) * 100) / 100
    : 0;

  // 6. Scenario distribution from the most recent assessment per user
  const scenarioRows = await db
    .select({
      scenario: weeklyAssessments.scenario,
      count: sql<number>`COUNT(*)::int`,
    })
    .from(weeklyAssessments)
    .where(
      and(
        inArray(weeklyAssessments.userId, userIds),
        sql`${weeklyAssessments.scenario} IS NOT NULL`,
        // Use subquery for latest assessment per user
        sql`(${weeklyAssessments.userId}, ${weeklyAssessments.weekOf}) IN (
          SELECT wa."user_id", MAX(wa."week_of")
          FROM "weekly_assessments" wa
          WHERE wa."user_id" = ANY(${sql`ARRAY[${sql.join(userIds.map((id) => sql`${id}::uuid`), sql`,`)}]`})
            AND wa."scenario" IS NOT NULL
          GROUP BY wa."user_id"
        )`,
      ),
    )
    .groupBy(weeklyAssessments.scenario);

  const scenarioDistribution = {
    scenario1: 0,
    scenario2: 0,
    scenario3: 0,
    scenario4: 0,
  };
  for (const row of scenarioRows) {
    if (row.scenario === 1) scenarioDistribution.scenario1 = row.count;
    else if (row.scenario === 2) scenarioDistribution.scenario2 = row.count;
    else if (row.scenario === 3) scenarioDistribution.scenario3 = row.count;
    else if (row.scenario === 4) scenarioDistribution.scenario4 = row.count;
  }

  // 7. Engagement: % of users who tracked this week
  const usersTrackedThisWeek = activeUserIds.size;
  const percentTrackedThisWeek = totalUsers > 0
    ? Math.round((usersTrackedThisWeek / totalUsers) * 100) / 100
    : 0;

  // 8. Alerts: recent alert notifications for cohort users
  const alertRows = await db
    .select({
      userId: notifications.userId,
      type: notifications.type,
      body: notifications.body,
      createdAt: notifications.createdAt,
    })
    .from(notifications)
    .where(
      and(
        inArray(notifications.userId, userIds),
        eq(notifications.type, "alert"),
        eq(notifications.isRead, false),
      ),
    )
    .orderBy(desc(notifications.createdAt))
    .limit(50);

  const alerts = alertRows.map((row) => ({
    userId: row.userId,
    userName: userNameMap.get(row.userId) ?? "Unknown",
    type: row.type,
    message: row.body,
    createdAt: row.createdAt,
  }));

  return {
    cohort: { id: cohort.id, name: cohort.name, startDate: cohort.startDate },
    totalUsers,
    activeThisWeek,
    averageHec,
    averageCompliance,
    scenarioDistribution,
    engagement: {
      percentTrackedThisWeek,
      usersTrackedThisWeek,
    },
    alerts,
  };
}
