import { describe, expect, it, vi } from "vitest";

// Mock db to prevent DATABASE_URL error
vi.mock("@/db", () => ({
  db: {},
}));

vi.mock("@/db/schema/body-measurement", () => ({
  bodyMeasurements: {},
}));

import { validateMeasurementInput } from "../body-measurement";

describe("validateMeasurementInput", () => {
  const validInput = {
    week_of: "2026-02-16", // A Monday
    weight: 165.5,
    bust: 38.0,
    waist: 32.5,
    hips: 40.0,
  };

  it("returns no errors for valid input with partial measurements", () => {
    const result = validateMeasurementInput(validInput);
    expect(result.errors).toHaveLength(0);
    expect(result.warnings).toHaveLength(0);
  });

  it("returns no errors for valid input with all measurements", () => {
    const result = validateMeasurementInput({
      ...validInput,
      chest: 36.0,
      upper_arm_left: 12.5,
      upper_arm_right: 12.5,
      thigh_left: 22.0,
      thigh_right: 22.0,
    });
    expect(result.errors).toHaveLength(0);
    expect(result.warnings).toHaveLength(0);
  });

  it("returns no errors for week_of with only weight", () => {
    const result = validateMeasurementInput({
      week_of: "2026-02-16",
      weight: 150,
    });
    expect(result.errors).toHaveLength(0);
  });

  it("returns no errors for week_of with no measurement fields", () => {
    const result = validateMeasurementInput({
      week_of: "2026-02-16",
    });
    expect(result.errors).toHaveLength(0);
  });

  // week_of validation
  it("returns error when week_of is missing", () => {
    const result = validateMeasurementInput({ weight: 150 });
    expect(result.errors).toContainEqual(
      expect.objectContaining({ field: "week_of" }),
    );
  });

  it("returns error when week_of is not a Monday", () => {
    const result = validateMeasurementInput({
      ...validInput,
      week_of: "2026-02-17", // Tuesday
    });
    expect(result.errors).toContainEqual(
      expect.objectContaining({
        field: "week_of",
        message: expect.stringContaining("Monday"),
      }),
    );
  });

  it("returns error when week_of is invalid format", () => {
    const result = validateMeasurementInput({
      ...validInput,
      week_of: "not-a-date",
    });
    expect(result.errors).toContainEqual(
      expect.objectContaining({ field: "week_of" }),
    );
  });

  // Zero value validation
  it("returns error for zero measurement value", () => {
    const result = validateMeasurementInput({
      ...validInput,
      waist: 0,
    });
    expect(result.errors).toContainEqual(
      expect.objectContaining({
        field: "waist",
        message: "Please enter a valid measurement",
      }),
    );
  });

  it("returns error for zero weight", () => {
    const result = validateMeasurementInput({
      week_of: "2026-02-16",
      weight: 0,
    });
    expect(result.errors).toContainEqual(
      expect.objectContaining({
        field: "weight",
        message: "Please enter a valid measurement",
      }),
    );
  });

  // Negative value validation
  it("returns error for negative measurement value", () => {
    const result = validateMeasurementInput({
      ...validInput,
      hips: -5,
    });
    expect(result.errors).toContainEqual(
      expect.objectContaining({
        field: "hips",
        message: expect.stringContaining("positive"),
      }),
    );
  });

  // Non-numeric validation
  it("returns error for non-numeric measurement value", () => {
    const result = validateMeasurementInput({
      ...validInput,
      bust: "abc" as unknown as number,
    });
    expect(result.errors).toContainEqual(
      expect.objectContaining({
        field: "bust",
        message: expect.stringContaining("valid number"),
      }),
    );
  });

  // Unrealistic value warning
  it("returns warning for unrealistically high value (>500)", () => {
    const result = validateMeasurementInput({
      ...validInput,
      waist: 501,
    });
    expect(result.errors).toHaveLength(0);
    expect(result.warnings).toContainEqual(
      expect.objectContaining({
        field: "waist",
        message: expect.stringContaining("unusually high"),
      }),
    );
  });

  it("does not warn for value of exactly 500", () => {
    const result = validateMeasurementInput({
      ...validInput,
      weight: 500,
    });
    expect(result.errors).toHaveLength(0);
    expect(result.warnings).toHaveLength(0);
  });

  it("warns for value above 500 but still allows save (no error)", () => {
    const result = validateMeasurementInput({
      ...validInput,
      weight: 600,
    });
    expect(result.errors).toHaveLength(0);
    expect(result.warnings.length).toBeGreaterThanOrEqual(1);
  });

  // Null values pass through
  it("allows null values for any measurement field", () => {
    const result = validateMeasurementInput({
      week_of: "2026-02-16",
      weight: null,
      bust: null,
      waist: null,
      hips: null,
      chest: null,
      upper_arm_left: null,
      upper_arm_right: null,
      thigh_left: null,
      thigh_right: null,
    });
    expect(result.errors).toHaveLength(0);
  });

  // Multiple errors at once
  it("returns multiple errors for multiple invalid fields", () => {
    const result = validateMeasurementInput({
      week_of: "not-valid",
      weight: 0,
      bust: -1,
      waist: "abc" as unknown as number,
    });
    expect(result.errors.length).toBeGreaterThanOrEqual(4);
  });

  // Decimal values
  it("accepts decimal measurement values", () => {
    const result = validateMeasurementInput({
      ...validInput,
      weight: 165.5,
      bust: 38.25,
    });
    expect(result.errors).toHaveLength(0);
  });
});
