import { asc, count, eq } from "drizzle-orm";

import { db } from "@/db";
import { courseModules } from "@/db/schema/course-module";
import { moduleResources } from "@/db/schema/module-resource";
import { userModuleProgress } from "@/db/schema/user-module-progress";

export type AdminCourseModule = typeof courseModules.$inferSelect;
export type AdminModuleResource = typeof moduleResources.$inferSelect;

export interface CreateModuleInput {
  title: string;
  description?: string | null;
  phase: "prepare" | "reboot";
  unlockDayOffset: number;
  contentBody?: string | null;
  videoEmbedCode?: string | null;
  isPublished?: boolean;
}

export interface UpdateModuleInput {
  title?: string;
  description?: string | null;
  phase?: "prepare" | "reboot";
  unlockDayOffset?: number;
  contentBody?: string | null;
  videoEmbedCode?: string | null;
  isPublished?: boolean;
}

export interface ReorderItem {
  id: string;
  sortOrder: number;
}

/**
 * List all course modules for admin (including unpublished).
 * Ordered by phase then sortOrder.
 */
export async function listAdminModules(): Promise<AdminCourseModule[]> {
  return db
    .select()
    .from(courseModules)
    .orderBy(asc(courseModules.phase), asc(courseModules.sortOrder));
}

/**
 * Get a single module by ID for admin editing.
 * Includes resources.
 */
export async function getAdminModule(moduleId: string): Promise<{
  module: AdminCourseModule;
  resources: AdminModuleResource[];
} | null> {
  const [module] = await db
    .select()
    .from(courseModules)
    .where(eq(courseModules.id, moduleId))
    .limit(1);

  if (!module) return null;

  const resources = await db
    .select()
    .from(moduleResources)
    .where(eq(moduleResources.moduleId, moduleId))
    .orderBy(asc(moduleResources.sortOrder));

  return { module, resources };
}

/**
 * Create a new course module.
 * Auto-assigns sortOrder as max+1 within the phase.
 */
export async function createModule(
  input: CreateModuleInput,
): Promise<AdminCourseModule> {
  const existingInPhase = await db
    .select({ sortOrder: courseModules.sortOrder })
    .from(courseModules)
    .where(eq(courseModules.phase, input.phase))
    .orderBy(asc(courseModules.sortOrder));

  const nextSort =
    existingInPhase.length > 0
      ? (existingInPhase[existingInPhase.length - 1].sortOrder ?? 0) + 1
      : 0;

  const [module] = await db
    .insert(courseModules)
    .values({
      title: input.title,
      description: input.description ?? null,
      phase: input.phase,
      unlockDayOffset: input.unlockDayOffset,
      sortOrder: nextSort,
      contentBody: input.contentBody ?? null,
      videoEmbedCode: input.videoEmbedCode ?? null,
      isPublished: input.isPublished ?? false,
    })
    .returning();

  return module;
}

/**
 * Update an existing course module.
 */
export async function updateModule(
  moduleId: string,
  input: UpdateModuleInput,
): Promise<AdminCourseModule> {
  const existing = await db
    .select()
    .from(courseModules)
    .where(eq(courseModules.id, moduleId))
    .limit(1);

  if (existing.length === 0) {
    throw new Error("Module not found");
  }

  const updateFields: Record<string, unknown> = {};

  if (input.title !== undefined) updateFields.title = input.title;
  if (input.description !== undefined)
    updateFields.description = input.description;
  if (input.phase !== undefined) updateFields.phase = input.phase;
  if (input.unlockDayOffset !== undefined)
    updateFields.unlockDayOffset = input.unlockDayOffset;
  if (input.contentBody !== undefined)
    updateFields.contentBody = input.contentBody;
  if (input.videoEmbedCode !== undefined)
    updateFields.videoEmbedCode = input.videoEmbedCode;
  if (input.isPublished !== undefined)
    updateFields.isPublished = input.isPublished;

  if (Object.keys(updateFields).length === 0) {
    return existing[0];
  }

  const [updated] = await db
    .update(courseModules)
    .set(updateFields)
    .where(eq(courseModules.id, moduleId))
    .returning();

  return updated;
}

/**
 * Delete a course module.
 * Returns the count of user progress records that were cascade-deleted.
 */
export async function deleteModule(
  moduleId: string,
): Promise<{ deleted: AdminCourseModule; progressCount: number }> {
  const [existing] = await db
    .select()
    .from(courseModules)
    .where(eq(courseModules.id, moduleId))
    .limit(1);

  if (!existing) {
    throw new Error("Module not found");
  }

  // Count user progress records before cascade delete
  const [progressResult] = await db
    .select({ count: count() })
    .from(userModuleProgress)
    .where(eq(userModuleProgress.moduleId, moduleId));

  const progressCount = progressResult?.count ?? 0;

  // Delete module (resources and progress cascade)
  const [deleted] = await db
    .delete(courseModules)
    .where(eq(courseModules.id, moduleId))
    .returning();

  return { deleted, progressCount };
}

/**
 * Check how many users have progress on a module.
 * Used for the cascade confirmation dialog.
 */
export async function getModuleProgressCount(
  moduleId: string,
): Promise<number> {
  const [result] = await db
    .select({ count: count() })
    .from(userModuleProgress)
    .where(eq(userModuleProgress.moduleId, moduleId));

  return result?.count ?? 0;
}

/**
 * Reorder modules within a phase.
 * Accepts array of { id, sortOrder } to bulk-update.
 */
export async function reorderModules(
  items: ReorderItem[],
): Promise<void> {
  await db.transaction(async (tx) => {
    for (const item of items) {
      await tx
        .update(courseModules)
        .set({ sortOrder: item.sortOrder })
        .where(eq(courseModules.id, item.id));
    }
  });
}

/**
 * Toggle publish state for a module.
 */
export async function toggleModulePublish(
  moduleId: string,
): Promise<AdminCourseModule> {
  const [existing] = await db
    .select()
    .from(courseModules)
    .where(eq(courseModules.id, moduleId))
    .limit(1);

  if (!existing) {
    throw new Error("Module not found");
  }

  const [updated] = await db
    .update(courseModules)
    .set({ isPublished: !existing.isPublished })
    .where(eq(courseModules.id, moduleId))
    .returning();

  return updated;
}

/**
 * Delete a resource from a module.
 */
export async function deleteResource(
  resourceId: string,
): Promise<AdminModuleResource | null> {
  const [deleted] = await db
    .delete(moduleResources)
    .where(eq(moduleResources.id, resourceId))
    .returning();

  return deleted ?? null;
}
