import { describe, expect, it, vi, beforeEach } from "vitest";

// Mock db before importing
const mockInsert = vi.fn();
const mockSelect = vi.fn();
const mockValues = vi.fn();
const mockOnConflictDoUpdate = vi.fn();
const mockReturning = vi.fn();
const mockFrom = vi.fn();
const mockWhere = vi.fn();
const mockOrderBy = vi.fn();
const mockGroupBy = vi.fn();

vi.mock("@/db", () => ({
  db: {
    insert: (...args: unknown[]) => mockInsert(...args),
    select: (...args: unknown[]) => mockSelect(...args),
  },
}));

vi.mock("@/db/schema", () => ({
  mealEntries: {
    userId: "user_id",
    date: "date",
    mealSlot: "meal_slot",
    protein: "protein",
    greens: "greens",
    fats: "fats",
    starch: "starch",
    hecHunger: "hec_hunger",
    hecEnergy: "hec_energy",
    hecCravings: "hec_cravings",
    notes: "notes",
  },
}));

vi.mock("drizzle-orm", () => ({
  and: (...args: unknown[]) => ({ type: "and", args }),
  between: (col: unknown, start: unknown, end: unknown) => ({ type: "between", col, start, end }),
  eq: (a: unknown, b: unknown) => ({ type: "eq", field: a, value: b }),
  sql: (strings: TemplateStringsArray, ...values: unknown[]) => ({
    type: "sql",
    strings: Array.from(strings),
    values,
  }),
}));

import {
  validateMealEntry,
  upsertMealEntry,
  getMealsByDate,
  getMealsByDateRange,
  getMonthlySummary,
} from "../meal-queries";
import type { MealEntryInput } from "../meal-queries";

// Setup chained mock methods
function setupInsertChain(returnValue: unknown) {
  mockReturning.mockResolvedValue([returnValue]);
  mockOnConflictDoUpdate.mockReturnValue({ returning: mockReturning });
  mockValues.mockReturnValue({ onConflictDoUpdate: mockOnConflictDoUpdate });
  mockInsert.mockReturnValue({ values: mockValues });
}

function setupSelectChain(returnValue: unknown[]) {
  mockOrderBy.mockResolvedValue(returnValue);
  mockGroupBy.mockReturnValue({ orderBy: mockOrderBy });
  mockWhere.mockReturnValue({ orderBy: mockOrderBy, groupBy: mockGroupBy });
  mockFrom.mockReturnValue({ where: mockWhere });
  mockSelect.mockReturnValue({ from: mockFrom });
}

describe("validateMealEntry", () => {
  const validInput: MealEntryInput = {
    date: "2026-02-20",
    mealSlot: 1,
    protein: true,
    greens: true,
    fats: false,
    starch: false,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    // Freeze "today" to 2026-02-23 for date validation tests
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-02-23T12:00:00Z"));
  });

  it("returns no errors for valid input", () => {
    const errors = validateMealEntry(validInput);
    expect(errors).toEqual([]);
  });

  it("returns no errors when HEC scores are provided", () => {
    const errors = validateMealEntry({
      ...validInput,
      hecHunger: 8,
      hecEnergy: 7,
      hecCravings: 9,
    });
    expect(errors).toEqual([]);
  });

  it("returns no errors when notes are provided", () => {
    const errors = validateMealEntry({
      ...validInput,
      notes: "Chicken salad with avocado",
    });
    expect(errors).toEqual([]);
  });

  it("accepts meal_slot 5 (snack)", () => {
    const errors = validateMealEntry({ ...validInput, mealSlot: 5 });
    expect(errors).toEqual([]);
  });

  it("rejects meal_slot 0", () => {
    const errors = validateMealEntry({ ...validInput, mealSlot: 0 });
    expect(errors).toHaveLength(1);
    expect(errors[0].field).toBe("meal_slot");
  });

  it("rejects meal_slot 6", () => {
    const errors = validateMealEntry({ ...validInput, mealSlot: 6 });
    expect(errors).toHaveLength(1);
    expect(errors[0].field).toBe("meal_slot");
  });

  it("rejects non-integer meal_slot", () => {
    const errors = validateMealEntry({ ...validInput, mealSlot: 1.5 });
    expect(errors).toHaveLength(1);
    expect(errors[0].field).toBe("meal_slot");
  });

  it("rejects invalid date format", () => {
    const errors = validateMealEntry({ ...validInput, date: "02/20/2026" });
    expect(errors).toHaveLength(1);
    expect(errors[0].field).toBe("date");
    expect(errors[0].message).toContain("YYYY-MM-DD");
  });

  it("rejects future dates", () => {
    const errors = validateMealEntry({ ...validInput, date: "2026-03-01" });
    expect(errors).toHaveLength(1);
    expect(errors[0].field).toBe("date");
    expect(errors[0].message).toContain("Future");
  });

  it("accepts today's date", () => {
    const errors = validateMealEntry({ ...validInput, date: "2026-02-23" });
    expect(errors).toEqual([]);
  });

  it("accepts past dates", () => {
    const errors = validateMealEntry({ ...validInput, date: "2026-01-15" });
    expect(errors).toEqual([]);
  });

  it("rejects hec_hunger out of range (0)", () => {
    const errors = validateMealEntry({ ...validInput, hecHunger: 0 });
    expect(errors).toHaveLength(1);
    expect(errors[0].field).toBe("hec_hunger");
  });

  it("rejects hec_hunger out of range (11)", () => {
    const errors = validateMealEntry({ ...validInput, hecHunger: 11 });
    expect(errors).toHaveLength(1);
    expect(errors[0].field).toBe("hec_hunger");
  });

  it("rejects non-integer hec_energy", () => {
    const errors = validateMealEntry({ ...validInput, hecEnergy: 5.5 });
    expect(errors).toHaveLength(1);
    expect(errors[0].field).toBe("hec_energy");
  });

  it("rejects hec_cravings out of range", () => {
    const errors = validateMealEntry({ ...validInput, hecCravings: 0 });
    expect(errors).toHaveLength(1);
    expect(errors[0].field).toBe("hec_cravings");
  });

  it("accepts null HEC values", () => {
    const errors = validateMealEntry({
      ...validInput,
      hecHunger: null,
      hecEnergy: null,
      hecCravings: null,
    });
    expect(errors).toEqual([]);
  });

  it("accepts undefined HEC values", () => {
    const errors = validateMealEntry({
      ...validInput,
      hecHunger: undefined,
      hecEnergy: undefined,
      hecCravings: undefined,
    });
    expect(errors).toEqual([]);
  });

  it("returns multiple errors for multiple invalid fields", () => {
    const errors = validateMealEntry({
      ...validInput,
      mealSlot: 10,
      hecHunger: 0,
      hecEnergy: 11,
    });
    expect(errors.length).toBeGreaterThanOrEqual(3);
  });

  it("allows meals without HEC (no post-meal HEC required)", () => {
    const errors = validateMealEntry({
      date: "2026-02-20",
      mealSlot: 2,
      protein: true,
      greens: false,
      fats: true,
      starch: false,
    });
    expect(errors).toEqual([]);
  });
});

describe("upsertMealEntry", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls insert with correct values and returns result", async () => {
    const mockResult = {
      id: "uuid-1",
      userId: "user-1",
      date: "2026-02-20",
      mealSlot: 1,
      protein: true,
      greens: true,
      fats: false,
      starch: false,
      hecHunger: 8,
      hecEnergy: 7,
      hecCravings: 9,
      notes: null,
      createdAt: new Date("2026-02-20T12:00:00Z"),
      updatedAt: new Date("2026-02-20T12:00:00Z"),
    };

    setupInsertChain(mockResult);

    const result = await upsertMealEntry("user-1", {
      date: "2026-02-20",
      mealSlot: 1,
      protein: true,
      greens: true,
      fats: false,
      starch: false,
      hecHunger: 8,
      hecEnergy: 7,
      hecCravings: 9,
    });

    expect(mockInsert).toHaveBeenCalled();
    expect(mockValues).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: "user-1",
        date: "2026-02-20",
        mealSlot: 1,
        protein: true,
        greens: true,
        fats: false,
        starch: false,
        hecHunger: 8,
        hecEnergy: 7,
        hecCravings: 9,
        notes: null,
      }),
    );
    expect(mockOnConflictDoUpdate).toHaveBeenCalled();
    expect(result).toEqual(mockResult);
  });

  it("handles undefined optional fields as null", async () => {
    const mockResult = {
      id: "uuid-2",
      userId: "user-1",
      date: "2026-02-20",
      mealSlot: 3,
      protein: true,
      greens: false,
      fats: true,
      starch: false,
      hecHunger: null,
      hecEnergy: null,
      hecCravings: null,
      notes: null,
      createdAt: new Date("2026-02-20T12:00:00Z"),
      updatedAt: new Date("2026-02-20T12:00:00Z"),
    };

    setupInsertChain(mockResult);

    await upsertMealEntry("user-1", {
      date: "2026-02-20",
      mealSlot: 3,
      protein: true,
      greens: false,
      fats: true,
      starch: false,
    });

    expect(mockValues).toHaveBeenCalledWith(
      expect.objectContaining({
        hecHunger: null,
        hecEnergy: null,
        hecCravings: null,
        notes: null,
      }),
    );
  });
});

describe("getMealsByDate", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("queries meals for a specific date and user", async () => {
    const mockMeals = [
      { id: "uuid-1", date: "2026-02-20", mealSlot: 1 },
      { id: "uuid-2", date: "2026-02-20", mealSlot: 2 },
    ];

    setupSelectChain(mockMeals);

    const results = await getMealsByDate("user-1", "2026-02-20");
    expect(mockSelect).toHaveBeenCalled();
    expect(results).toEqual(mockMeals);
  });

  it("returns empty array when no meals found", async () => {
    setupSelectChain([]);

    const results = await getMealsByDate("user-1", "2026-02-20");
    expect(results).toEqual([]);
  });
});

describe("getMealsByDateRange", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("queries meals for a date range", async () => {
    const mockMeals = [
      { id: "uuid-1", date: "2026-02-18", mealSlot: 1 },
      { id: "uuid-2", date: "2026-02-19", mealSlot: 1 },
      { id: "uuid-3", date: "2026-02-20", mealSlot: 1 },
    ];

    setupSelectChain(mockMeals);

    const results = await getMealsByDateRange("user-1", "2026-02-18", "2026-02-20");
    expect(mockSelect).toHaveBeenCalled();
    expect(results).toEqual(mockMeals);
  });
});

describe("getMonthlySummary", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("queries summary for a given month", async () => {
    const mockSummary = [
      { date: "2026-02-01", totalMeals: 3, compliantMeals: 2, hasSnack: false },
      { date: "2026-02-02", totalMeals: 4, compliantMeals: 4, hasSnack: true },
    ];

    setupSelectChain(mockSummary);

    const results = await getMonthlySummary("user-1", 2026, 2);
    expect(mockSelect).toHaveBeenCalled();
    expect(results).toEqual(mockSummary);
  });

  it("returns empty array when no meals found", async () => {
    setupSelectChain([]);

    const results = await getMonthlySummary("user-1", 2026, 2);
    expect(results).toEqual([]);
  });
});
