import { describe, expect, it } from "vitest";

import {
  isPublicRoute,
  isAdminRoute,
  isApiRoute,
  buildSignInUrl,
} from "../routes";

// The middleware uses auth() from @/auth which requires NextAuth runtime.
// We test the middleware decision logic by replicating the core function
// using the same route helpers that the real middleware uses.

type MockSession = {
  user: {
    id: string;
    name: string;
    email: string;
    role: "user" | "admin";
    status: "invited" | "active" | "inactive";
  };
} | null;

/**
 * Replicate the middleware logic for testability.
 * This mirrors the decision tree in src/middleware.ts.
 */
function middlewareLogic(
  pathname: string,
  session: MockSession,
): { type: "next" } | { type: "redirect"; url: string } | { type: "json"; status: number; body: { error: string } } {
  if (isPublicRoute(pathname)) {
    return { type: "next" };
  }

  const isAuthenticated = !!session?.user;
  const isApi = isApiRoute(pathname);

  if (!isAuthenticated) {
    if (isApi) {
      return { type: "json", status: 401, body: { error: "Authentication required" } };
    }
    const signInUrl = buildSignInUrl(pathname);
    return { type: "redirect", url: signInUrl };
  }

  if (isAdminRoute(pathname)) {
    const userRole = session!.user.role;
    if (userRole !== "admin") {
      if (isApi) {
        return { type: "json", status: 403, body: { error: "Insufficient permissions" } };
      }
      return { type: "redirect", url: "/dashboard" };
    }
  }

  return { type: "next" };
}

const userSession: MockSession = {
  user: {
    id: "user-1",
    name: "Test User",
    email: "user@example.com",
    role: "user",
    status: "active",
  },
};

const adminSession: MockSession = {
  user: {
    id: "admin-1",
    name: "Admin User",
    email: "admin@example.com",
    role: "admin",
    status: "active",
  },
};

describe("middleware: unauthenticated access", () => {
  it("redirects unauthenticated requests to sign-in for protected pages", () => {
    const result = middlewareLogic("/dashboard", null);
    expect(result.type).toBe("redirect");
    if (result.type === "redirect") {
      expect(result.url).toBe("/auth/sign-in?callbackUrl=%2Fdashboard");
    }
  });

  it("redirects unauthenticated requests to sign-in for profile", () => {
    const result = middlewareLogic("/profile", null);
    expect(result.type).toBe("redirect");
    if (result.type === "redirect") {
      expect(result.url).toBe("/auth/sign-in?callbackUrl=%2Fprofile");
    }
  });

  it("redirects unauthenticated requests to sign-in for admin pages", () => {
    const result = middlewareLogic("/admin/users", null);
    expect(result.type).toBe("redirect");
    if (result.type === "redirect") {
      expect(result.url).toBe("/auth/sign-in?callbackUrl=%2Fadmin%2Fusers");
    }
  });

  it("returns 401 JSON for unauthenticated API requests", () => {
    const result = middlewareLogic("/api/trackers/hec", null);
    expect(result.type).toBe("json");
    if (result.type === "json") {
      expect(result.status).toBe(401);
      expect(result.body.error).toBe("Authentication required");
    }
  });

  it("preserves return URL on redirect", () => {
    const result = middlewareLogic("/trackers/hec", null);
    expect(result.type).toBe("redirect");
    if (result.type === "redirect") {
      expect(result.url).toContain("callbackUrl=");
      expect(result.url).toContain("%2Ftrackers%2Fhec");
    }
  });
});

describe("middleware: public routes", () => {
  it("allows access to sign-in page without auth", () => {
    const result = middlewareLogic("/auth/sign-in", null);
    expect(result.type).toBe("next");
  });

  it("allows access to error page without auth", () => {
    const result = middlewareLogic("/auth/error", null);
    expect(result.type).toBe("next");
  });

  it("allows access to verify-request page without auth", () => {
    const result = middlewareLogic("/auth/verify-request", null);
    expect(result.type).toBe("next");
  });

  it("allows access to Auth.js API routes without auth", () => {
    const result = middlewareLogic("/api/auth/signin", null);
    expect(result.type).toBe("next");
  });

  it("allows access to Auth.js callback routes without auth", () => {
    const result = middlewareLogic("/api/auth/callback/google", null);
    expect(result.type).toBe("next");
  });

  it("allows access to Auth.js session endpoint without auth", () => {
    const result = middlewareLogic("/api/auth/session", null);
    expect(result.type).toBe("next");
  });
});

describe("middleware: authenticated user access", () => {
  it("allows authenticated user to access dashboard", () => {
    const result = middlewareLogic("/dashboard", userSession);
    expect(result.type).toBe("next");
  });

  it("allows authenticated user to access profile", () => {
    const result = middlewareLogic("/profile", userSession);
    expect(result.type).toBe("next");
  });

  it("allows authenticated user to access trackers", () => {
    const result = middlewareLogic("/trackers/hec", userSession);
    expect(result.type).toBe("next");
  });

  it("allows authenticated user to access course", () => {
    const result = middlewareLogic("/course", userSession);
    expect(result.type).toBe("next");
  });

  it("allows authenticated user to access API routes", () => {
    const result = middlewareLogic("/api/trackers/hec", userSession);
    expect(result.type).toBe("next");
  });
});

describe("middleware: role-based access control", () => {
  it("redirects non-admin user from admin pages to dashboard", () => {
    const result = middlewareLogic("/admin/users", userSession);
    expect(result.type).toBe("redirect");
    if (result.type === "redirect") {
      expect(result.url).toBe("/dashboard");
    }
  });

  it("redirects non-admin user from admin cohorts page", () => {
    const result = middlewareLogic("/admin/cohorts", userSession);
    expect(result.type).toBe("redirect");
    if (result.type === "redirect") {
      expect(result.url).toBe("/dashboard");
    }
  });

  it("allows /api/admin/* through middleware (admin API routes use requireAdmin() in handlers)", () => {
    // /api/admin/* routes are protected by requireAdmin() in the API route handlers,
    // not by the middleware prefix check. The middleware only checks /admin/* page routes.
    const result = middlewareLogic("/api/admin/users", userSession);
    expect(result.type).toBe("next");
  });

  it("allows admin user to access admin pages", () => {
    const result = middlewareLogic("/admin/users", adminSession);
    expect(result.type).toBe("next");
  });

  it("allows admin user to access admin cohorts", () => {
    const result = middlewareLogic("/admin/cohorts", adminSession);
    expect(result.type).toBe("next");
  });

  it("allows admin user to access admin content", () => {
    const result = middlewareLogic("/admin/content", adminSession);
    expect(result.type).toBe("next");
  });

  it("allows admin user to access admin alerts", () => {
    const result = middlewareLogic("/admin/alerts", adminSession);
    expect(result.type).toBe("next");
  });

  it("allows admin user to access regular user pages", () => {
    const result = middlewareLogic("/dashboard", adminSession);
    expect(result.type).toBe("next");
  });

  it("allows admin user to access regular user API routes", () => {
    const result = middlewareLogic("/api/trackers/hec", adminSession);
    expect(result.type).toBe("next");
  });
});

describe("middleware: session expiry handling", () => {
  it("redirects to sign-in with return URL when session is null (expired)", () => {
    const result = middlewareLogic("/dashboard", null);
    expect(result.type).toBe("redirect");
    if (result.type === "redirect") {
      expect(result.url).toBe("/auth/sign-in?callbackUrl=%2Fdashboard");
    }
  });

  it("returns 401 for expired session on API routes", () => {
    const result = middlewareLogic("/api/trackers/hec", null);
    expect(result.type).toBe("json");
    if (result.type === "json") {
      expect(result.status).toBe(401);
    }
  });

  it("preserves deep nested return URL", () => {
    const result = middlewareLogic("/trackers/meals", null);
    expect(result.type).toBe("redirect");
    if (result.type === "redirect") {
      expect(result.url).toContain("callbackUrl=%2Ftrackers%2Fmeals");
    }
  });
});

describe("middleware: concurrent expired sessions", () => {
  it("handles multiple requests with expired session consistently", () => {
    const paths = ["/dashboard", "/profile", "/trackers/hec", "/course"];
    for (const path of paths) {
      const result = middlewareLogic(path, null);
      expect(result.type).toBe("redirect");
      if (result.type === "redirect") {
        expect(result.url).toContain("/auth/sign-in");
        expect(result.url).toContain("callbackUrl=");
      }
    }
  });

  it("handles multiple API requests with expired session consistently", () => {
    const paths = ["/api/trackers/hec", "/api/users/me", "/api/course/progress"];
    for (const path of paths) {
      const result = middlewareLogic(path, null);
      expect(result.type).toBe("json");
      if (result.type === "json") {
        expect(result.status).toBe(401);
      }
    }
  });
});

describe("middleware: role change takes effect on next request", () => {
  it("user promoted to admin can access admin routes", () => {
    // First request as user - blocked
    const result1 = middlewareLogic("/admin/users", userSession);
    expect(result1.type).toBe("redirect");

    // Next request with updated role - allowed
    const promotedSession: MockSession = {
      user: { ...userSession!.user, role: "admin" },
    };
    const result2 = middlewareLogic("/admin/users", promotedSession);
    expect(result2.type).toBe("next");
  });

  it("admin demoted to user loses admin access", () => {
    // First request as admin - allowed
    const result1 = middlewareLogic("/admin/users", adminSession);
    expect(result1.type).toBe("next");

    // Next request with demoted role - blocked
    const demotedSession: MockSession = {
      user: { ...adminSession!.user, role: "user" },
    };
    const result2 = middlewareLogic("/admin/users", demotedSession);
    expect(result2.type).toBe("redirect");
  });
});
