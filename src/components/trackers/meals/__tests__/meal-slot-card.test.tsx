/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MealSlotCard } from "../meal-slot-card";

// Radix UI Slider uses ResizeObserver which jsdom doesn't provide
beforeAll(() => {
  global.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

/** Helper to click the last matching element (React 19 double-render workaround) */
function clickLast(elements: HTMLElement[]) {
  fireEvent.click(elements[elements.length - 1]);
}

describe("MealSlotCard", () => {
  let mockFetch: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        id: "new-meal-id",
        date: "2026-01-15",
        meal_slot: 1,
        protein: true,
        greens: false,
        fats: false,
        starch: false,
      }),
    });
    vi.stubGlobal("fetch", mockFetch);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const defaultPattern = { protein: true, greens: true, fats: true, starch: true };
  const abOnlyPattern = { protein: true, greens: true, fats: false, starch: false };

  it("renders ABCD checkboxes", () => {
    render(
      <MealSlotCard
        date="2026-01-15"
        mealSlot={1}
        label="Meal 1"
        pattern={defaultPattern}
        isDetailed={false}
        onSaved={() => {}}
      />,
    );

    expect(screen.getAllByText("Protein")[0]).toBeInTheDocument();
    expect(screen.getAllByText("Greens")[0]).toBeInTheDocument();
    expect(screen.getAllByText("Fats")[0]).toBeInTheDocument();
    expect(screen.getAllByText("Starch")[0]).toBeInTheDocument();
  });

  it("renders pattern badge", () => {
    render(
      <MealSlotCard
        date="2026-01-15"
        mealSlot={1}
        label="Meal 1"
        pattern={defaultPattern}
        isDetailed={false}
        onSaved={() => {}}
      />,
    );

    expect(screen.getAllByText("A+B+C+D")[0]).toBeInTheDocument();
  });

  it("renders A+B pattern badge for partial plan", () => {
    render(
      <MealSlotCard
        date="2026-01-15"
        mealSlot={3}
        label="Meal 3"
        pattern={abOnlyPattern}
        isDetailed={false}
        onSaved={() => {}}
      />,
    );

    expect(screen.getAllByText("A+B")[0]).toBeInTheDocument();
  });

  it("shows save button when checkbox is changed", () => {
    render(
      <MealSlotCard
        date="2026-01-15"
        mealSlot={1}
        label="Meal 1"
        pattern={defaultPattern}
        isDetailed={false}
        onSaved={() => {}}
      />,
    );

    // Click a checkbox - use last element for React 19 double-render
    clickLast(screen.getAllByLabelText("Protein for Meal 1"));

    // Save button should appear
    expect(screen.getAllByText("Save")[0]).toBeInTheDocument();
  });

  it("shows notes field only in detailed mode", () => {
    const { rerender } = render(
      <MealSlotCard
        date="2026-01-15"
        mealSlot={1}
        label="Meal 1"
        pattern={defaultPattern}
        isDetailed={false}
        onSaved={() => {}}
      />,
    );

    expect(screen.queryByText("Notes")).not.toBeInTheDocument();

    rerender(
      <MealSlotCard
        date="2026-01-15"
        mealSlot={1}
        label="Meal 1"
        pattern={defaultPattern}
        isDetailed={true}
        onSaved={() => {}}
      />,
    );

    expect(screen.getAllByText("Notes")[0]).toBeInTheDocument();
  });

  it("shows partial badge when not all required components are checked", () => {
    render(
      <MealSlotCard
        date="2026-01-15"
        mealSlot={1}
        label="Meal 1"
        pattern={defaultPattern}
        initialData={{
          protein: true,
          greens: true,
          fats: false,
          starch: false,
          hecHunger: 7,
          hecEnergy: 8,
          hecCravings: 6,
          notes: "Test notes",
        }}
        isDetailed={false}
        onSaved={() => {}}
      />,
    );

    expect(screen.getAllByText("Partial")[0]).toBeInTheDocument();
  });

  it("shows compliant badge when all required components are checked", () => {
    render(
      <MealSlotCard
        date="2026-01-15"
        mealSlot={1}
        label="Meal 1"
        pattern={defaultPattern}
        initialData={{
          protein: true,
          greens: true,
          fats: true,
          starch: true,
          hecHunger: null,
          hecEnergy: null,
          hecCravings: null,
          notes: null,
        }}
        isDetailed={false}
        onSaved={() => {}}
      />,
    );

    expect(screen.getAllByText("Compliant")[0]).toBeInTheDocument();
  });

  it("calls API on save", async () => {
    const onSaved = vi.fn();
    render(
      <MealSlotCard
        date="2026-01-15"
        mealSlot={1}
        label="Meal 1"
        pattern={defaultPattern}
        isDetailed={false}
        onSaved={onSaved}
      />,
    );

    // Click protein checkbox - last element is the active one
    clickLast(screen.getAllByLabelText("Protein for Meal 1"));

    // Click save - last element is the active one
    clickLast(screen.getAllByText("Save"));

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith("/api/tracking/meal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: expect.stringContaining('"protein":true'),
      });
    });

    await waitFor(() => {
      expect(onSaved).toHaveBeenCalled();
    });
  });

  it("shows HEC toggle when food is checked (via initial data)", () => {
    render(
      <MealSlotCard
        date="2026-01-15"
        mealSlot={1}
        label="Meal 1"
        pattern={defaultPattern}
        initialData={{
          protein: true,
          greens: false,
          fats: false,
          starch: false,
          hecHunger: null,
          hecEnergy: null,
          hecCravings: null,
          notes: null,
        }}
        isDetailed={false}
        onSaved={() => {}}
      />,
    );

    expect(screen.getAllByText("Add post-meal HEC check")[0]).toBeInTheDocument();
  });

  it("shows HEC sliders when HEC toggle is clicked", () => {
    render(
      <MealSlotCard
        date="2026-01-15"
        mealSlot={1}
        label="Meal 1"
        pattern={defaultPattern}
        initialData={{
          protein: true,
          greens: true,
          fats: true,
          starch: true,
          hecHunger: null,
          hecEnergy: null,
          hecCravings: null,
          notes: null,
        }}
        isDetailed={false}
        onSaved={() => {}}
      />,
    );

    // Click the HEC toggle - last element is the active one
    clickLast(screen.getAllByText("Add post-meal HEC check"));

    // Should show HEC total
    expect(screen.getAllByText("HEC Total: 15/30")[0]).toBeInTheDocument();
  });

  it("renders all four checkboxes for A+B pattern", () => {
    render(
      <MealSlotCard
        date="2026-01-15"
        mealSlot={3}
        label="Meal 3"
        pattern={abOnlyPattern}
        isDetailed={false}
        onSaved={() => {}}
      />,
    );

    expect(screen.getAllByText("A+B")[0]).toBeInTheDocument();
    expect(screen.getAllByText("Protein")[0]).toBeInTheDocument();
    expect(screen.getAllByText("Greens")[0]).toBeInTheDocument();
    expect(screen.getAllByText("Fats")[0]).toBeInTheDocument();
    expect(screen.getAllByText("Starch")[0]).toBeInTheDocument();
  });

  it("shows error when API call fails", async () => {
    mockFetch.mockResolvedValue({
      ok: false,
      json: async () => ({ error: "Server error" }),
    });

    render(
      <MealSlotCard
        date="2026-01-15"
        mealSlot={1}
        label="Meal 1"
        pattern={defaultPattern}
        isDetailed={false}
        onSaved={() => {}}
      />,
    );

    // Click protein checkbox - last element is the active one
    clickLast(screen.getAllByLabelText("Protein for Meal 1"));

    // Click save - last element is the active one
    clickLast(screen.getAllByText("Save"));

    await waitFor(
      () => {
        expect(screen.getAllByRole("alert").length).toBeGreaterThan(0);
      },
      { timeout: 15000 },
    );
  });
});
