import { eq } from "drizzle-orm";

import { db } from "@/db";
import { users } from "@/db/schema";

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000; // 15 minutes

export interface LockoutStatus {
  isLocked: boolean;
  remainingAttempts: number;
  lockedUntil: Date | null;
}

export async function checkAccountLockout(
  email: string,
): Promise<LockoutStatus> {
  const user = await db.query.users.findFirst({
    where: eq(users.email, email),
    columns: {
      failedLoginAttempts: true,
      lockedUntil: true,
    },
  });

  if (!user) {
    return { isLocked: false, remainingAttempts: MAX_FAILED_ATTEMPTS, lockedUntil: null };
  }

  if (user.lockedUntil && user.lockedUntil > new Date()) {
    return {
      isLocked: true,
      remainingAttempts: 0,
      lockedUntil: user.lockedUntil,
    };
  }

  // If lockout has expired, reset the counter
  if (user.lockedUntil && user.lockedUntil <= new Date()) {
    await db
      .update(users)
      .set({ failedLoginAttempts: 0, lockedUntil: null })
      .where(eq(users.email, email));
    return { isLocked: false, remainingAttempts: MAX_FAILED_ATTEMPTS, lockedUntil: null };
  }

  const remaining = MAX_FAILED_ATTEMPTS - user.failedLoginAttempts;
  return {
    isLocked: false,
    remainingAttempts: Math.max(0, remaining),
    lockedUntil: null,
  };
}

export async function recordFailedLogin(email: string): Promise<LockoutStatus> {
  const user = await db.query.users.findFirst({
    where: eq(users.email, email),
    columns: {
      failedLoginAttempts: true,
    },
  });

  if (!user) {
    return { isLocked: false, remainingAttempts: MAX_FAILED_ATTEMPTS, lockedUntil: null };
  }

  const newAttempts = user.failedLoginAttempts + 1;
  const shouldLock = newAttempts >= MAX_FAILED_ATTEMPTS;
  const lockedUntil = shouldLock
    ? new Date(Date.now() + LOCKOUT_DURATION_MS)
    : null;

  await db
    .update(users)
    .set({
      failedLoginAttempts: newAttempts,
      lockedUntil,
    })
    .where(eq(users.email, email));

  return {
    isLocked: shouldLock,
    remainingAttempts: shouldLock ? 0 : MAX_FAILED_ATTEMPTS - newAttempts,
    lockedUntil,
  };
}

export async function resetFailedLogins(email: string): Promise<void> {
  await db
    .update(users)
    .set({ failedLoginAttempts: 0, lockedUntil: null })
    .where(eq(users.email, email));
}
