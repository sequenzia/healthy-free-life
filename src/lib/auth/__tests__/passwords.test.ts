import { describe, expect, it } from "vitest";

import {
  hashPassword,
  verifyPassword,
  validatePasswordStrength,
} from "../passwords";

describe("hashPassword", () => {
  it("returns a bcrypt hash string", async () => {
    const hash = await hashPassword("TestPass123");
    expect(hash).toBeDefined();
    expect(hash).toMatch(/^\$2[aby]\$\d{2}\$/);
    expect(hash.length).toBeGreaterThan(50);
  });

  it("produces different hashes for the same password (salt)", async () => {
    const hash1 = await hashPassword("TestPass123");
    const hash2 = await hashPassword("TestPass123");
    expect(hash1).not.toBe(hash2);
  });

  it("produces different hashes for different passwords", async () => {
    const hash1 = await hashPassword("Password1");
    const hash2 = await hashPassword("Password2");
    expect(hash1).not.toBe(hash2);
  });
});

describe("verifyPassword", () => {
  it("returns true for correct password", async () => {
    const hash = await hashPassword("CorrectPass1");
    const result = await verifyPassword("CorrectPass1", hash);
    expect(result).toBe(true);
  });

  it("returns false for incorrect password", async () => {
    const hash = await hashPassword("CorrectPass1");
    const result = await verifyPassword("WrongPass1", hash);
    expect(result).toBe(false);
  });

  it("returns false for empty password against a hash", async () => {
    const hash = await hashPassword("SomePass1");
    const result = await verifyPassword("", hash);
    expect(result).toBe(false);
  });

  it("handles special characters in passwords", async () => {
    const password = "P@$$w0rd!#%^&*()";
    const hash = await hashPassword(password);
    const result = await verifyPassword(password, hash);
    expect(result).toBe(true);
  });

  it("handles unicode characters in passwords", async () => {
    const password = "Pas\u00DFw0rd\u00FC";
    const hash = await hashPassword(password);
    const result = await verifyPassword(password, hash);
    expect(result).toBe(true);
  });
});

describe("validatePasswordStrength", () => {
  it("rejects passwords shorter than 8 characters", () => {
    const result = validatePasswordStrength("Ab1defg");
    expect(result.valid).toBe(false);
    expect(result.message).toContain("at least 8 characters");
  });

  it("rejects passwords without uppercase letters", () => {
    const result = validatePasswordStrength("abcdefgh1");
    expect(result.valid).toBe(false);
    expect(result.message).toContain("uppercase");
  });

  it("rejects passwords without lowercase letters", () => {
    const result = validatePasswordStrength("ABCDEFGH1");
    expect(result.valid).toBe(false);
    expect(result.message).toContain("lowercase");
  });

  it("rejects passwords without numbers", () => {
    const result = validatePasswordStrength("Abcdefghi");
    expect(result.valid).toBe(false);
    expect(result.message).toContain("number");
  });

  it("accepts valid passwords meeting all requirements", () => {
    const result = validatePasswordStrength("ValidPass1");
    expect(result.valid).toBe(true);
    expect(result.message).toContain("meets requirements");
  });

  it("accepts passwords with special characters", () => {
    const result = validatePasswordStrength("Valid@Pass1!");
    expect(result.valid).toBe(true);
  });

  it("accepts passwords at minimum length", () => {
    const result = validatePasswordStrength("Abcdef1h");
    expect(result.valid).toBe(true);
  });
});
