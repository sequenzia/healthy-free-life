import { describe, expect, it } from "vitest";

import {
  generateInvitationToken,
  calculateExpiryDate,
  DEFAULT_EXPIRY_DAYS,
} from "../tokens";

describe("generateInvitationToken", () => {
  it("generates a valid UUID string", () => {
    const token = generateInvitationToken();
    // UUID v4 format: xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx
    expect(token).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
  });

  it("generates unique tokens across multiple calls", () => {
    const tokens = new Set<string>();
    for (let i = 0; i < 100; i++) {
      tokens.add(generateInvitationToken());
    }
    expect(tokens.size).toBe(100);
  });

  it("generates tokens of consistent length", () => {
    const token = generateInvitationToken();
    expect(token.length).toBe(36);
  });
});

describe("calculateExpiryDate", () => {
  it("defaults to 7 days from now", () => {
    const before = new Date();
    const expiresAt = calculateExpiryDate();
    const after = new Date();

    const expectedMinMs = before.getTime() + DEFAULT_EXPIRY_DAYS * 24 * 60 * 60 * 1000;
    const expectedMaxMs = after.getTime() + DEFAULT_EXPIRY_DAYS * 24 * 60 * 60 * 1000;

    expect(expiresAt.getTime()).toBeGreaterThanOrEqual(expectedMinMs - 1000);
    expect(expiresAt.getTime()).toBeLessThanOrEqual(expectedMaxMs + 1000);
  });

  it("respects custom expiry days", () => {
    const before = new Date();
    const expiresAt = calculateExpiryDate(14);

    // Check the date is approximately 14 days from now
    // (setDate adds calendar days; DST transitions can cause up to 1h drift)
    const diffDays = (expiresAt.getTime() - before.getTime()) / (24 * 60 * 60 * 1000);
    expect(diffDays).toBeGreaterThanOrEqual(13.9);
    expect(diffDays).toBeLessThanOrEqual(14.1);
  });

  it("handles 1-day expiry", () => {
    const before = new Date();
    const expiresAt = calculateExpiryDate(1);
    const expectedMs = before.getTime() + 1 * 24 * 60 * 60 * 1000;

    expect(expiresAt.getTime()).toBeGreaterThanOrEqual(expectedMs - 1000);
    expect(expiresAt.getTime()).toBeLessThanOrEqual(expectedMs + 1000);
  });

  it("returns a Date object", () => {
    const expiresAt = calculateExpiryDate();
    expect(expiresAt).toBeInstanceOf(Date);
  });

  it("returns a future date", () => {
    const expiresAt = calculateExpiryDate();
    expect(expiresAt.getTime()).toBeGreaterThan(Date.now());
  });
});

describe("DEFAULT_EXPIRY_DAYS", () => {
  it("is 7", () => {
    expect(DEFAULT_EXPIRY_DAYS).toBe(7);
  });
});
