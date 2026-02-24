import { eq, desc } from "drizzle-orm";

import { db } from "@/db";
import { invitations, users } from "@/db/schema";
import { generateInvitationToken, calculateExpiryDate } from "./tokens";

export interface CreateInvitationInput {
  email: string;
  invitedBy: string;
  expiryDays?: number;
}

export interface InvitationValidationResult {
  valid: boolean;
  reason?: string;
  invitation?: {
    id: string;
    email: string;
    status: string;
    expiresAt: Date;
  };
}

export type ListInvitationsFilter = "all" | "pending" | "accepted" | "expired";

/**
 * Creates an invitation record and returns the token.
 * Does NOT send the email -- the caller is responsible for that.
 */
export async function createInvitation(
  input: CreateInvitationInput,
): Promise<{ token: string; invitation: typeof invitations.$inferSelect }> {
  const { email, invitedBy, expiryDays } = input;

  // Check if email is already registered
  const existingUser = await db.query.users.findFirst({
    where: eq(users.email, email.toLowerCase()),
    columns: { id: true },
  });

  if (existingUser) {
    throw new Error("This email is already registered");
  }

  // Check for existing pending invitation for this email
  const existingInvitation = await db.query.invitations.findFirst({
    where: eq(invitations.email, email.toLowerCase()),
    orderBy: [desc(invitations.createdAt)],
  });

  if (existingInvitation && existingInvitation.status === "pending" && existingInvitation.expiresAt > new Date()) {
    throw new Error("A pending invitation already exists for this email");
  }

  const token = generateInvitationToken();
  const expiresAt = calculateExpiryDate(expiryDays);

  const [invitation] = await db
    .insert(invitations)
    .values({
      email: email.toLowerCase(),
      token,
      invitedBy,
      status: "pending",
      expiresAt,
    })
    .returning();

  return { token, invitation };
}

/**
 * Validates an invitation token and returns its status.
 */
export async function validateInvitationToken(
  token: string,
): Promise<InvitationValidationResult> {
  const invitation = await db.query.invitations.findFirst({
    where: eq(invitations.token, token),
  });

  if (!invitation) {
    return {
      valid: false,
      reason: "This invitation is invalid. Please contact your coach.",
    };
  }

  if (invitation.status === "accepted") {
    return {
      valid: false,
      reason: "This invitation has already been used.",
      invitation: {
        id: invitation.id,
        email: invitation.email,
        status: invitation.status,
        expiresAt: invitation.expiresAt,
      },
    };
  }

  if (invitation.status === "expired" || invitation.expiresAt < new Date()) {
    // Update the status to expired if it's past the expiry date but still says pending
    if (invitation.status === "pending") {
      await db
        .update(invitations)
        .set({ status: "expired" })
        .where(eq(invitations.id, invitation.id));
    }

    return {
      valid: false,
      reason: "This invitation has expired. Please contact your coach.",
      invitation: {
        id: invitation.id,
        email: invitation.email,
        status: "expired",
        expiresAt: invitation.expiresAt,
      },
    };
  }

  return {
    valid: true,
    invitation: {
      id: invitation.id,
      email: invitation.email,
      status: invitation.status,
      expiresAt: invitation.expiresAt,
    },
  };
}

/**
 * Retrieves an invitation by its token without validation logic.
 */
export async function getInvitationByToken(
  token: string,
): Promise<typeof invitations.$inferSelect | undefined> {
  return db.query.invitations.findFirst({
    where: eq(invitations.token, token),
  });
}

/**
 * Marks an invitation as accepted. Called after successful registration.
 */
export async function acceptInvitation(invitationId: string): Promise<void> {
  await db
    .update(invitations)
    .set({ status: "accepted" })
    .where(eq(invitations.id, invitationId));
}

/**
 * Lists invitations with optional status filter.
 */
export async function listInvitations(
  filter: ListInvitationsFilter = "all",
): Promise<(typeof invitations.$inferSelect)[]> {
  if (filter === "all") {
    return db.query.invitations.findMany({
      orderBy: [desc(invitations.createdAt)],
    });
  }

  return db.query.invitations.findMany({
    where: eq(invitations.status, filter),
    orderBy: [desc(invitations.createdAt)],
  });
}

/**
 * Retrieves an invitation by its ID.
 */
export async function getInvitationById(
  id: string,
): Promise<typeof invitations.$inferSelect | undefined> {
  return db.query.invitations.findFirst({
    where: eq(invitations.id, id),
  });
}

/**
 * Resends an expired invitation by generating a new token and extending the expiry.
 * Only expired invitations can be resent.
 */
export async function resendInvitation(
  invitationId: string,
  expiryDays?: number,
): Promise<{ token: string; invitation: typeof invitations.$inferSelect }> {
  const existing = await getInvitationById(invitationId);

  if (!existing) {
    throw new Error("Invitation not found");
  }

  // Auto-expire if past expiry date but still pending
  if (existing.status === "pending" && existing.expiresAt < new Date()) {
    await db
      .update(invitations)
      .set({ status: "expired" })
      .where(eq(invitations.id, invitationId));
    existing.status = "expired";
  }

  if (existing.status !== "expired") {
    throw new Error(
      `Cannot resend invitation with status "${existing.status}". Only expired invitations can be resent.`,
    );
  }

  const token = generateInvitationToken();
  const expiresAt = calculateExpiryDate(expiryDays);

  const [updated] = await db
    .update(invitations)
    .set({
      token,
      status: "pending",
      expiresAt,
    })
    .where(eq(invitations.id, invitationId))
    .returning();

  return { token, invitation: updated };
}
