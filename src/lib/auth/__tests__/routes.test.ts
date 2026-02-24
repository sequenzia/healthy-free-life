import { describe, expect, it } from "vitest";

import {
  isPublicRoute,
  isAdminRoute,
  isApiRoute,
  buildSignInUrl,
} from "../routes";

describe("isPublicRoute", () => {
  it("returns true for sign-in page", () => {
    expect(isPublicRoute("/auth/sign-in")).toBe(true);
  });

  it("returns true for auth error page", () => {
    expect(isPublicRoute("/auth/error")).toBe(true);
  });

  it("returns true for verify-request page", () => {
    expect(isPublicRoute("/auth/verify-request")).toBe(true);
  });

  it("returns true for Auth.js API routes", () => {
    expect(isPublicRoute("/api/auth/signin")).toBe(true);
    expect(isPublicRoute("/api/auth/callback/google")).toBe(true);
    expect(isPublicRoute("/api/auth/session")).toBe(true);
  });

  it("returns false for dashboard", () => {
    expect(isPublicRoute("/dashboard")).toBe(false);
  });

  it("returns false for profile", () => {
    expect(isPublicRoute("/profile")).toBe(false);
  });

  it("returns false for admin routes", () => {
    expect(isPublicRoute("/admin/users")).toBe(false);
  });

  it("returns false for non-auth API routes", () => {
    expect(isPublicRoute("/api/trackers/hec")).toBe(false);
  });

  it("returns false for root path", () => {
    expect(isPublicRoute("/")).toBe(false);
  });
});

describe("isAdminRoute", () => {
  it("returns true for /admin", () => {
    expect(isAdminRoute("/admin")).toBe(true);
  });

  it("returns true for /admin/users", () => {
    expect(isAdminRoute("/admin/users")).toBe(true);
  });

  it("returns true for /admin/cohorts", () => {
    expect(isAdminRoute("/admin/cohorts")).toBe(true);
  });

  it("returns true for /admin/content", () => {
    expect(isAdminRoute("/admin/content")).toBe(true);
  });

  it("returns true for /admin/alerts", () => {
    expect(isAdminRoute("/admin/alerts")).toBe(true);
  });

  it("returns false for dashboard", () => {
    expect(isAdminRoute("/dashboard")).toBe(false);
  });

  it("returns false for profile", () => {
    expect(isAdminRoute("/profile")).toBe(false);
  });

  it("returns false for course", () => {
    expect(isAdminRoute("/course")).toBe(false);
  });

  it("returns false for trackers", () => {
    expect(isAdminRoute("/trackers/hec")).toBe(false);
  });
});

describe("isApiRoute", () => {
  it("returns true for /api/ prefixed routes", () => {
    expect(isApiRoute("/api/trackers/hec")).toBe(true);
    expect(isApiRoute("/api/users")).toBe(true);
    expect(isApiRoute("/api/auth/session")).toBe(true);
  });

  it("returns false for non-api routes", () => {
    expect(isApiRoute("/dashboard")).toBe(false);
    expect(isApiRoute("/admin/users")).toBe(false);
    expect(isApiRoute("/auth/sign-in")).toBe(false);
  });
});

describe("buildSignInUrl", () => {
  it("returns plain sign-in path when no return URL", () => {
    expect(buildSignInUrl()).toBe("/auth/sign-in");
  });

  it("returns plain sign-in path when return URL is root", () => {
    expect(buildSignInUrl("/")).toBe("/auth/sign-in");
  });

  it("returns plain sign-in path when return URL is sign-in itself", () => {
    expect(buildSignInUrl("/auth/sign-in")).toBe("/auth/sign-in");
  });

  it("includes callbackUrl for protected routes", () => {
    expect(buildSignInUrl("/dashboard")).toBe(
      "/auth/sign-in?callbackUrl=%2Fdashboard",
    );
  });

  it("encodes complex return URLs", () => {
    expect(buildSignInUrl("/admin/users?page=2")).toBe(
      "/auth/sign-in?callbackUrl=%2Fadmin%2Fusers%3Fpage%3D2",
    );
  });

  it("preserves path segments", () => {
    expect(buildSignInUrl("/trackers/hec")).toBe(
      "/auth/sign-in?callbackUrl=%2Ftrackers%2Fhec",
    );
  });
});
