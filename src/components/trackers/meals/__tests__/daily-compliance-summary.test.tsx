/**
 * @vitest-environment jsdom
 */
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { DailyComplianceSummary } from "../daily-compliance-summary";

describe("DailyComplianceSummary", () => {
  it("renders 0% compliance when no meals are logged", () => {
    render(
      <DailyComplianceSummary
        plan="3_2_1"
        meals={[]}
        totalExpectedMeals={3}
      />,
    );
    expect(screen.getAllByText("0%")[0]).toBeInTheDocument();
    expect(screen.getAllByText("Compliance")[0]).toBeInTheDocument();
    expect(screen.getAllByText("Meals Logged")[0]).toBeInTheDocument();
  });

  it("renders 100% compliance when all expected meals are logged", () => {
    const meals = [
      { mealSlot: 1, protein: true, greens: true, fats: true, starch: true, hecHunger: 7, hecEnergy: 8, hecCravings: 6 },
      { mealSlot: 2, protein: true, greens: true, fats: true, starch: true, hecHunger: 5, hecEnergy: 6, hecCravings: 7 },
      { mealSlot: 3, protein: true, greens: true, fats: false, starch: false, hecHunger: null, hecEnergy: null, hecCravings: null },
    ];
    render(
      <DailyComplianceSummary
        plan="3_2_1"
        meals={meals}
        totalExpectedMeals={3}
      />,
    );
    expect(screen.getAllByText("100%")[0]).toBeInTheDocument();
  });

  it("renders partial compliance for incomplete logging", () => {
    const meals = [
      { mealSlot: 1, protein: true, greens: true, fats: true, starch: true, hecHunger: null, hecEnergy: null, hecCravings: null },
    ];
    render(
      <DailyComplianceSummary
        plan="3_2_1"
        meals={meals}
        totalExpectedMeals={3}
      />,
    );
    expect(screen.getAllByText("33%")[0]).toBeInTheDocument();
  });

  it("displays plan label for 3:2:1", () => {
    render(
      <DailyComplianceSummary
        plan="3_2_1"
        meals={[]}
        totalExpectedMeals={3}
      />,
    );
    expect(screen.getAllByText("3:2:1 Standard")[0]).toBeInTheDocument();
  });

  it("displays plan label for 4:2:2", () => {
    render(
      <DailyComplianceSummary
        plan="4_2_2"
        meals={[]}
        totalExpectedMeals={4}
      />,
    );
    expect(screen.getAllByText("4:2:2 Exerciser")[0]).toBeInTheDocument();
  });

  it("displays plan label for 3:3", () => {
    render(
      <DailyComplianceSummary
        plan="3_3"
        meals={[]}
        totalExpectedMeals={3}
      />,
    );
    expect(screen.getAllByText("3:3 Maintenance")[0]).toBeInTheDocument();
  });

  it("calculates average HEC for meals with HEC scores", () => {
    const meals = [
      { mealSlot: 1, protein: true, greens: true, fats: true, starch: true, hecHunger: 7, hecEnergy: 8, hecCravings: 6 },
      { mealSlot: 2, protein: true, greens: true, fats: false, starch: false, hecHunger: 5, hecEnergy: 6, hecCravings: 7 },
    ];
    render(
      <DailyComplianceSummary
        plan="3_2_1"
        meals={meals}
        totalExpectedMeals={3}
      />,
    );
    // Meal 1: 7+8+6=21, Meal 2: 5+6+7=18, avg = (21+18)/2 = 20 (rounded)
    expect(screen.getAllByText("20/30")[0]).toBeInTheDocument();
    expect(screen.getAllByText("Avg HEC")[0]).toBeInTheDocument();
  });

  it("shows -- for avg HEC when no HEC scores", () => {
    const meals = [
      { mealSlot: 1, protein: true, greens: true, fats: true, starch: true, hecHunger: null, hecEnergy: null, hecCravings: null },
    ];
    render(
      <DailyComplianceSummary
        plan="3_2_1"
        meals={meals}
        totalExpectedMeals={3}
      />,
    );
    expect(screen.getAllByText("--")[0]).toBeInTheDocument();
  });

  it("excludes snacks (slot 5) from compliance calculation", () => {
    const meals = [
      { mealSlot: 1, protein: true, greens: true, fats: true, starch: true, hecHunger: null, hecEnergy: null, hecCravings: null },
      { mealSlot: 5, protein: true, greens: false, fats: false, starch: false, hecHunger: null, hecEnergy: null, hecCravings: null },
    ];
    render(
      <DailyComplianceSummary
        plan="3_2_1"
        meals={meals}
        totalExpectedMeals={3}
      />,
    );
    // Only 1 regular meal logged out of 3 expected
    expect(screen.getAllByText("33%")[0]).toBeInTheDocument();
  });
});
