import { describe, expect, it, beforeEach, afterEach } from "vitest";
import { NextRequest } from "next/server";

import { verifyCronSecret } from "../auth";

describe("verifyCronSecret", () => {
  const originalEnv = process.env.CRON_SECRET;

  beforeEach(() => {
    process.env.CRON_SECRET = "test-secret-123";
  });

  afterEach(() => {
    if (originalEnv !== undefined) {
      process.env.CRON_SECRET = originalEnv;
    } else {
      delete process.env.CRON_SECRET;
    }
  });

  it("returns null when authorization header matches CRON_SECRET", () => {
    const request = new NextRequest("http://localhost/api/cron/test", {
      headers: { authorization: "Bearer test-secret-123" },
    });

    const result = verifyCronSecret(request);
    expect(result).toBeNull();
  });

  it("returns 401 when authorization header is missing", () => {
    const request = new NextRequest("http://localhost/api/cron/test");

    const result = verifyCronSecret(request);
    expect(result).not.toBeNull();
    expect(result!.status).toBe(401);
  });

  it("returns 401 when authorization header has wrong secret", () => {
    const request = new NextRequest("http://localhost/api/cron/test", {
      headers: { authorization: "Bearer wrong-secret" },
    });

    const result = verifyCronSecret(request);
    expect(result).not.toBeNull();
    expect(result!.status).toBe(401);
  });

  it("returns 401 when authorization header has no Bearer prefix", () => {
    const request = new NextRequest("http://localhost/api/cron/test", {
      headers: { authorization: "test-secret-123" },
    });

    const result = verifyCronSecret(request);
    expect(result).not.toBeNull();
    expect(result!.status).toBe(401);
  });

  it("returns 500 when CRON_SECRET is not set", () => {
    delete process.env.CRON_SECRET;

    const request = new NextRequest("http://localhost/api/cron/test", {
      headers: { authorization: "Bearer test-secret-123" },
    });

    const result = verifyCronSecret(request);
    expect(result).not.toBeNull();
    expect(result!.status).toBe(500);
  });
});
