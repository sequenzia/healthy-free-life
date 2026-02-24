import { describe, expect, it, vi } from "vitest";

// Mock db to prevent DATABASE_URL error during import
vi.mock("@/db", () => ({
  db: {},
}));

vi.mock("@/db/schema/weekly-assessment", () => ({
  weeklyAssessments: {},
}));

import {
  computeHecStatus,
  isValidMondayDate,
  isFutureWeek,
  validateAssessmentInput,
} from "../weekly-assessment";

describe("computeHecStatus", () => {
  it("returns 'out_of_check' for total < 15", () => {
    expect(computeHecStatus(3)).toBe("out_of_check");
    expect(computeHecStatus(14)).toBe("out_of_check");
  });

  it("returns 'good' for total 15-20", () => {
    expect(computeHecStatus(15)).toBe("good");
    expect(computeHecStatus(17)).toBe("good");
    expect(computeHecStatus(20)).toBe("good");
  });

  it("returns 'great' for total > 20", () => {
    expect(computeHecStatus(21)).toBe("great");
    expect(computeHecStatus(30)).toBe("great");
  });
});

describe("isValidMondayDate", () => {
  it("returns true for a valid Monday date", () => {
    // 2026-02-23 is a Monday
    expect(isValidMondayDate("2026-02-23")).toBe(true);
  });

  it("returns false for a non-Monday date", () => {
    // 2026-02-24 is a Tuesday
    expect(isValidMondayDate("2026-02-24")).toBe(false);
  });

  it("returns false for invalid format", () => {
    expect(isValidMondayDate("02-23-2026")).toBe(false);
    expect(isValidMondayDate("2026/02/23")).toBe(false);
    expect(isValidMondayDate("not-a-date")).toBe(false);
    expect(isValidMondayDate("")).toBe(false);
  });

  it("returns false for invalid dates like Feb 30", () => {
    expect(isValidMondayDate("2026-02-30")).toBe(false);
  });

  it("returns false for month 13", () => {
    expect(isValidMondayDate("2026-13-01")).toBe(false);
  });
});

describe("isFutureWeek", () => {
  it("returns true for a date far in the future", () => {
    expect(isFutureWeek("2030-01-07")).toBe(true);
  });

  it("returns false for a date in the past", () => {
    expect(isFutureWeek("2024-01-01")).toBe(false);
  });
});

describe("validateAssessmentInput", () => {
  const validInput = {
    week_of: "2026-02-16", // A Monday
    hunger: 7,
    energy: 8,
    cravings: 6,
  };

  it("returns no errors for valid HEC-only input", () => {
    const errors = validateAssessmentInput(validInput);
    expect(errors).toHaveLength(0);
  });

  it("returns no errors for valid input with vitality scores", () => {
    const errors = validateAssessmentInput({
      ...validInput,
      sleep: 7,
      mood: 8,
      skin: 6,
      digestion: 9,
      pain: 5,
      stress_management: 7,
    });
    expect(errors).toHaveLength(0);
  });

  it("allows partial vitality (HEC required, vitality optional)", () => {
    const errors = validateAssessmentInput({
      ...validInput,
      sleep: 7,
      // mood, skin, etc. not provided
    });
    expect(errors).toHaveLength(0);
  });

  it("returns error when week_of is missing", () => {
    const { week_of: _, ...input } = validInput;
    const errors = validateAssessmentInput(input);
    expect(errors).toContainEqual(
      expect.objectContaining({ field: "week_of" }),
    );
  });

  it("returns error when week_of is not a Monday", () => {
    const errors = validateAssessmentInput({
      ...validInput,
      week_of: "2026-02-17", // Tuesday
    });
    expect(errors).toContainEqual(
      expect.objectContaining({
        field: "week_of",
        message: expect.stringContaining("Monday"),
      }),
    );
  });

  it("returns error when week_of is invalid format", () => {
    const errors = validateAssessmentInput({
      ...validInput,
      week_of: "not-a-date",
    });
    expect(errors).toContainEqual(
      expect.objectContaining({ field: "week_of" }),
    );
  });

  it("returns error for future week", () => {
    const errors = validateAssessmentInput({
      ...validInput,
      week_of: "2030-01-07", // A Monday, far in the future
    });
    expect(errors).toContainEqual(
      expect.objectContaining({
        field: "week_of",
        message: expect.stringContaining("future"),
      }),
    );
  });

  it("returns errors when HEC fields are missing", () => {
    const errors = validateAssessmentInput({ week_of: "2026-02-16" });
    const fieldNames = errors.map((e) => e.field);
    expect(fieldNames).toContain("hunger");
    expect(fieldNames).toContain("energy");
    expect(fieldNames).toContain("cravings");
  });

  it("returns field-specific error for score below 1", () => {
    const errors = validateAssessmentInput({
      ...validInput,
      hunger: 0,
    });
    expect(errors).toContainEqual(
      expect.objectContaining({
        field: "hunger",
        message: expect.stringContaining("between 1 and 10"),
      }),
    );
  });

  it("returns field-specific error for score above 10", () => {
    const errors = validateAssessmentInput({
      ...validInput,
      energy: 11,
    });
    expect(errors).toContainEqual(
      expect.objectContaining({
        field: "energy",
        message: expect.stringContaining("between 1 and 10"),
      }),
    );
  });

  it("returns field-specific error for non-integer score", () => {
    const errors = validateAssessmentInput({
      ...validInput,
      cravings: 5.5,
    });
    expect(errors).toContainEqual(
      expect.objectContaining({
        field: "cravings",
        message: expect.stringContaining("integer"),
      }),
    );
  });

  it("returns field-specific error for invalid vitality score", () => {
    const errors = validateAssessmentInput({
      ...validInput,
      sleep: 0,
      mood: 11,
    });
    expect(errors).toContainEqual(
      expect.objectContaining({ field: "sleep" }),
    );
    expect(errors).toContainEqual(
      expect.objectContaining({ field: "mood" }),
    );
  });

  it("returns multiple errors at once", () => {
    const errors = validateAssessmentInput({
      week_of: "not-valid",
      hunger: 0,
      energy: 11,
      cravings: 5.5,
    });
    expect(errors.length).toBeGreaterThanOrEqual(4);
  });
});
