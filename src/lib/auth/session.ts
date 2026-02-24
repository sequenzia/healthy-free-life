import { auth } from "@/auth";

export type UserRole = "user" | "admin";

export interface AuthSession {
  user: {
    id: string;
    name: string;
    email: string;
    image?: string | null;
    role: UserRole;
    status: "invited" | "active" | "inactive";
  };
}

export class AuthenticationError extends Error {
  readonly statusCode = 401;
  constructor(message = "Authentication required") {
    super(message);
    this.name = "AuthenticationError";
  }
}

export class AuthorizationError extends Error {
  readonly statusCode = 403;
  constructor(message = "Insufficient permissions") {
    super(message);
    this.name = "AuthorizationError";
  }
}

/**
 * Get the current session, or null if not authenticated.
 * Use in server components and API routes where auth is optional.
 */
export async function getSession(): Promise<AuthSession | null> {
  const session = await auth();
  if (!session?.user?.id) {
    return null;
  }
  return session as AuthSession;
}

/**
 * Get the current session, or throw AuthenticationError.
 * Use in API routes and server components that require authentication.
 */
export async function requireAuth(): Promise<AuthSession> {
  const session = await getSession();
  if (!session) {
    throw new AuthenticationError();
  }
  return session;
}

/**
 * Get the current session with admin role, or throw AuthorizationError.
 * Use in API routes and server components that require admin access.
 */
export async function requireAdmin(): Promise<AuthSession> {
  const session = await requireAuth();
  if (session.user.role !== "admin") {
    throw new AuthorizationError();
  }
  return session;
}

/**
 * Build a JSON Response for auth errors in API routes.
 * Catches AuthenticationError (401) and AuthorizationError (403).
 */
export function handleAuthError(error: unknown): Response | null {
  if (error instanceof AuthenticationError) {
    return Response.json(
      { error: error.message },
      { status: error.statusCode },
    );
  }
  if (error instanceof AuthorizationError) {
    return Response.json(
      { error: error.message },
      { status: error.statusCode },
    );
  }
  return null;
}
