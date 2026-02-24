/**
 * Route classification for authentication and authorization.
 *
 * Public routes are accessible without authentication.
 * Admin routes require the "admin" role.
 * All other routes are protected and require authentication.
 */

/** Routes that do not require authentication */
export const PUBLIC_ROUTES: string[] = [
  "/auth/sign-in",
  "/auth/error",
  "/auth/verify-request",
  "/auth/register",
];

/** Route prefixes that do not require authentication */
export const PUBLIC_PREFIXES: string[] = [
  "/api/auth/", // Auth.js API routes (sign-in, callback, etc.)
  "/api/invitations/", // Invitation validation (pre-registration)
  "/api/cron/", // Vercel Cron jobs (authenticated via CRON_SECRET header)
];

/** Route prefixes that require admin role */
export const ADMIN_PREFIXES: string[] = [
  "/admin",
];

/** API route prefix */
export const API_PREFIX = "/api/";

/**
 * Check if a pathname matches a public route (no auth required).
 */
export function isPublicRoute(pathname: string): boolean {
  if (PUBLIC_ROUTES.includes(pathname)) {
    return true;
  }

  return PUBLIC_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

/**
 * Check if a pathname matches an admin-only route.
 */
export function isAdminRoute(pathname: string): boolean {
  return ADMIN_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

/**
 * Check if a pathname is an API route.
 */
export function isApiRoute(pathname: string): boolean {
  return pathname.startsWith(API_PREFIX);
}

/**
 * Build the sign-in URL with an optional return URL parameter.
 */
export function buildSignInUrl(returnUrl?: string): string {
  const signInPath = "/auth/sign-in";
  if (!returnUrl || returnUrl === "/" || returnUrl === signInPath) {
    return signInPath;
  }
  return `${signInPath}?callbackUrl=${encodeURIComponent(returnUrl)}`;
}
