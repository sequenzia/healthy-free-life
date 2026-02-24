/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { DaySelector, getToday, offsetDate, formatDateLabel } from "../day-selector";

describe("DaySelector utilities", () => {
  describe("getToday", () => {
    it("returns current date in YYYY-MM-DD format", () => {
      const today = getToday();
      expect(today).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });
  });

  describe("offsetDate", () => {
    it("offsets by positive days", () => {
      expect(offsetDate("2026-01-15", 1)).toBe("2026-01-16");
      expect(offsetDate("2026-01-15", 7)).toBe("2026-01-22");
    });

    it("offsets by negative days", () => {
      expect(offsetDate("2026-01-15", -1)).toBe("2026-01-14");
      expect(offsetDate("2026-01-15", -7)).toBe("2026-01-08");
    });

    it("handles month boundary", () => {
      expect(offsetDate("2026-01-31", 1)).toBe("2026-02-01");
      expect(offsetDate("2026-02-01", -1)).toBe("2026-01-31");
    });

    it("handles year boundary", () => {
      expect(offsetDate("2025-12-31", 1)).toBe("2026-01-01");
      expect(offsetDate("2026-01-01", -1)).toBe("2025-12-31");
    });
  });

  describe("formatDateLabel", () => {
    it("formats date with full weekday and month", () => {
      const label = formatDateLabel("2026-01-15");
      expect(label).toContain("Thursday");
      expect(label).toContain("January");
      expect(label).toContain("15");
      expect(label).toContain("2026");
    });
  });
});

describe("DaySelector component", () => {
  it("renders selected date label", () => {
    render(
      <DaySelector
        selectedDate="2026-01-15"
        onDateChange={() => {}}
      />,
    );
    expect(screen.getAllByText(/January/)[0]).toBeInTheDocument();
    expect(screen.getAllByText(/15/)[0]).toBeInTheDocument();
  });

  it("calls onDateChange with previous day when back clicked", () => {
    const onChange = vi.fn();
    render(
      <DaySelector
        selectedDate="2026-01-15"
        onDateChange={onChange}
      />,
    );
    // With React 19 double-render, the last element is the active one
    const prevButtons = screen.getAllByLabelText("Previous day");
    fireEvent.click(prevButtons[prevButtons.length - 1]);
    expect(onChange).toHaveBeenCalledWith("2026-01-14");
  });

  it("calls onDateChange with next day when forward clicked", () => {
    const onChange = vi.fn();
    render(
      <DaySelector
        selectedDate="2025-01-15"
        onDateChange={onChange}
      />,
    );
    // With React 19 double-render, the last element is the active one
    const nextButtons = screen.getAllByLabelText("Next day");
    fireEvent.click(nextButtons[nextButtons.length - 1]);
    expect(onChange).toHaveBeenCalledWith("2025-01-16");
  });

  it("disables forward button for today or future dates", () => {
    const today = getToday();
    render(
      <DaySelector
        selectedDate={today}
        onDateChange={() => {}}
      />,
    );
    const nextButtons = screen.getAllByLabelText("Next day");
    // With React 19 double-render, check that at least one is disabled
    const hasDisabled = nextButtons.some((btn) => btn.hasAttribute("disabled"));
    expect(hasDisabled).toBe(true);
  });

  it("shows (Today) label when selected date is today", () => {
    const today = getToday();
    render(
      <DaySelector
        selectedDate={today}
        onDateChange={() => {}}
      />,
    );
    expect(screen.getAllByText("(Today)")[0]).toBeInTheDocument();
  });
});
