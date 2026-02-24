import { describe, expect, it, vi, beforeEach } from "vitest";

vi.mock("@/db", () => ({
  db: {
    select: vi.fn(),
    update: vi.fn(),
    insert: vi.fn(),
  },
}));

vi.mock("@/db/schema/weekly-assessment", () => ({
  weeklyAssessments: {
    id: "id",
    userId: "userId",
    weekOf: "weekOf",
    totalHec: "totalHec",
    scenario: "scenario",
  },
}));

vi.mock("@/db/schema/body-measurement", () => ({
  bodyMeasurements: {
    userId: "userId",
    weekOf: "weekOf",
    totalInches: "totalInches",
    weight: "weight",
  },
}));

vi.mock("@/db/schema/notification", () => ({
  notifications: {},
}));

import {
  isHecInCheck,
  isLosing,
  classifyScenario,
  countConsecutiveNonIdealWeeks,
  isPreparePhaseWeek,
  SCENARIO_LABELS,
} from "../aim-detection";

describe("isHecInCheck", () => {
  it("returns true when totalHec >= 15", () => {
    expect(isHecInCheck(15)).toBe(true);
    expect(isHecInCheck(20)).toBe(true);
    expect(isHecInCheck(30)).toBe(true);
  });

  it("returns false when totalHec < 15", () => {
    expect(isHecInCheck(14)).toBe(false);
    expect(isHecInCheck(3)).toBe(false);
    expect(isHecInCheck(0)).toBe(false);
  });

  it("returns false when totalHec is null (incomplete assessment)", () => {
    expect(isHecInCheck(null)).toBe(false);
  });

  it("returns true at exact threshold of 15", () => {
    expect(isHecInCheck(15)).toBe(true);
  });
});

describe("isLosing", () => {
  it("returns true when current total inches < previous total inches", () => {
    const current = { totalInches: "100.0", weight: "165.0" };
    const previous = { totalInches: "102.0", weight: "165.0" };
    expect(isLosing(current, previous)).toBe(true);
  });

  it("returns true when current weight < previous weight", () => {
    const current = { totalInches: "100.0", weight: "163.0" };
    const previous = { totalInches: "100.0", weight: "165.0" };
    expect(isLosing(current, previous)).toBe(true);
  });

  it("returns true when either inches or weight is lower", () => {
    const current = { totalInches: "99.0", weight: "170.0" };
    const previous = { totalInches: "100.0", weight: "165.0" };
    expect(isLosing(current, previous)).toBe(true);
  });

  it("returns false when equal values (not losing)", () => {
    const current = { totalInches: "100.0", weight: "165.0" };
    const previous = { totalInches: "100.0", weight: "165.0" };
    expect(isLosing(current, previous)).toBe(false);
  });

  it("returns false when gaining", () => {
    const current = { totalInches: "102.0", weight: "167.0" };
    const previous = { totalInches: "100.0", weight: "165.0" };
    expect(isLosing(current, previous)).toBe(false);
  });

  it("returns false when no previous measurement (first assessment)", () => {
    const current = { totalInches: "100.0", weight: "165.0" };
    expect(isLosing(current, null)).toBe(false);
  });

  it("returns false when current measurement values are null", () => {
    const current = { totalInches: null, weight: null };
    const previous = { totalInches: "100.0", weight: "165.0" };
    expect(isLosing(current, previous)).toBe(false);
  });

  it("returns false when previous measurement values are null", () => {
    const current = { totalInches: "100.0", weight: "165.0" };
    const previous = { totalInches: null, weight: null };
    expect(isLosing(current, previous)).toBe(false);
  });

  it("handles mixed null values - only weight available", () => {
    const current = { totalInches: null, weight: "163.0" };
    const previous = { totalInches: null, weight: "165.0" };
    expect(isLosing(current, previous)).toBe(true);
  });

  it("handles mixed null values - only inches available", () => {
    const current = { totalInches: "98.0", weight: null };
    const previous = { totalInches: "100.0", weight: null };
    expect(isLosing(current, previous)).toBe(true);
  });

  it("returns false when weight is equal and inches are null", () => {
    const current = { totalInches: null, weight: "165.0" };
    const previous = { totalInches: null, weight: "165.0" };
    expect(isLosing(current, previous)).toBe(false);
  });
});

describe("classifyScenario", () => {
  it("returns scenario 1 (ideal) when HEC in check AND losing", () => {
    expect(classifyScenario(true, true)).toBe(1);
  });

  it("returns scenario 2 when HEC in check AND NOT losing", () => {
    expect(classifyScenario(true, false)).toBe(2);
  });

  it("returns scenario 3 (dieter's trap) when HEC NOT in check AND losing", () => {
    expect(classifyScenario(false, true)).toBe(3);
  });

  it("returns scenario 4 (worst case) when HEC NOT in check AND NOT losing", () => {
    expect(classifyScenario(false, false)).toBe(4);
  });
});

describe("SCENARIO_LABELS", () => {
  it("has labels for all 4 scenarios", () => {
    expect(SCENARIO_LABELS[1]).toContain("HEC in check");
    expect(SCENARIO_LABELS[1]).toContain("Losing");
    expect(SCENARIO_LABELS[2]).toContain("HEC in check");
    expect(SCENARIO_LABELS[2]).toContain("Not losing");
    expect(SCENARIO_LABELS[3]).toContain("not in check");
    expect(SCENARIO_LABELS[3]).toContain("Losing");
    expect(SCENARIO_LABELS[4]).toContain("not in check");
    expect(SCENARIO_LABELS[4]).toContain("Not losing");
  });
});

describe("countConsecutiveNonIdealWeeks", () => {
  it("returns 0 when most recent week is scenario 1 (ideal)", () => {
    expect(countConsecutiveNonIdealWeeks([1, 2, 3, 4])).toBe(0);
  });

  it("counts consecutive non-ideal weeks from the start", () => {
    expect(countConsecutiveNonIdealWeeks([2, 2, 1, 3])).toBe(2);
    expect(countConsecutiveNonIdealWeeks([4, 3, 2, 1])).toBe(3);
    expect(countConsecutiveNonIdealWeeks([3, 1, 2, 1])).toBe(1);
  });

  it("counts all weeks when none are ideal", () => {
    expect(countConsecutiveNonIdealWeeks([2, 3, 4, 2])).toBe(4);
  });

  it("treats null scenarios as non-ideal", () => {
    expect(countConsecutiveNonIdealWeeks([null, 2, 1])).toBe(2);
    expect(countConsecutiveNonIdealWeeks([null, null, null])).toBe(3);
  });

  it("returns 0 for empty list", () => {
    expect(countConsecutiveNonIdealWeeks([])).toBe(0);
  });

  it("returns 1 for single non-ideal week", () => {
    expect(countConsecutiveNonIdealWeeks([3])).toBe(1);
  });

  it("returns 0 for single ideal week", () => {
    expect(countConsecutiveNonIdealWeeks([1])).toBe(0);
  });
});

describe("isPreparePhaseWeek", () => {
  it("returns true for first 4 weeks of assessments", () => {
    const allWeeks = [
      "2026-01-05",
      "2026-01-12",
      "2026-01-19",
      "2026-01-26",
      "2026-02-02",
      "2026-02-09",
    ];
    expect(isPreparePhaseWeek("2026-01-05", allWeeks)).toBe(true);
    expect(isPreparePhaseWeek("2026-01-12", allWeeks)).toBe(true);
    expect(isPreparePhaseWeek("2026-01-19", allWeeks)).toBe(true);
    expect(isPreparePhaseWeek("2026-01-26", allWeeks)).toBe(true);
  });

  it("returns false for weeks after the 4th", () => {
    const allWeeks = [
      "2026-01-05",
      "2026-01-12",
      "2026-01-19",
      "2026-01-26",
      "2026-02-02",
      "2026-02-09",
    ];
    expect(isPreparePhaseWeek("2026-02-02", allWeeks)).toBe(false);
    expect(isPreparePhaseWeek("2026-02-09", allWeeks)).toBe(false);
  });

  it("returns true when there are fewer than 4 weeks total", () => {
    const allWeeks = ["2026-01-05", "2026-01-12"];
    expect(isPreparePhaseWeek("2026-01-05", allWeeks)).toBe(true);
    expect(isPreparePhaseWeek("2026-01-12", allWeeks)).toBe(true);
  });

  it("returns true for the very first assessment (empty list)", () => {
    expect(isPreparePhaseWeek("2026-01-05", [])).toBe(true);
  });

  it("returns true for a new week that would be within first 4", () => {
    const allWeeks = ["2026-01-05", "2026-01-12"];
    expect(isPreparePhaseWeek("2026-01-19", allWeeks)).toBe(true);
  });

  it("returns false for a new week that would be the 5th+", () => {
    const allWeeks = [
      "2026-01-05",
      "2026-01-12",
      "2026-01-19",
      "2026-01-26",
    ];
    expect(isPreparePhaseWeek("2026-02-02", allWeeks)).toBe(false);
  });

  it("handles unsorted input correctly", () => {
    const allWeeks = [
      "2026-01-19",
      "2026-01-05",
      "2026-02-02",
      "2026-01-12",
      "2026-01-26",
    ];
    expect(isPreparePhaseWeek("2026-01-26", allWeeks)).toBe(true); // 4th
    expect(isPreparePhaseWeek("2026-02-02", allWeeks)).toBe(false); // 5th
  });
});

describe("all 4 scenario combinations integration", () => {
  it("correctly classifies scenario 1: hec_in_check AND losing", () => {
    const hecInCheck = isHecInCheck(18);
    const losing = isLosing(
      { totalInches: "98.0", weight: "163.0" },
      { totalInches: "100.0", weight: "165.0" },
    );
    expect(classifyScenario(hecInCheck, losing)).toBe(1);
  });

  it("correctly classifies scenario 2: hec_in_check AND NOT losing", () => {
    const hecInCheck = isHecInCheck(20);
    const losing = isLosing(
      { totalInches: "100.0", weight: "165.0" },
      { totalInches: "100.0", weight: "165.0" },
    );
    expect(classifyScenario(hecInCheck, losing)).toBe(2);
  });

  it("correctly classifies scenario 3: NOT hec_in_check AND losing", () => {
    const hecInCheck = isHecInCheck(12);
    const losing = isLosing(
      { totalInches: "97.0", weight: "162.0" },
      { totalInches: "100.0", weight: "165.0" },
    );
    expect(classifyScenario(hecInCheck, losing)).toBe(3);
  });

  it("correctly classifies scenario 4: NOT hec_in_check AND NOT losing", () => {
    const hecInCheck = isHecInCheck(10);
    const losing = isLosing(
      { totalInches: "102.0", weight: "167.0" },
      { totalInches: "100.0", weight: "165.0" },
    );
    expect(classifyScenario(hecInCheck, losing)).toBe(4);
  });
});

describe("edge cases", () => {
  it("first assessment with no previous: defaults to not losing", () => {
    const losing = isLosing(
      { totalInches: "100.0", weight: "165.0" },
      null,
    );
    expect(losing).toBe(false);

    // With HEC in check, first week = scenario 2 (in check but not losing)
    expect(classifyScenario(isHecInCheck(18), losing)).toBe(2);
  });

  it("first assessment with HEC out of check: scenario 4", () => {
    const losing = isLosing(
      { totalInches: "100.0", weight: "165.0" },
      null,
    );
    expect(classifyScenario(isHecInCheck(10), losing)).toBe(4);
  });

  it("missing measurements (all null): not losing", () => {
    const losing = isLosing(
      { totalInches: null, weight: null },
      { totalInches: "100.0", weight: "165.0" },
    );
    expect(losing).toBe(false);
  });

  it("incomplete HEC (null): treated as not in check", () => {
    expect(isHecInCheck(null)).toBe(false);
    expect(classifyScenario(false, true)).toBe(3);
    expect(classifyScenario(false, false)).toBe(4);
  });

  it("equal measurements: not losing", () => {
    const losing = isLosing(
      { totalInches: "100.0", weight: "165.0" },
      { totalInches: "100.0", weight: "165.0" },
    );
    expect(losing).toBe(false);
  });

  it("coach alert threshold: exactly 3 consecutive non-ideal weeks", () => {
    const scenarios = [2, 3, 4, 1, 1];
    expect(countConsecutiveNonIdealWeeks(scenarios)).toBe(3);
  });

  it("coach alert threshold: 2 consecutive (below threshold)", () => {
    const scenarios = [2, 3, 1, 1];
    expect(countConsecutiveNonIdealWeeks(scenarios)).toBe(2);
  });
});
