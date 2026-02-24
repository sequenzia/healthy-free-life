/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, cleanup } from "@testing-library/react";
import { MealTrackerView } from "../meal-tracker-view";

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

const mockMealsResponse = {
  date: "2026-01-15",
  meals: [
    {
      id: "meal-1",
      date: "2026-01-15",
      meal_slot: 1,
      protein: true,
      greens: true,
      fats: true,
      starch: true,
      hec_hunger: 7,
      hec_energy: 8,
      hec_cravings: 6,
      notes: "Good meal",
      created_at: "2026-01-15T12:00:00Z",
    },
    {
      id: "meal-2",
      date: "2026-01-15",
      meal_slot: 2,
      protein: true,
      greens: true,
      fats: false,
      starch: false,
      hec_hunger: null,
      hec_energy: null,
      hec_cravings: null,
      notes: null,
      created_at: "2026-01-15T18:00:00Z",
    },
  ],
};

describe("MealTrackerView", () => {
  let mockFetch: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockMealsResponse,
    });
    vi.stubGlobal("fetch", mockFetch);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("renders meal tracker with correct number of slots for 3:2:1 plan", async () => {
    render(<MealTrackerView eatingPlan="3_2_1" />);

    await waitFor(() => {
      expect(screen.getAllByText("Meal 1")[0]).toBeInTheDocument();
    });

    expect(screen.getAllByText("Meal 2")[0]).toBeInTheDocument();
    expect(screen.getAllByText("Meal 3")[0]).toBeInTheDocument();
    // 3:2:1 should not have Meal 4 -- queryAllByText returns empty array
    expect(screen.queryAllByText("Meal 4")).toHaveLength(0);
  });

  it("renders 4 meal slots for 4:2:2 plan", async () => {
    render(<MealTrackerView eatingPlan="4_2_2" />);

    await waitFor(() => {
      expect(screen.getAllByText("Meal 1")[0]).toBeInTheDocument();
    });

    expect(screen.getAllByText("Meal 2")[0]).toBeInTheDocument();
    expect(screen.getAllByText("Meal 3")[0]).toBeInTheDocument();
    expect(screen.getAllByText("Meal 4")[0]).toBeInTheDocument();
  });

  it("renders 3 meal slots for 3:3 plan", async () => {
    render(<MealTrackerView eatingPlan="3_3" />);

    await waitFor(() => {
      expect(screen.getAllByText("Meal 1")[0]).toBeInTheDocument();
    });

    expect(screen.getAllByText("Meal 2")[0]).toBeInTheDocument();
    expect(screen.getAllByText("Meal 3")[0]).toBeInTheDocument();
    // 3:3 should not have Meal 4
    expect(screen.queryAllByText("Meal 4")).toHaveLength(0);
  });

  it("fetches meals on mount", async () => {
    render(<MealTrackerView eatingPlan="3_2_1" />);

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith(
        expect.stringContaining("/api/tracking/meal?date="),
      );
    });
  });

  it("shows daily compliance summary after loading", async () => {
    render(<MealTrackerView eatingPlan="3_2_1" />);

    await waitFor(() => {
      expect(screen.getAllByText("Daily Summary")[0]).toBeInTheDocument();
    });

    expect(screen.getAllByText("Compliance")[0]).toBeInTheDocument();
    expect(screen.getAllByText("3:2:1 Standard")[0]).toBeInTheDocument();
  });

  it("toggles between quick and detailed mode", async () => {
    render(<MealTrackerView eatingPlan="3_2_1" />);

    await waitFor(() => {
      expect(screen.getAllByText("Meal 1")[0]).toBeInTheDocument();
    });

    // Should start in quick mode (no Notes labels visible)
    expect(screen.queryAllByText("Notes")).toHaveLength(0);

    // Click to switch to detailed mode - use last element
    clickLast(screen.getAllByText("Detailed Mode"));

    // Now notes labels should be visible
    const notesLabels = screen.getAllByText("Notes");
    expect(notesLabels.length).toBeGreaterThan(0);

    // Click to switch back to quick mode
    clickLast(screen.getAllByText("Quick Mode"));

    // Notes should be hidden again
    expect(screen.queryAllByText("Notes")).toHaveLength(0);
  });

  it("shows error state when fetch fails", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      json: async () => ({ error: "Server error" }),
    });

    render(<MealTrackerView eatingPlan="3_2_1" />);

    await waitFor(() => {
      expect(screen.getAllByRole("alert").length).toBeGreaterThan(0);
    });

    expect(screen.getAllByText(/Failed to load meal data/)[0]).toBeInTheDocument();
  });

  it("re-fetches meals when date changes", async () => {
    render(<MealTrackerView eatingPlan="3_2_1" />);

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalled();
    });

    clickLast(screen.getAllByLabelText("Previous day"));

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledTimes(2);
    });
  });

  it("displays pattern badges for each meal slot", async () => {
    render(<MealTrackerView eatingPlan="3_2_1" />);

    await waitFor(() => {
      expect(screen.getAllByText("Meal 1")[0]).toBeInTheDocument();
    });

    // 3:2:1 plan: slots 1 and 2 are A+B+C+D, slot 3 is A+B
    const abcdBadges = screen.getAllByText("A+B+C+D");
    expect(abcdBadges.length).toBeGreaterThanOrEqual(2);

    const abBadges = screen.getAllByText("A+B");
    expect(abBadges.length).toBeGreaterThanOrEqual(1);
  });
});
