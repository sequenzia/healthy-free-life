import { describe, expect, it } from "vitest";

import {
  getModificationSteps,
  getAllModificationSteps,
  getModificationStepById,
} from "../modification-steps";

describe("getModificationSteps", () => {
  it("returns steps for scenario 1 in order", () => {
    const steps = getModificationSteps(1);
    expect(steps.length).toBeGreaterThan(0);
    expect(steps.every((s) => s.scenario === 1)).toBe(true);
    for (let i = 1; i < steps.length; i++) {
      expect(steps[i].order).toBeGreaterThan(steps[i - 1].order);
    }
  });

  it("returns steps for scenario 2 in order", () => {
    const steps = getModificationSteps(2);
    expect(steps.length).toBeGreaterThan(0);
    expect(steps.every((s) => s.scenario === 2)).toBe(true);
    for (let i = 1; i < steps.length; i++) {
      expect(steps[i].order).toBeGreaterThan(steps[i - 1].order);
    }
  });

  it("returns steps for scenario 3 in order", () => {
    const steps = getModificationSteps(3);
    expect(steps.length).toBeGreaterThan(0);
    expect(steps.every((s) => s.scenario === 3)).toBe(true);
    for (let i = 1; i < steps.length; i++) {
      expect(steps[i].order).toBeGreaterThan(steps[i - 1].order);
    }
  });

  it("returns steps for scenario 4 in order", () => {
    const steps = getModificationSteps(4);
    expect(steps.length).toBeGreaterThan(0);
    expect(steps.every((s) => s.scenario === 4)).toBe(true);
    for (let i = 1; i < steps.length; i++) {
      expect(steps[i].order).toBeGreaterThan(steps[i - 1].order);
    }
  });

  it("each step has required fields", () => {
    for (const scenario of [1, 2, 3, 4] as const) {
      const steps = getModificationSteps(scenario);
      for (const step of steps) {
        expect(step.id).toBeTruthy();
        expect(step.title).toBeTruthy();
        expect(step.description).toBeTruthy();
        expect(step.scenario).toBe(scenario);
        expect(step.order).toBeGreaterThan(0);
      }
    }
  });

  it("step IDs are unique across all scenarios", () => {
    const allSteps = getAllModificationSteps();
    const ids = allSteps.map((s) => s.id);
    const uniqueIds = new Set(ids);
    expect(uniqueIds.size).toBe(ids.length);
  });

  it("step IDs follow naming convention (scenario prefix)", () => {
    const allSteps = getAllModificationSteps();
    for (const step of allSteps) {
      expect(step.id).toMatch(/^s\d+-step-\d+$/);
      expect(step.id.startsWith(`s${step.scenario}-`)).toBe(true);
    }
  });
});

describe("getAllModificationSteps", () => {
  it("returns steps for all 4 scenarios", () => {
    const allSteps = getAllModificationSteps();
    const scenarios = new Set(allSteps.map((s) => s.scenario));
    expect(scenarios.size).toBe(4);
    expect(scenarios).toContain(1);
    expect(scenarios).toContain(2);
    expect(scenarios).toContain(3);
    expect(scenarios).toContain(4);
  });

  it("returns steps sorted by scenario then order", () => {
    const allSteps = getAllModificationSteps();
    for (let i = 1; i < allSteps.length; i++) {
      const prev = allSteps[i - 1];
      const curr = allSteps[i];
      if (prev.scenario === curr.scenario) {
        expect(curr.order).toBeGreaterThan(prev.order);
      } else {
        expect(curr.scenario).toBeGreaterThan(prev.scenario);
      }
    }
  });
});

describe("getModificationStepById", () => {
  it("returns the correct step for a valid ID", () => {
    const step = getModificationStepById("s1-step-1");
    expect(step).toBeDefined();
    expect(step!.scenario).toBe(1);
    expect(step!.order).toBe(1);
    expect(step!.title).toBeTruthy();
  });

  it("returns undefined for unknown ID", () => {
    expect(getModificationStepById("nonexistent")).toBeUndefined();
    expect(getModificationStepById("")).toBeUndefined();
  });

  it("finds steps from different scenarios", () => {
    expect(getModificationStepById("s2-step-1")?.scenario).toBe(2);
    expect(getModificationStepById("s3-step-1")?.scenario).toBe(3);
    expect(getModificationStepById("s4-step-1")?.scenario).toBe(4);
  });
});
