import { eq } from "drizzle-orm";

import { db } from "@/db";
import { users, invitations } from "@/db/schema";

export interface SignInValidationResult {
  allowed: boolean;
  reason?: string;
  userId?: string;
}

/**
 * Validates whether an email is allowed to sign in.
 * The user must either exist in the users table (active/invited)
 * or have a pending/accepted invitation.
 */
export async function validateSignIn(
  email: string,
): Promise<SignInValidationResult> {
  // Check if user exists and is active or invited
  const existingUser = await db.query.users.findFirst({
    where: eq(users.email, email),
    columns: {
      id: true,
      status: true,
    },
  });

  if (existingUser) {
    if (existingUser.status === "inactive") {
      return {
        allowed: false,
        reason: "This account has been deactivated. Please contact your coach.",
      };
    }
    return { allowed: true, userId: existingUser.id };
  }

  // Check if there's a valid invitation for this email
  const invitation = await db.query.invitations.findFirst({
    where: eq(invitations.email, email),
    columns: {
      id: true,
      status: true,
      expiresAt: true,
    },
    orderBy: (invitations, { desc }) => [desc(invitations.createdAt)],
  });

  if (!invitation) {
    return {
      allowed: false,
      reason: "This email is not associated with an invitation",
    };
  }

  if (invitation.status === "expired" || invitation.expiresAt < new Date()) {
    return {
      allowed: false,
      reason: "This invitation has expired. Please contact your coach.",
    };
  }

  if (invitation.status === "pending" || invitation.status === "accepted") {
    return { allowed: true };
  }

  return {
    allowed: false,
    reason: "This email is not associated with an invitation",
  };
}

/**
 * Validates that a Google OAuth sign-in email matches a registered or invited account.
 */
export async function validateGoogleSignIn(
  email: string,
): Promise<SignInValidationResult> {
  return validateSignIn(email);
}
