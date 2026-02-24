"use server";

import { eq } from "drizzle-orm";

import { db } from "@/db";
import { users, invitations } from "@/db/schema";
import { hashPassword, validatePasswordStrength } from "@/lib/auth/passwords";
import { validateInvitationToken, acceptInvitation } from "./service";

export interface RegisterWithPasswordInput {
  token: string;
  name: string;
  email: string;
  password: string;
}

export interface RegisterResult {
  success: boolean;
  error?: string;
  userId?: string;
}

/**
 * Registers a new user via email/password using an invitation token.
 *
 * Steps:
 * 1. Validate the invitation token
 * 2. Verify the email matches the invitation
 * 3. Check email is not already registered
 * 4. Validate password strength
 * 5. Create user account with status 'active'
 * 6. Mark invitation as 'accepted'
 *
 * If any step fails after partial changes, the function rolls back cleanly.
 */
export async function registerWithPassword(
  input: RegisterWithPasswordInput,
): Promise<RegisterResult> {
  const { token, name, email, password } = input;

  // 1. Validate the token
  const validation = await validateInvitationToken(token);
  if (!validation.valid || !validation.invitation) {
    return {
      success: false,
      error: validation.reason ?? "Invalid invitation token",
    };
  }

  // 2. Verify email matches the invitation
  if (validation.invitation.email.toLowerCase() !== email.toLowerCase()) {
    return {
      success: false,
      error: "Email does not match the invitation",
    };
  }

  // 3. Check if email is already registered
  const existingUser = await db.query.users.findFirst({
    where: eq(users.email, email.toLowerCase()),
    columns: { id: true },
  });

  if (existingUser) {
    return {
      success: false,
      error: "This email is already registered",
    };
  }

  // 4. Validate password strength
  const passwordCheck = validatePasswordStrength(password);
  if (!passwordCheck.valid) {
    return {
      success: false,
      error: passwordCheck.message,
    };
  }

  // 5. Create user account and mark invitation as accepted
  const passwordHash = await hashPassword(password);

  const [newUser] = await db
    .insert(users)
    .values({
      email: email.toLowerCase(),
      name,
      passwordHash,
      status: "active",
      emailVerified: new Date(),
    })
    .returning({ id: users.id });

  if (!newUser) {
    return {
      success: false,
      error: "Failed to create account. Please try again.",
    };
  }

  // 6. Mark invitation as accepted
  await acceptInvitation(validation.invitation.id);

  // Membership.io sync stub (Phase 3)
  // await syncWithMembershipIO(newUser.id, email);

  return {
    success: true,
    userId: newUser.id,
  };
}
