/**
 * @vitest-environment jsdom
 */
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { NotificationPreferences } from "../notification-preferences";

afterEach(() => {
  cleanup();
});

const defaultProps = {
  emailReminders: true,
  reminderDay: "0",
  reminderTime: "09:00",
  onSave: vi.fn().mockResolvedValue(undefined),
};

describe("NotificationPreferences", () => {
  it("renders the email reminders toggle", () => {
    render(<NotificationPreferences {...defaultProps} />);

    expect(screen.getAllByText("Email Reminders").length).toBeGreaterThanOrEqual(1);
    const toggles = screen.getAllByRole("switch");
    expect(toggles.length).toBeGreaterThanOrEqual(1);
  });

  it("shows toggle in checked state when emailReminders is true", () => {
    render(<NotificationPreferences {...defaultProps} emailReminders={true} />);

    const switches = screen.getAllByRole("switch");
    expect(switches[0]).toHaveAttribute("data-state", "checked");
  });

  it("shows toggle in unchecked state when emailReminders is false", () => {
    render(
      <NotificationPreferences {...defaultProps} emailReminders={false} />,
    );

    const switches = screen.getAllByRole("switch");
    expect(switches[0]).toHaveAttribute("data-state", "unchecked");
  });

  it("shows day/time selectors when email reminders are enabled", () => {
    render(<NotificationPreferences {...defaultProps} emailReminders={true} />);

    expect(screen.getAllByText("Reminder Day").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Reminder Time").length).toBeGreaterThanOrEqual(1);
  });

  it("hides day/time selectors when email reminders are disabled", () => {
    render(
      <NotificationPreferences {...defaultProps} emailReminders={false} />,
    );

    expect(screen.queryByText("Reminder Day")).not.toBeInTheDocument();
    expect(screen.queryByText("Reminder Time")).not.toBeInTheDocument();
  });

  it("renders description about weekly assessment reminders", () => {
    render(<NotificationPreferences {...defaultProps} />);

    expect(
      screen.getAllByText(/weekly assessment/i).length,
    ).toBeGreaterThanOrEqual(1);
  });

  it("renders description about email reminders purpose", () => {
    render(<NotificationPreferences {...defaultProps} />);

    expect(
      screen.getAllByText(/receive email reminders/i).length,
    ).toBeGreaterThanOrEqual(1);
  });
});
