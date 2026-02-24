import { and, asc, eq, sql } from "drizzle-orm";

import { db } from "@/db";
import { courseModules } from "@/db/schema/course-module";
import { moduleResources } from "@/db/schema/module-resource";
import { userModuleProgress } from "@/db/schema/user-module-progress";
import { users } from "@/db/schema/user";

export type CourseModule = typeof courseModules.$inferSelect;
export type ModuleProgress = typeof userModuleProgress.$inferSelect;

export interface ModuleWithStatus {
  id: string;
  title: string;
  description: string | null;
  phase: "prepare" | "reboot";
  unlockDayOffset: number;
  sortOrder: number;
  isPublished: boolean;
  isUnlocked: boolean;
  unlockDate: string | null;
  hasVideo: boolean;
  viewedAt: string | null;
  completedAt: string | null;
}

export interface ModuleDetail {
  id: string;
  title: string;
  description: string | null;
  phase: "prepare" | "reboot";
  unlockDayOffset: number;
  sortOrder: number;
  contentBody: string | null;
  videoEmbedCode: string | null;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
  resources: {
    id: string;
    title: string;
    fileUrl: string;
    fileType: string;
    sortOrder: number;
  }[];
  viewedAt: string | null;
  completedAt: string | null;
}

export interface CourseProgress {
  totalModules: number;
  viewedModules: number;
  completedModules: number;
  completionPercentage: number;
}

/**
 * Check if a module is unlocked based on user enrollment date.
 * Module unlocks when (enrolledAt + unlockDayOffset) <= today.
 */
export function isModuleUnlocked(
  enrolledAt: Date | null,
  unlockDayOffset: number,
  now: Date = new Date(),
): boolean {
  if (!enrolledAt) return false;

  const unlockDate = new Date(enrolledAt);
  unlockDate.setDate(unlockDate.getDate() + unlockDayOffset);

  // Compare dates only (ignore time)
  const unlockDay = new Date(
    unlockDate.getFullYear(),
    unlockDate.getMonth(),
    unlockDate.getDate(),
  );
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  return unlockDay <= today;
}

/**
 * Compute the date a module unlocks for a given enrollment date.
 */
export function getUnlockDate(
  enrolledAt: Date | null,
  unlockDayOffset: number,
): Date | null {
  if (!enrolledAt) return null;
  const unlockDate = new Date(enrolledAt);
  unlockDate.setDate(unlockDate.getDate() + unlockDayOffset);
  return unlockDate;
}

/**
 * Get the user's enrollment date from the database.
 */
export async function getUserEnrolledAt(
  userId: string,
): Promise<Date | null> {
  const user = await db.query.users.findFirst({
    where: eq(users.id, userId),
    columns: { enrolledAt: true },
  });
  return user?.enrolledAt ?? null;
}

/**
 * List all published modules with unlock status for a user.
 * Grouped by phase, sorted by sortOrder.
 * Admin users see all modules (including unpublished).
 */
export async function listModulesWithStatus(
  userId: string,
  isAdmin: boolean = false,
): Promise<ModuleWithStatus[]> {
  const enrolledAt = await getUserEnrolledAt(userId);

  const conditions = isAdmin ? undefined : eq(courseModules.isPublished, true);

  const modules = await db
    .select()
    .from(courseModules)
    .where(conditions)
    .orderBy(asc(courseModules.phase), asc(courseModules.sortOrder));

  // Get user progress for all modules
  const progress = await db
    .select()
    .from(userModuleProgress)
    .where(eq(userModuleProgress.userId, userId));

  const progressMap = new Map(
    progress.map((p) => [p.moduleId, p]),
  );

  return modules.map((m) => {
    const p = progressMap.get(m.id);
    const unlocked = isModuleUnlocked(enrolledAt, m.unlockDayOffset);
    const unlockDate = getUnlockDate(enrolledAt, m.unlockDayOffset);

    return {
      id: m.id,
      title: m.title,
      description: m.description,
      phase: m.phase,
      unlockDayOffset: m.unlockDayOffset,
      sortOrder: m.sortOrder,
      isPublished: m.isPublished,
      isUnlocked: unlocked,
      unlockDate: unlockDate?.toISOString() ?? null,
      hasVideo: !!m.videoEmbedCode,
      viewedAt: p?.viewedAt?.toISOString() ?? null,
      completedAt: p?.completedAt?.toISOString() ?? null,
    };
  });
}

/**
 * Get a single module by ID.
 * Returns null if not found.
 */
export async function getModuleById(
  moduleId: string,
): Promise<CourseModule | null> {
  const [module] = await db
    .select()
    .from(courseModules)
    .where(eq(courseModules.id, moduleId))
    .limit(1);
  return module ?? null;
}

/**
 * Get full module detail including resources and progress.
 */
export async function getModuleDetail(
  moduleId: string,
  userId: string,
): Promise<ModuleDetail | null> {
  const module = await getModuleById(moduleId);
  if (!module) return null;

  const [resources, progressRows] = await Promise.all([
    db
      .select()
      .from(moduleResources)
      .where(eq(moduleResources.moduleId, moduleId))
      .orderBy(asc(moduleResources.sortOrder)),
    db
      .select()
      .from(userModuleProgress)
      .where(
        and(
          eq(userModuleProgress.userId, userId),
          eq(userModuleProgress.moduleId, moduleId),
        ),
      )
      .limit(1),
  ]);

  const progress = progressRows[0] ?? null;

  return {
    id: module.id,
    title: module.title,
    description: module.description,
    phase: module.phase,
    unlockDayOffset: module.unlockDayOffset,
    sortOrder: module.sortOrder,
    contentBody: module.contentBody,
    videoEmbedCode: module.videoEmbedCode,
    isPublished: module.isPublished,
    createdAt: module.createdAt.toISOString(),
    updatedAt: module.updatedAt.toISOString(),
    resources: resources.map((r) => ({
      id: r.id,
      title: r.title,
      fileUrl: r.fileUrl,
      fileType: r.fileType,
      sortOrder: r.sortOrder,
    })),
    viewedAt: progress?.viewedAt?.toISOString() ?? null,
    completedAt: progress?.completedAt?.toISOString() ?? null,
  };
}

/**
 * Record that a user has viewed a module.
 * Sets viewed_at if not already set (first view).
 * Uses upsert to handle concurrent requests.
 */
export async function recordModuleView(
  userId: string,
  moduleId: string,
): Promise<void> {
  await db
    .insert(userModuleProgress)
    .values({
      userId,
      moduleId,
      viewedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: [userModuleProgress.userId, userModuleProgress.moduleId],
      set: {
        viewedAt: sql`COALESCE(${userModuleProgress.viewedAt}, EXCLUDED.viewed_at)`,
      },
    });
}

/**
 * Mark a module as completed by a user.
 * Sets completed_at. Also sets viewed_at if not already set.
 */
export async function markModuleComplete(
  userId: string,
  moduleId: string,
): Promise<void> {
  const now = new Date();
  await db
    .insert(userModuleProgress)
    .values({
      userId,
      moduleId,
      viewedAt: now,
      completedAt: now,
    })
    .onConflictDoUpdate({
      target: [userModuleProgress.userId, userModuleProgress.moduleId],
      set: {
        viewedAt: sql`COALESCE(${userModuleProgress.viewedAt}, EXCLUDED.viewed_at)`,
        completedAt: sql`EXCLUDED.completed_at`,
      },
    });
}

/**
 * Get overall course progress for a user.
 * Only counts published, unlocked modules.
 */
export async function getCourseProgress(
  userId: string,
): Promise<CourseProgress> {
  const enrolledAt = await getUserEnrolledAt(userId);

  // Get all published modules
  const modules = await db
    .select({
      id: courseModules.id,
      unlockDayOffset: courseModules.unlockDayOffset,
    })
    .from(courseModules)
    .where(eq(courseModules.isPublished, true));

  // Filter to unlocked modules only
  const unlockedModuleIds = modules
    .filter((m) => isModuleUnlocked(enrolledAt, m.unlockDayOffset))
    .map((m) => m.id);

  if (unlockedModuleIds.length === 0) {
    return {
      totalModules: 0,
      viewedModules: 0,
      completedModules: 0,
      completionPercentage: 0,
    };
  }

  // Get progress for unlocked modules
  const progress = await db
    .select()
    .from(userModuleProgress)
    .where(eq(userModuleProgress.userId, userId));

  const progressMap = new Map(
    progress.map((p) => [p.moduleId, p]),
  );

  let viewedCount = 0;
  let completedCount = 0;

  for (const moduleId of unlockedModuleIds) {
    const p = progressMap.get(moduleId);
    if (p?.viewedAt) viewedCount++;
    if (p?.completedAt) completedCount++;
  }

  const totalModules = unlockedModuleIds.length;
  const completionPercentage =
    totalModules > 0 ? Math.round((completedCount / totalModules) * 100) : 0;

  return {
    totalModules,
    viewedModules: viewedCount,
    completedModules: completedCount,
    completionPercentage,
  };
}
