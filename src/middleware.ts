import { NextResponse } from "next/server";
import NextAuth from "next-auth";
import { authConfig } from "@/auth.config";
import {
  isPublicRoute,
  isAdminRoute,
  isApiRoute,
  buildSignInUrl,
} from "@/lib/auth/routes";

/**
 * Auth.js v5 middleware with role-based route protection.
 *
 * Uses the edge-safe authConfig (no DB adapter, no heavy providers) so
 * the middleware bundle stays free of Node.js-only modules like postgres.
 *
 * - Public routes (sign-in, register, auth API): accessible without auth
 * - Admin routes (/admin/*): require authenticated user with "admin" role
 * - Protected routes: require any authenticated user
 * - API routes: return JSON 401/403 instead of redirects
 * - Session expiry: redirect to sign-in with return URL preserved
 */
const { auth } = NextAuth(authConfig);

export default auth((req) => {
  const { pathname } = req.nextUrl;

  // Allow public routes without auth
  if (isPublicRoute(pathname)) {
    return NextResponse.next();
  }

  const session = req.auth;
  const isAuthenticated = !!session?.user;
  const isApi = isApiRoute(pathname);

  // Unauthenticated users: redirect (pages) or 401 (API)
  if (!isAuthenticated) {
    if (isApi) {
      return Response.json(
        { error: "Authentication required" },
        { status: 401 },
      );
    }

    const signInUrl = buildSignInUrl(pathname);
    return NextResponse.redirect(new URL(signInUrl, req.url));
  }

  // Admin route check: 403 for non-admin users
  if (isAdminRoute(pathname)) {
    const userRole = session.user.role;
    if (userRole !== "admin") {
      if (isApi) {
        return Response.json(
          { error: "Insufficient permissions" },
          { status: 403 },
        );
      }

      // For page requests, return 403 status with redirect to dashboard
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    // Match all routes except static files and images
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};
