/**
 * @vitest-environment jsdom
 */
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ModificationStepsList, type StepItem } from "../modification-steps-list";

afterEach(() => {
  cleanup();
});

const mockSteps: StepItem[] = [
  {
    id: "s2-step-1",
    order: 1,
    title: "Cut starchy carbs back by one serving",
    description: "Reduce your starch intake.",
    tried: false,
  },
  {
    id: "s2-step-2",
    order: 2,
    title: "Increase protein at each meal",
    description: "Add an extra palm-sized portion of protein.",
    tried: true,
  },
  {
    id: "s2-step-3",
    order: 3,
    title: "Add a 20-minute walk after your largest meal",
    description: "Post-meal walking helps improve glucose metabolism.",
    tried: false,
  },
];

function getFirst(testId: string): HTMLElement {
  return screen.getAllByTestId(testId)[0];
}

describe("ModificationStepsList", () => {
  it("renders all steps in order", () => {
    render(
      <ModificationStepsList
        steps={mockSteps}
        onToggleStep={vi.fn().mockResolvedValue(undefined)}
      />,
    );

    const list = getFirst("modification-steps-list");
    expect(list).toBeDefined();

    expect(screen.getAllByText(/Step 1/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/Step 2/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/Step 3/i).length).toBeGreaterThanOrEqual(1);
  });

  it("displays step titles and descriptions", () => {
    render(
      <ModificationStepsList
        steps={mockSteps}
        onToggleStep={vi.fn().mockResolvedValue(undefined)}
      />,
    );

    expect(screen.getAllByText("Cut starchy carbs back by one serving").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Reduce your starch intake.").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Increase protein at each meal").length).toBeGreaterThanOrEqual(1);
  });

  it("shows tried steps with green styling", () => {
    render(
      <ModificationStepsList
        steps={mockSteps}
        onToggleStep={vi.fn().mockResolvedValue(undefined)}
      />,
    );

    const triedStep = getFirst("step-s2-step-2");
    expect(triedStep.className).toContain("border-green-200");
    expect(triedStep.className).toContain("bg-green-50");
  });

  it("shows untried steps with default styling", () => {
    render(
      <ModificationStepsList
        steps={mockSteps}
        onToggleStep={vi.fn().mockResolvedValue(undefined)}
      />,
    );

    const untriedStep = getFirst("step-s2-step-1");
    expect(untriedStep.className).toContain("border-border");
  });

  it("calls onToggleStep when toggle button is clicked", async () => {
    const user = userEvent.setup();
    const onToggle = vi.fn().mockResolvedValue(undefined);

    render(
      <ModificationStepsList steps={mockSteps} onToggleStep={onToggle} />,
    );

    const toggleButton = getFirst("step-toggle-s2-step-1");
    await user.click(toggleButton);

    await waitFor(() => {
      expect(onToggle).toHaveBeenCalledWith("s2-step-1", true);
    });
  });

  it("calls onToggleStep with false when un-marking a tried step", async () => {
    const user = userEvent.setup();
    const onToggle = vi.fn().mockResolvedValue(undefined);

    render(
      <ModificationStepsList steps={mockSteps} onToggleStep={onToggle} />,
    );

    const toggleButton = getFirst("step-toggle-s2-step-2");
    await user.click(toggleButton);

    await waitFor(() => {
      expect(onToggle).toHaveBeenCalledWith("s2-step-2", false);
    });
  });

  it("renders nothing when steps array is empty", () => {
    const { container } = render(
      <ModificationStepsList
        steps={[]}
        onToggleStep={vi.fn().mockResolvedValue(undefined)}
      />,
    );

    expect(container.innerHTML).toBe("");
  });

  it("applies optimistic state on toggle", async () => {
    const user = userEvent.setup();
    // Create a promise that we control
    let resolveToggle: () => void;
    const togglePromise = new Promise<void>((resolve) => {
      resolveToggle = resolve;
    });
    const onToggle = vi.fn().mockReturnValue(togglePromise);

    render(
      <ModificationStepsList steps={mockSteps} onToggleStep={onToggle} />,
    );

    const untriedStep = getFirst("step-s2-step-1");
    expect(untriedStep.className).toContain("border-border");

    const toggleButton = getFirst("step-toggle-s2-step-1");
    await user.click(toggleButton);

    // Should immediately show green (optimistic)
    await waitFor(() => {
      const updatedStep = getFirst("step-s2-step-1");
      expect(updatedStep.className).toContain("border-green-200");
    });

    // Resolve the API call
    resolveToggle!();
  });

  it("has accessible toggle button labels", () => {
    render(
      <ModificationStepsList
        steps={mockSteps}
        onToggleStep={vi.fn().mockResolvedValue(undefined)}
      />,
    );

    const markButton = getFirst("step-toggle-s2-step-1");
    expect(markButton.getAttribute("aria-label")).toContain("Mark");

    const unmarkButton = getFirst("step-toggle-s2-step-2");
    expect(unmarkButton.getAttribute("aria-label")).toContain("Unmark");
  });
});
