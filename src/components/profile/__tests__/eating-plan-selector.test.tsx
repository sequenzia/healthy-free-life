/**
 * @vitest-environment jsdom
 */
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { EatingPlanSelector } from "../eating-plan-selector";

afterEach(() => {
  cleanup();
});

const defaultProps = {
  currentPlan: "3_2_1" as const,
  onPlanChange: vi.fn().mockResolvedValue(undefined),
};

describe("EatingPlanSelector", () => {
  it("renders all three eating plan options", () => {
    render(<EatingPlanSelector {...defaultProps} />);

    expect(screen.getAllByText("3:2:1 (Standard)").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("4:2:2 (Exerciser)").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("3:3 (Weight Maintenance)").length).toBeGreaterThanOrEqual(1);
  });

  it("shows descriptions for each plan", () => {
    render(<EatingPlanSelector {...defaultProps} />);

    expect(
      screen.getAllByText(/2 meals with protein, greens, fats, and starch/).length,
    ).toBeGreaterThanOrEqual(1);
    expect(
      screen.getAllByText(/2 meals with protein and greens only/).length,
    ).toBeGreaterThanOrEqual(1);
    expect(
      screen.getAllByText(/All 3 meals include protein/).length,
    ).toBeGreaterThanOrEqual(1);
  });

  it("has the correct current plan selected", () => {
    render(<EatingPlanSelector {...defaultProps} currentPlan="3_2_1" />);

    const radios = screen.getAllByRole("radio");
    const standardRadio = radios.find((r) => r.getAttribute("value") === "3_2_1");
    expect(standardRadio).toBeDefined();
    expect(standardRadio).toHaveAttribute("aria-checked", "true");
  });

  it("has 4:2:2 selected when passed as current plan", () => {
    render(<EatingPlanSelector {...defaultProps} currentPlan="4_2_2" />);

    const radios = screen.getAllByRole("radio");
    const exerciserRadio = radios.find((r) => r.getAttribute("value") === "4_2_2");
    const standardRadio = radios.find((r) => r.getAttribute("value") === "3_2_1");
    expect(exerciserRadio).toHaveAttribute("aria-checked", "true");
    expect(standardRadio).toHaveAttribute("aria-checked", "false");
  });

  it("has 3:3 selected when passed as current plan", () => {
    render(<EatingPlanSelector {...defaultProps} currentPlan="3_3" />);

    const radios = screen.getAllByRole("radio");
    const maintenanceRadio = radios.find((r) => r.getAttribute("value") === "3_3");
    expect(maintenanceRadio).toHaveAttribute("aria-checked", "true");
  });

  it("renders three radio buttons", () => {
    render(<EatingPlanSelector {...defaultProps} />);

    const radios = screen.getAllByRole("radio");
    expect(radios.length).toBeGreaterThanOrEqual(3);
  });

  it("mentions historical data preservation in the description", () => {
    render(<EatingPlanSelector {...defaultProps} />);

    expect(
      screen.getAllByText(/historical data is preserved/i).length,
    ).toBeGreaterThanOrEqual(1);
  });

  it("mentions immediate effect for future tracking", () => {
    render(<EatingPlanSelector {...defaultProps} />);

    expect(
      screen.getAllByText(/take effect immediately/i).length,
    ).toBeGreaterThanOrEqual(1);
  });
});
