import { and, eq } from "drizzle-orm";

import { db } from "@/db";
import { aimStepCompletions } from "@/db/schema/aim-step-completion";
import type { AimScenario } from "@/lib/tracking/aim-detection";

import { getModificationSteps, getModificationStepById } from "./modification-steps";

export interface StepWithCompletion {
  id: string;
  scenario: AimScenario;
  order: number;
  title: string;
  description: string;
  tried: boolean;
  completedAt: string | null;
}

/**
 * Get modification steps for a scenario with the user's completion status.
 */
export async function getStepsWithCompletions(
  userId: string,
  scenario: AimScenario,
): Promise<StepWithCompletion[]> {
  const steps = getModificationSteps(scenario);

  if (steps.length === 0) return [];

  const stepIds = steps.map((s) => s.id);

  const completions = await db
    .select({
      stepId: aimStepCompletions.stepId,
      completedAt: aimStepCompletions.completedAt,
    })
    .from(aimStepCompletions)
    .where(
      and(
        eq(aimStepCompletions.userId, userId),
      ),
    );

  const completionMap = new Map(
    completions
      .filter((c) => stepIds.includes(c.stepId))
      .map((c) => [
        c.stepId,
        c.completedAt instanceof Date
          ? c.completedAt.toISOString()
          : String(c.completedAt),
      ]),
  );

  return steps.map((step) => ({
    ...step,
    tried: completionMap.has(step.id),
    completedAt: completionMap.get(step.id) ?? null,
  }));
}

/**
 * Mark a modification step as tried. Idempotent (upsert).
 * Returns true if newly marked, false if already marked.
 */
export async function markStepTried(
  userId: string,
  stepId: string,
): Promise<{ success: boolean; alreadyMarked: boolean }> {
  const step = getModificationStepById(stepId);
  if (!step) {
    throw new Error(`Unknown modification step: ${stepId}`);
  }

  const existing = await db
    .select({ id: aimStepCompletions.id })
    .from(aimStepCompletions)
    .where(
      and(
        eq(aimStepCompletions.userId, userId),
        eq(aimStepCompletions.stepId, stepId),
      ),
    )
    .limit(1);

  if (existing.length > 0) {
    return { success: true, alreadyMarked: true };
  }

  await db.insert(aimStepCompletions).values({
    userId,
    stepId,
  });

  return { success: true, alreadyMarked: false };
}

/**
 * Unmark a modification step (remove completion). Idempotent.
 * Returns true if it was removed, false if it wasn't marked.
 */
export async function unmarkStepTried(
  userId: string,
  stepId: string,
): Promise<{ success: boolean; wasMarked: boolean }> {
  const step = getModificationStepById(stepId);
  if (!step) {
    throw new Error(`Unknown modification step: ${stepId}`);
  }

  const deleted = await db
    .delete(aimStepCompletions)
    .where(
      and(
        eq(aimStepCompletions.userId, userId),
        eq(aimStepCompletions.stepId, stepId),
      ),
    )
    .returning({ id: aimStepCompletions.id });

  return { success: true, wasMarked: deleted.length > 0 };
}

/**
 * Get all completed step IDs for a user (across all scenarios).
 */
export async function getCompletedStepIds(userId: string): Promise<string[]> {
  const completions = await db
    .select({ stepId: aimStepCompletions.stepId })
    .from(aimStepCompletions)
    .where(eq(aimStepCompletions.userId, userId));

  return completions.map((c) => c.stepId);
}
