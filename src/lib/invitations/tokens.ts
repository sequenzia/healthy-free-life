import { randomUUID } from "crypto";

export const DEFAULT_EXPIRY_DAYS = 7;

/**
 * Generates a unique invitation token using crypto.randomUUID().
 * Produces a 36-character UUID v4 string.
 */
export function generateInvitationToken(): string {
  return randomUUID();
}

/**
 * Calculates the expiry date from now, defaulting to 7 days.
 */
export function calculateExpiryDate(days: number = DEFAULT_EXPIRY_DAYS): Date {
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + days);
  return expiresAt;
}
