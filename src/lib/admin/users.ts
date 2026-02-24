import { eq, ilike, or, sql, desc, and, count } from "drizzle-orm";

import { db } from "@/db";
import { users, cohorts, invitationQueue } from "@/db/schema";

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  image: string | null;
  role: "user" | "admin";
  status: "invited" | "active" | "inactive";
  eatingPlan: string | null;
  cohortId: string | null;
  cohortName: string | null;
  enrolledAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ListUsersParams {
  search?: string;
  status?: "invited" | "active" | "inactive" | "all";
  cohortId?: string;
  page?: number;
  pageSize?: number;
}

export interface ListUsersResult {
  users: UserRow[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface UserRow {
  id: string;
  email: string;
  name: string;
  role: "user" | "admin";
  status: "invited" | "active" | "inactive";
  cohortId: string | null;
  cohortName: string | null;
  enrolledAt: Date | null;
  createdAt: Date;
}

export interface UpdateUserInput {
  userId: string;
  status?: "active" | "inactive";
  cohortId?: string | null;
}

export interface QueueInvitationInput {
  email: string;
  invitedBy: string;
  cohortId?: string;
}

/**
 * Lists users with search, filtering, and pagination.
 */
export async function listUsers(
  params: ListUsersParams = {},
): Promise<ListUsersResult> {
  const {
    search,
    status = "all",
    cohortId,
    page = 1,
    pageSize = 20,
  } = params;

  const conditions = [];

  if (status !== "all") {
    conditions.push(eq(users.status, status));
  }

  if (cohortId) {
    conditions.push(eq(users.cohortId, cohortId));
  }

  if (search) {
    const searchPattern = `%${search}%`;
    conditions.push(
      or(
        ilike(users.name, searchPattern),
        ilike(users.email, searchPattern),
      )!,
    );
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const [totalResult] = await db
    .select({ count: count() })
    .from(users)
    .where(whereClause);

  const total = totalResult?.count ?? 0;
  const offset = (page - 1) * pageSize;

  const rows = await db
    .select({
      id: users.id,
      email: users.email,
      name: users.name,
      role: users.role,
      status: users.status,
      cohortId: users.cohortId,
      cohortName: cohorts.name,
      enrolledAt: users.enrolledAt,
      createdAt: users.createdAt,
    })
    .from(users)
    .leftJoin(cohorts, eq(users.cohortId, cohorts.id))
    .where(whereClause)
    .orderBy(desc(users.createdAt))
    .limit(pageSize)
    .offset(offset);

  return {
    users: rows,
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
  };
}

/**
 * Updates a user's status or cohort assignment.
 * When deactivating, preserves all data but sets status to inactive.
 */
export async function updateUser(input: UpdateUserInput): Promise<UserRow> {
  const { userId, status, cohortId } = input;

  const existing = await db.query.users.findFirst({
    where: eq(users.id, userId),
  });

  if (!existing) {
    throw new Error("User not found");
  }

  const updateFields: Record<string, unknown> = {};

  if (status !== undefined) {
    updateFields.status = status;
    if (status === "active" && !existing.enrolledAt) {
      updateFields.enrolledAt = new Date();
    }
  }

  if (cohortId !== undefined) {
    updateFields.cohortId = cohortId;
  }

  if (Object.keys(updateFields).length === 0) {
    throw new Error("No fields to update");
  }

  const [updated] = await db
    .update(users)
    .set(updateFields)
    .where(eq(users.id, userId))
    .returning();

  const cohortRow = updated.cohortId
    ? await db.query.cohorts.findFirst({
        where: eq(cohorts.id, updated.cohortId),
        columns: { name: true },
      })
    : null;

  return {
    id: updated.id,
    email: updated.email,
    name: updated.name,
    role: updated.role,
    status: updated.status,
    cohortId: updated.cohortId,
    cohortName: cohortRow?.name ?? null,
    enrolledAt: updated.enrolledAt,
    createdAt: updated.createdAt,
  };
}

/**
 * Lists all active cohorts for assignment dropdowns.
 */
export async function listCohorts(): Promise<
  Array<{ id: string; name: string; startDate: string }>
> {
  return db.query.cohorts.findMany({
    where: eq(cohorts.isActive, true),
    columns: { id: true, name: true, startDate: true },
  });
}

/**
 * Validates a batch of emails. Returns valid and invalid entries.
 */
export function validateEmailBatch(
  emails: string[],
): { valid: string[]; invalid: Array<{ email: string; reason: string }> } {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const valid: string[] = [];
  const invalid: Array<{ email: string; reason: string }> = [];
  const seen = new Set<string>();

  for (const raw of emails) {
    const email = raw.trim().toLowerCase();

    if (!email) continue;

    if (!emailRegex.test(email)) {
      invalid.push({ email, reason: "Invalid email format" });
      continue;
    }

    if (seen.has(email)) {
      invalid.push({ email, reason: "Duplicate email in batch" });
      continue;
    }

    seen.add(email);
    valid.push(email);
  }

  return { valid, invalid };
}

/**
 * Queues an invitation for retry when email service is unavailable.
 */
export async function queueInvitation(
  input: QueueInvitationInput,
): Promise<typeof invitationQueue.$inferSelect> {
  const nextRetryAt = new Date(Date.now() + 60_000); // retry in 1 minute

  const [queued] = await db
    .insert(invitationQueue)
    .values({
      email: input.email.toLowerCase(),
      invitedBy: input.invitedBy,
      cohortId: input.cohortId ?? null,
      status: "pending",
      nextRetryAt,
    })
    .returning();

  return queued;
}

/**
 * Get a single user's profile by ID (admin view).
 * Returns full user info with cohort name.
 * Throws if user not found.
 */
export async function getUserProfile(userId: string): Promise<UserProfile> {
  const rows = await db
    .select({
      id: users.id,
      email: users.email,
      name: users.name,
      image: users.image,
      role: users.role,
      status: users.status,
      eatingPlan: users.eatingPlan,
      cohortId: users.cohortId,
      cohortName: cohorts.name,
      enrolledAt: users.enrolledAt,
      createdAt: users.createdAt,
      updatedAt: users.updatedAt,
    })
    .from(users)
    .leftJoin(cohorts, eq(users.cohortId, cohorts.id))
    .where(eq(users.id, userId))
    .limit(1);

  const user = rows[0];
  if (!user) {
    throw new Error("User not found");
  }

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    image: user.image,
    role: user.role,
    status: user.status,
    eatingPlan: user.eatingPlan,
    cohortId: user.cohortId,
    cohortName: user.cohortName ?? null,
    enrolledAt: user.enrolledAt?.toISOString() ?? null,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}

/**
 * Gets the count of users by status for summary display.
 */
export async function getUserStatusCounts(): Promise<
  Record<string, number>
> {
  const rows = await db
    .select({
      status: users.status,
      count: sql<number>`count(*)::int`,
    })
    .from(users)
    .groupBy(users.status);

  const counts: Record<string, number> = {
    total: 0,
    invited: 0,
    active: 0,
    inactive: 0,
  };

  for (const row of rows) {
    counts[row.status] = row.count;
    counts.total += row.count;
  }

  return counts;
}
