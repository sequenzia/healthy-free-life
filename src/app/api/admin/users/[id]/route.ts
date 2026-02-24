import { NextRequest, NextResponse } from "next/server";

import { requireAdmin, handleAuthError } from "@/lib/auth";
import { getUserProfile } from "@/lib/admin";
import { getDashboardData } from "@/lib/tracking/dashboard";
import { getCourseProgress, listModulesWithStatus } from "@/lib/course";
import { db } from "@/db";
import { weeklyAssessments } from "@/db/schema/weekly-assessment";
import { bodyMeasurements } from "@/db/schema/body-measurement";
import { mealEntries } from "@/db/schema/meal-entry";
import { notifications } from "@/db/schema/notification";
import { eq, desc, sql } from "drizzle-orm";

interface TimelineEvent {
  type: "assessment" | "measurement" | "meal" | "notification";
  date: string;
  summary: string;
}

/**
 * GET /api/admin/users/:id
 * Returns complete user profile with dashboard data, course progress,
 * and tracking timeline for admin viewing.
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin();
  } catch (error) {
    const authResponse = handleAuthError(error);
    if (authResponse) return authResponse;
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }

  const { id } = await params;

  if (!id) {
    return NextResponse.json(
      { error: { code: "INVALID_INPUT", message: "User ID is required" } },
      { status: 400 },
    );
  }

  try {
    const [profile, dashboard, courseProgress, courseModules, timeline] =
      await Promise.all([
        getUserProfile(id),
        getDashboardData(id, 52),
        getCourseProgress(id),
        listModulesWithStatus(id, true),
        getTrackingTimeline(id),
      ]);

    return NextResponse.json({
      profile,
      dashboard,
      courseProgress,
      courseModules,
      timeline,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    if (message === "User not found") {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message } },
        { status: 404 },
      );
    }
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Server error" } },
      { status: 500 },
    );
  }
}

/**
 * Build a combined tracking timeline of recent user activities,
 * sorted by date descending. Limits to the most recent 50 events.
 */
async function getTrackingTimeline(userId: string): Promise<TimelineEvent[]> {
  const [assessments, measurements, meals, userNotifications] =
    await Promise.all([
      db
        .select({
          weekOf: weeklyAssessments.weekOf,
          totalHec: weeklyAssessments.totalHec,
          scenario: weeklyAssessments.scenario,
          createdAt: weeklyAssessments.createdAt,
        })
        .from(weeklyAssessments)
        .where(eq(weeklyAssessments.userId, userId))
        .orderBy(desc(weeklyAssessments.createdAt))
        .limit(20),

      db
        .select({
          weekOf: bodyMeasurements.weekOf,
          weight: bodyMeasurements.weight,
          createdAt: bodyMeasurements.createdAt,
        })
        .from(bodyMeasurements)
        .where(eq(bodyMeasurements.userId, userId))
        .orderBy(desc(bodyMeasurements.createdAt))
        .limit(20),

      db
        .select({
          date: mealEntries.date,
          mealCount: sql<number>`count(*)::int`,
          createdAt: sql<Date>`max(${mealEntries.createdAt})`,
        })
        .from(mealEntries)
        .where(eq(mealEntries.userId, userId))
        .groupBy(mealEntries.date)
        .orderBy(desc(mealEntries.date))
        .limit(20),

      db
        .select({
          title: notifications.title,
          type: notifications.type,
          createdAt: notifications.createdAt,
        })
        .from(notifications)
        .where(eq(notifications.userId, userId))
        .orderBy(desc(notifications.createdAt))
        .limit(10),
    ]);

  const events: TimelineEvent[] = [];

  for (const a of assessments) {
    const scenarioLabel = a.scenario ? ` - Scenario ${a.scenario}` : "";
    events.push({
      type: "assessment",
      date:
        a.createdAt instanceof Date
          ? a.createdAt.toISOString()
          : String(a.createdAt),
      summary: `Weekly assessment for ${a.weekOf}: HEC ${a.totalHec ?? "--"}${scenarioLabel}`,
    });
  }

  for (const m of measurements) {
    events.push({
      type: "measurement",
      date:
        m.createdAt instanceof Date
          ? m.createdAt.toISOString()
          : String(m.createdAt),
      summary: `Body measurement for ${m.weekOf}: Weight ${m.weight ?? "--"} lbs`,
    });
  }

  for (const meal of meals) {
    const createdAt = meal.createdAt;
    events.push({
      type: "meal",
      date:
        createdAt instanceof Date
          ? createdAt.toISOString()
          : String(createdAt),
      summary: `Logged ${meal.mealCount} meal${meal.mealCount !== 1 ? "s" : ""} on ${meal.date}`,
    });
  }

  for (const n of userNotifications) {
    events.push({
      type: "notification",
      date:
        n.createdAt instanceof Date
          ? n.createdAt.toISOString()
          : String(n.createdAt),
      summary: `${n.type}: ${n.title}`,
    });
  }

  // Sort by date descending and take the most recent 50
  events.sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
  );

  return events.slice(0, 50);
}

/**
 * POST /api/admin/users/:id
 * Admin actions on the user: send notification.
 * Body: { action: "send_notification", title: string, body: string }
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin();
  } catch (error) {
    const authResponse = handleAuthError(error);
    if (authResponse) return authResponse;
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }

  const { id } = await params;

  let body: {
    action: string;
    title?: string;
    body?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400 },
    );
  }

  if (body.action === "send_notification") {
    if (!body.title || !body.body) {
      return NextResponse.json(
        { error: "title and body are required for notifications" },
        { status: 400 },
      );
    }

    try {
      const [notification] = await db
        .insert(notifications)
        .values({
          userId: id,
          type: "coach_message",
          title: body.title,
          body: body.body,
        })
        .returning();

      return NextResponse.json({ notification }, { status: 201 });
    } catch {
      return NextResponse.json(
        { error: "Failed to send notification" },
        { status: 500 },
      );
    }
  }

  return NextResponse.json(
    { error: "Unknown action" },
    { status: 400 },
  );
}
