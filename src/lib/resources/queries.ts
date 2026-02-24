import { asc, eq } from "drizzle-orm";

import { db } from "@/db";
import { moduleResources } from "@/db/schema/module-resource";

export type ModuleResource = typeof moduleResources.$inferSelect;
export type NewModuleResource = typeof moduleResources.$inferInsert;

/**
 * Create a new module resource record.
 */
export async function createModuleResource(
  data: Omit<NewModuleResource, "id" | "createdAt">,
): Promise<ModuleResource> {
  const [resource] = await db
    .insert(moduleResources)
    .values(data)
    .returning();
  return resource;
}

/**
 * Get all resources for a given module, ordered by sortOrder.
 */
export async function getModuleResources(
  moduleId: string,
): Promise<ModuleResource[]> {
  return db
    .select()
    .from(moduleResources)
    .where(eq(moduleResources.moduleId, moduleId))
    .orderBy(asc(moduleResources.sortOrder));
}

/**
 * Get a single resource by ID.
 */
export async function getResourceById(
  resourceId: string,
): Promise<ModuleResource | null> {
  const [resource] = await db
    .select()
    .from(moduleResources)
    .where(eq(moduleResources.id, resourceId))
    .limit(1);
  return resource ?? null;
}

/**
 * Delete a module resource record by ID.
 * Returns the deleted resource, or null if not found.
 */
export async function deleteModuleResource(
  resourceId: string,
): Promise<ModuleResource | null> {
  const [deleted] = await db
    .delete(moduleResources)
    .where(eq(moduleResources.id, resourceId))
    .returning();
  return deleted ?? null;
}

/**
 * Get the next sort order value for a module's resources.
 */
export async function getNextSortOrder(moduleId: string): Promise<number> {
  const resources = await db
    .select({ sortOrder: moduleResources.sortOrder })
    .from(moduleResources)
    .where(eq(moduleResources.moduleId, moduleId))
    .orderBy(asc(moduleResources.sortOrder));

  if (resources.length === 0) return 0;
  return (resources[resources.length - 1].sortOrder ?? 0) + 1;
}
