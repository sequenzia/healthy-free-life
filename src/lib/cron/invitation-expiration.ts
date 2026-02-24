import { and, eq, lt } from "drizzle-orm";

import { db } from "@/db";
import { invitations } from "@/db/schema/invitation";

export interface InvitationExpirationResult {
  expired: number;
  errors: number;
}

/**
 * Expire pending invitations that have passed their expiration date.
 *
 * Updates status from 'pending' to 'expired' for all invitations
 * where expiresAt < now.
 *
 * This is idempotent: already-expired invitations are not modified.
 */
export async function expireInvitations(
  now: Date = new Date(),
): Promise<InvitationExpirationResult> {
  try {
    const result = await db
      .update(invitations)
      .set({ status: "expired" })
      .where(
        and(
          eq(invitations.status, "pending"),
          lt(invitations.expiresAt, now),
        ),
      )
      .returning({ id: invitations.id });

    return { expired: result.length, errors: 0 };
  } catch (err) {
    console.error("[cron:invitation-expiration] Failed to expire invitations:", err);
    return { expired: 0, errors: 1 };
  }
}
