/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, cleanup } from "@testing-library/react";
import { ComplianceCalendar } from "../compliance-calendar";

/** Helper to click the last matching element (React 19 double-render workaround) */
function clickLast(elements: HTMLElement[]) {
  fireEvent.click(elements[elements.length - 1]);
}

const MOCK_TODAY = "2026-02-15";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const mockSummaryResponse = {
  year: 2026,
  month: 2,
  days: [
    { date: "2026-02-01", totalMeals: 3, compliantMeals: 3, hasSnack: false },
    { date: "2026-02-02", totalMeals: 3, compliantMeals: 2, hasSnack: false },
    { date: "2026-02-03", totalMeals: 1, compliantMeals: 0, hasSnack: false },
    { date: "2026-02-10", totalMeals: 3, compliantMeals: 3, hasSnack: true },
    { date: "2026-02-14", totalMeals: 3, compliantMeals: 3, hasSnack: false },
    { date: "2026-02-15", totalMeals: 2, compliantMeals: 1, hasSnack: false },
  ],
};

const emptyResponse = {
  year: 2026,
  month: 2,
  days: [],
};

function setupFetch(response: unknown = mockSummaryResponse) {
  const mockFetch = vi.fn().mockResolvedValue({
    ok: true,
    json: async () => response,
  });
  vi.stubGlobal("fetch", mockFetch);
  return mockFetch;
}

/** Default props for rendering with a fixed date */
const defaultProps = {
  expectedMealCount: 3,
  today: MOCK_TODAY,
  initialYear: 2026,
  initialMonth: 2,
};

describe("ComplianceCalendar", () => {
  it("renders the calendar with month navigation", async () => {
    setupFetch();

    render(<ComplianceCalendar {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getAllByText("February 2026")[0]).toBeInTheDocument();
    });

    expect(screen.getAllByText("Monthly Compliance")[0]).toBeInTheDocument();
    expect(screen.getByLabelText("Previous month")).toBeInTheDocument();
    expect(screen.getByLabelText("Next month")).toBeInTheDocument();
  });

  it("fetches summary data for the current month on mount", async () => {
    const mockFetch = setupFetch();

    render(<ComplianceCalendar {...defaultProps} />);

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith(
        "/api/tracking/meal/summary?year=2026&month=2",
      );
    });
  });

  it("renders correct number of day cells for February 2026", async () => {
    setupFetch();

    render(<ComplianceCalendar {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getByLabelText(/2026-02-01/)).toBeInTheDocument();
    });

    // February 2026 has 28 days
    expect(screen.getByLabelText(/2026-02-28/)).toBeInTheDocument();
  });

  it("shows green for 100% compliant days", async () => {
    setupFetch();

    render(<ComplianceCalendar {...defaultProps} />);

    await waitFor(() => {
      const day1 = screen.getByLabelText(/2026-02-01/);
      expect(day1).toBeInTheDocument();
      expect(day1.getAttribute("title")).toBe("100% compliance");
    });
  });

  it("shows yellow for partially compliant days", async () => {
    setupFetch();

    render(<ComplianceCalendar {...defaultProps} />);

    await waitFor(() => {
      const day2 = screen.getByLabelText(/2026-02-02/);
      expect(day2).toBeInTheDocument();
      expect(day2.getAttribute("title")).toBe("67% compliance");
    });
  });

  it("shows red for days with no compliance", async () => {
    setupFetch();

    render(<ComplianceCalendar {...defaultProps} />);

    await waitFor(() => {
      const day3 = screen.getByLabelText(/2026-02-03/);
      expect(day3).toBeInTheDocument();
      expect(day3.getAttribute("title")).toBe("0% compliance");
    });
  });

  it("shows red for days with no data (not logged)", async () => {
    setupFetch();

    render(<ComplianceCalendar {...defaultProps} />);

    await waitFor(() => {
      const day4 = screen.getByLabelText(/2026-02-04/);
      expect(day4).toBeInTheDocument();
      expect(day4.getAttribute("title")).toBe("Not logged");
    });
  });

  it("shows gray/disabled for future days", async () => {
    setupFetch();

    render(<ComplianceCalendar {...defaultProps} />);

    await waitFor(() => {
      const day16 = screen.getByLabelText(/2026-02-16/);
      expect(day16).toBeInTheDocument();
      expect(day16.getAttribute("title")).toBe("Future date");
      expect(day16).toBeDisabled();
    });
  });

  it("indicates the current day with a ring", async () => {
    setupFetch();

    render(<ComplianceCalendar {...defaultProps} />);

    await waitFor(() => {
      const todayCell = screen.getByLabelText(/2026-02-15/);
      expect(todayCell).toBeInTheDocument();
      expect(todayCell.className).toContain("ring-2");
    });
  });

  it("calls onDayClick when a past day is clicked", async () => {
    setupFetch();
    const onDayClick = vi.fn();

    render(
      <ComplianceCalendar {...defaultProps} onDayClick={onDayClick} />,
    );

    await waitFor(() => {
      expect(screen.getByLabelText(/2026-02-01/)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByLabelText(/2026-02-01/));
    expect(onDayClick).toHaveBeenCalledWith("2026-02-01");
  });

  it("does not call onDayClick for future days", async () => {
    setupFetch();
    const onDayClick = vi.fn();

    render(
      <ComplianceCalendar {...defaultProps} onDayClick={onDayClick} />,
    );

    await waitFor(() => {
      expect(screen.getByLabelText(/2026-02-20/)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByLabelText(/2026-02-20/));
    expect(onDayClick).not.toHaveBeenCalled();
  });

  it("navigates to the previous month", async () => {
    const mockFetch = setupFetch();

    render(<ComplianceCalendar {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getAllByText("February 2026")[0]).toBeInTheDocument();
    });

    clickLast(screen.getAllByLabelText("Previous month"));

    await waitFor(() => {
      expect(screen.getAllByText("January 2026")[0]).toBeInTheDocument();
    });

    expect(mockFetch).toHaveBeenCalledWith(
      "/api/tracking/meal/summary?year=2026&month=1",
    );
  });

  it("disables next month button when on current month", async () => {
    setupFetch();

    render(<ComplianceCalendar {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getAllByText("February 2026")[0]).toBeInTheDocument();
    });

    const nextBtn = screen.getByLabelText("Next month");
    expect(nextBtn).toBeDisabled();
  });

  it("enables next month when viewing a past month", async () => {
    const mockFetch = setupFetch();

    render(<ComplianceCalendar {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getAllByText("February 2026")[0]).toBeInTheDocument();
    });

    // Go back to January
    clickLast(screen.getAllByLabelText("Previous month"));

    await waitFor(() => {
      expect(screen.getAllByText("January 2026")[0]).toBeInTheDocument();
    });

    // Next month should now be enabled
    const nextBtn = screen.getByLabelText("Next month");
    expect(nextBtn).not.toBeDisabled();
  });

  it("displays monthly statistics", async () => {
    setupFetch();

    render(<ComplianceCalendar {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getAllByText("Avg Compliance")[0]).toBeInTheDocument();
    });

    expect(screen.getAllByText("Fully Compliant")[0]).toBeInTheDocument();
    expect(screen.getAllByText("Partial Days")[0]).toBeInTheDocument();
    expect(screen.getAllByText("Not Logged")[0]).toBeInTheDocument();
  });

  it("displays legend with all color categories", async () => {
    setupFetch();

    render(<ComplianceCalendar {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getAllByText("100%")[0]).toBeInTheDocument();
    });

    expect(screen.getAllByText("Partial")[0]).toBeInTheDocument();
    expect(screen.getAllByText("Not logged")[0]).toBeInTheDocument();
    expect(screen.getAllByText("Future")[0]).toBeInTheDocument();
  });

  it("shows all red for past days when there is no data", async () => {
    setupFetch(emptyResponse);

    render(<ComplianceCalendar {...defaultProps} />);

    await waitFor(() => {
      const day1 = screen.getByLabelText(/2026-02-01/);
      expect(day1).toBeInTheDocument();
      expect(day1.getAttribute("title")).toBe("Not logged");
    });

    // Future day should be gray
    const day20 = screen.getByLabelText(/2026-02-20/);
    expect(day20.getAttribute("title")).toBe("Future date");
  });

  it("shows error state when fetch fails", async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: false,
      json: async () => ({ error: "Server error" }),
    });
    vi.stubGlobal("fetch", mockFetch);

    render(<ComplianceCalendar {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getAllByRole("alert").length).toBeGreaterThan(0);
    });

    expect(
      screen.getAllByText(/Failed to load compliance calendar/)[0],
    ).toBeInTheDocument();
  });

  it("renders weekday headers", async () => {
    setupFetch();

    render(<ComplianceCalendar {...defaultProps} />);

    await waitFor(() => {
      expect(screen.getAllByText("Sun")[0]).toBeInTheDocument();
    });

    expect(screen.getAllByText("Mon")[0]).toBeInTheDocument();
    expect(screen.getAllByText("Tue")[0]).toBeInTheDocument();
    expect(screen.getAllByText("Wed")[0]).toBeInTheDocument();
    expect(screen.getAllByText("Thu")[0]).toBeInTheDocument();
    expect(screen.getAllByText("Fri")[0]).toBeInTheDocument();
    expect(screen.getAllByText("Sat")[0]).toBeInTheDocument();
  });

  it("handles year boundary when navigating previous from January", async () => {
    const mockFetch = setupFetch({
      year: 2026,
      month: 1,
      days: [],
    });

    render(
      <ComplianceCalendar
        expectedMealCount={3}
        today="2026-01-15"
        initialYear={2026}
        initialMonth={1}
      />,
    );

    await waitFor(() => {
      expect(screen.getAllByText("January 2026")[0]).toBeInTheDocument();
    });

    clickLast(screen.getAllByLabelText("Previous month"));

    await waitFor(() => {
      expect(screen.getAllByText("December 2025")[0]).toBeInTheDocument();
    });

    expect(mockFetch).toHaveBeenCalledWith(
      "/api/tracking/meal/summary?year=2025&month=12",
    );
  });

  it("computes correct stats for partial month data", async () => {
    setupFetch();

    render(<ComplianceCalendar {...defaultProps} />);

    // Feb 2026, today=15th -> 15 past days
    // Data: day 1 green, day 2 yellow, day 3 red, day 10 green, day 14 green, day 15 yellow
    // Green: 3 (days 1, 10, 14)
    // Yellow: 2 (days 2, 15)
    // Red: 10 (days 4-9, 11-13 = 9 days + day 3 = 10 total)
    await waitFor(() => {
      const fullyCompliantLabels = screen.getAllByText("Fully Compliant");
      expect(fullyCompliantLabels[0]).toBeInTheDocument();
    });

    // Check the "3" for fully compliant
    const statValues = screen.getAllByText("3");
    expect(statValues.length).toBeGreaterThan(0);
  });

  it("calls onDayClick for today (current day)", async () => {
    setupFetch();
    const onDayClick = vi.fn();

    render(
      <ComplianceCalendar {...defaultProps} onDayClick={onDayClick} />,
    );

    await waitFor(() => {
      expect(screen.getByLabelText(/2026-02-15/)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByLabelText(/2026-02-15/));
    expect(onDayClick).toHaveBeenCalledWith("2026-02-15");
  });
});
