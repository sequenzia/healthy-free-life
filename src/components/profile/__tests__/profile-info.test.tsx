/**
 * @vitest-environment jsdom
 */
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ProfileInfo } from "../profile-info";

afterEach(() => {
  cleanup();
});

const defaultProps = {
  name: "Jane Smith",
  email: "jane@example.com",
  enrolledAt: "2026-01-15T12:00:00.000Z",
  status: "active",
  onNameSave: vi.fn().mockResolvedValue(undefined),
};

function getFirst(testId: string): HTMLElement {
  return screen.getAllByTestId(testId)[0];
}

describe("ProfileInfo", () => {
  it("renders user name and email", () => {
    render(<ProfileInfo {...defaultProps} />);

    expect(getFirst("profile-name")).toHaveTextContent("Jane Smith");
    expect(getFirst("profile-email")).toHaveTextContent("jane@example.com");
  });

  it("renders enrollment date", () => {
    render(<ProfileInfo {...defaultProps} />);

    const enrolledEl = getFirst("profile-enrolled-at");
    expect(enrolledEl.textContent).toMatch(/January 1[45], 2026/);
  });

  it("displays account status badge", () => {
    render(<ProfileInfo {...defaultProps} />);

    expect(getFirst("profile-status")).toHaveTextContent("Active");
  });

  it("shows Not enrolled when enrolledAt is null", () => {
    render(<ProfileInfo {...defaultProps} enrolledAt={null} />);

    expect(getFirst("profile-enrolled-at")).toHaveTextContent("Not enrolled");
  });

  it("shows email is not editable with an explanation", () => {
    render(<ProfileInfo {...defaultProps} />);

    expect(
      screen.getAllByText(/email address cannot be changed/i).length,
    ).toBeGreaterThanOrEqual(1);
  });

  it("enters edit mode when pencil icon is clicked", async () => {
    const user = userEvent.setup();
    render(<ProfileInfo {...defaultProps} />);

    const editButtons = screen.getAllByLabelText("Edit name");
    await user.click(editButtons[0]);

    const inputs = screen.getAllByRole("textbox");
    expect(inputs[0]).toHaveValue("Jane Smith");
  });

  it("saves name via onNameSave callback", async () => {
    const onNameSave = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();
    render(<ProfileInfo {...defaultProps} onNameSave={onNameSave} />);

    const editButtons = screen.getAllByLabelText("Edit name");
    await user.click(editButtons[0]);
    const inputs = screen.getAllByRole("textbox");
    await user.clear(inputs[0]);
    await user.type(inputs[0], "Jane Doe");
    const saveButtons = screen.getAllByLabelText("Save name");
    await user.click(saveButtons[0]);

    await waitFor(() => {
      expect(onNameSave).toHaveBeenCalledWith("Jane Doe");
    });
  });

  it("cancels editing when cancel button is clicked", async () => {
    const user = userEvent.setup();
    render(<ProfileInfo {...defaultProps} />);

    const editButtons = screen.getAllByLabelText("Edit name");
    await user.click(editButtons[0]);
    const inputs = screen.getAllByRole("textbox");
    await user.clear(inputs[0]);
    await user.type(inputs[0], "Changed Name");
    const cancelButtons = screen.getAllByLabelText("Cancel editing");
    await user.click(cancelButtons[0]);

    expect(getFirst("profile-name")).toHaveTextContent("Jane Smith");
  });

  it("shows validation error for empty name", async () => {
    const user = userEvent.setup();
    render(<ProfileInfo {...defaultProps} />);

    const editButtons = screen.getAllByLabelText("Edit name");
    await user.click(editButtons[0]);
    const inputs = screen.getAllByRole("textbox");
    await user.clear(inputs[0]);
    const saveButtons = screen.getAllByLabelText("Save name");
    await user.click(saveButtons[0]);

    expect(screen.getAllByText("Name is required").length).toBeGreaterThanOrEqual(1);
  });

  it("shows error when save fails", async () => {
    const onNameSave = vi.fn().mockRejectedValue(new Error("Save failed"));
    const user = userEvent.setup();
    render(<ProfileInfo {...defaultProps} onNameSave={onNameSave} />);

    const editButtons = screen.getAllByLabelText("Edit name");
    await user.click(editButtons[0]);
    const saveButtons = screen.getAllByLabelText("Save name");
    await user.click(saveButtons[0]);

    await waitFor(() => {
      expect(
        screen.getAllByText("Failed to save. Please try again.").length,
      ).toBeGreaterThanOrEqual(1);
    });
  });

  it("renders different status badges correctly", () => {
    const { unmount } = render(
      <ProfileInfo {...defaultProps} status="invited" />,
    );
    expect(screen.getAllByTestId("profile-status")[0]).toHaveTextContent("Invited");
    unmount();

    render(<ProfileInfo {...defaultProps} status="inactive" />);
    expect(screen.getAllByTestId("profile-status")[0]).toHaveTextContent("Inactive");
  });
});
