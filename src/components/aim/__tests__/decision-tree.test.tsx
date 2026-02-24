/**
 * @vitest-environment jsdom
 */
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Mock DB to avoid DATABASE_URL requirement
vi.mock("@/db", () => ({
  db: {},
}));

vi.mock("@/db/schema/weekly-assessment", () => ({
  weeklyAssessments: {},
}));

vi.mock("@/db/schema/body-measurement", () => ({
  bodyMeasurements: {},
}));

vi.mock("@/db/schema/notification", () => ({
  notifications: {},
}));

import { DecisionTree } from "../decision-tree";

function getFirst(testId: string): HTMLElement {
  return screen.getAllByTestId(testId)[0];
}

// Mock fetch globally
const mockFetch = vi.fn();

beforeEach(() => {
  vi.stubGlobal("fetch", mockFetch);
  mockFetch.mockResolvedValue({
    ok: true,
    json: () => Promise.resolve({ steps: [] }),
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("DecisionTree", () => {
  it("renders the decision tree with first question", () => {
    render(<DecisionTree />);

    const tree = getFirst("decision-tree");
    expect(tree).toBeDefined();

    const questionCard = getFirst("question-card");
    expect(questionCard).toBeDefined();

    expect(screen.getAllByText("Is your HEC in check?").length).toBeGreaterThanOrEqual(1);
  });

  it("shows progress indicator starting at question 1 of 2", () => {
    render(<DecisionTree />);

    const indicator = getFirst("progress-indicator");
    expect(indicator.textContent).toContain("Question 1 of 2");
  });

  it("shows two options for the first question", () => {
    render(<DecisionTree />);

    const options = getFirst("question-options");
    expect(options.children.length).toBe(2);

    expect(screen.getAllByText("Yes, my HEC is in check").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("No, my HEC is not in check").length).toBeGreaterThanOrEqual(1);
  });

  it("displays explanations at each question node", () => {
    render(<DecisionTree />);

    expect(
      screen.getAllByText(/HEC stands for Hunger, Energy, and Cravings/i).length,
    ).toBeGreaterThanOrEqual(1);
  });

  it("does not show back/restart buttons on first step", () => {
    render(<DecisionTree />);

    const backButtons = screen.queryAllByTestId("back-button");
    expect(backButtons).toHaveLength(0);

    const restartButtons = screen.queryAllByTestId("restart-button");
    expect(restartButtons).toHaveLength(0);
  });

  it("advances to second question when option is selected", async () => {
    const user = userEvent.setup();
    render(<DecisionTree />);

    const firstOption = getFirst("option-0");
    await user.click(firstOption);

    await waitFor(() => {
      const indicator = getFirst("progress-indicator");
      expect(indicator.textContent).toContain("Question 2 of 2");
    });

    expect(
      screen.getAllByText("Are you losing inches or weight?").length,
    ).toBeGreaterThanOrEqual(1);
  });

  it("shows back and restart buttons after first question", async () => {
    const user = userEvent.setup();
    render(<DecisionTree />);

    const firstOption = getFirst("option-0");
    await user.click(firstOption);

    await waitFor(() => {
      expect(screen.getAllByTestId("back-button").length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByTestId("restart-button").length).toBeGreaterThanOrEqual(1);
    });
  });

  it("navigates back to previous question", async () => {
    const user = userEvent.setup();
    render(<DecisionTree />);

    // Go to question 2
    await user.click(getFirst("option-0"));
    await waitFor(() => {
      expect(getFirst("progress-indicator").textContent).toContain("Question 2 of 2");
    });

    // Go back
    await user.click(getFirst("back-button"));
    await waitFor(() => {
      expect(getFirst("progress-indicator").textContent).toContain("Question 1 of 2");
    });

    expect(
      screen.getAllByText("Is your HEC in check?").length,
    ).toBeGreaterThanOrEqual(1);
  });

  describe("reaches all 4 scenarios", () => {
    it("reaches scenario 1: HEC yes -> losing yes", async () => {
      const user = userEvent.setup();
      render(<DecisionTree />);

      // HEC yes
      await user.click(getFirst("option-0"));
      await waitFor(() => {
        expect(getFirst("progress-indicator").textContent).toContain("Question 2");
      });

      // Losing yes
      await user.click(getFirst("option-0"));
      await waitFor(() => {
        expect(getFirst("progress-indicator").textContent).toContain("Result");
      });

      expect(
        screen.getAllByText(/Scenario 1/i).length,
      ).toBeGreaterThanOrEqual(1);
      expect(getFirst("result-card")).toBeDefined();
      expect(getFirst("result-explanation")).toBeDefined();
    });

    it("reaches scenario 2: HEC yes -> losing no", async () => {
      const user = userEvent.setup();
      render(<DecisionTree />);

      await user.click(getFirst("option-0"));
      await waitFor(() => {
        expect(getFirst("progress-indicator").textContent).toContain("Question 2");
      });

      await user.click(getFirst("option-1"));
      await waitFor(() => {
        expect(getFirst("progress-indicator").textContent).toContain("Result");
      });

      expect(
        screen.getAllByText(/Scenario 2/i).length,
      ).toBeGreaterThanOrEqual(1);
    });

    it("reaches scenario 3: HEC no -> losing yes", async () => {
      const user = userEvent.setup();
      render(<DecisionTree />);

      await user.click(getFirst("option-1"));
      await waitFor(() => {
        expect(getFirst("progress-indicator").textContent).toContain("Question 2");
      });

      await user.click(getFirst("option-0"));
      await waitFor(() => {
        expect(getFirst("progress-indicator").textContent).toContain("Result");
      });

      expect(
        screen.getAllByText(/Scenario 3/i).length,
      ).toBeGreaterThanOrEqual(1);
    });

    it("reaches scenario 4: HEC no -> losing no", async () => {
      const user = userEvent.setup();
      render(<DecisionTree />);

      await user.click(getFirst("option-1"));
      await waitFor(() => {
        expect(getFirst("progress-indicator").textContent).toContain("Question 2");
      });

      await user.click(getFirst("option-1"));
      await waitFor(() => {
        expect(getFirst("progress-indicator").textContent).toContain("Result");
      });

      expect(
        screen.getAllByText(/Scenario 4/i).length,
      ).toBeGreaterThanOrEqual(1);
    });
  });

  it("shows modification steps on result screen", async () => {
    const user = userEvent.setup();
    mockFetch.mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          steps: [
            {
              id: "s1-step-1",
              order: 1,
              title: "Continue current eating plan",
              description: "Keep following your current plan.",
              tried: false,
            },
          ],
        }),
    });

    render(<DecisionTree />);

    // Navigate to scenario 1
    await user.click(getFirst("option-0"));
    await waitFor(() => {
      expect(getFirst("progress-indicator").textContent).toContain("Question 2");
    });
    await user.click(getFirst("option-0"));

    await waitFor(() => {
      expect(
        screen.getAllByText("Continue current eating plan").length,
      ).toBeGreaterThanOrEqual(1);
    });
  });

  it("restarts from result screen", async () => {
    const user = userEvent.setup();
    render(<DecisionTree />);

    // Navigate to a result
    await user.click(getFirst("option-0"));
    await waitFor(() => {
      expect(getFirst("progress-indicator").textContent).toContain("Question 2");
    });
    await user.click(getFirst("option-0"));
    await waitFor(() => {
      expect(getFirst("progress-indicator").textContent).toContain("Result");
    });

    // Restart
    await user.click(getFirst("restart-from-result"));

    await waitFor(() => {
      expect(getFirst("progress-indicator").textContent).toContain("Question 1 of 2");
    });
    expect(
      screen.getAllByText("Is your HEC in check?").length,
    ).toBeGreaterThanOrEqual(1);
  });

  it("restarts from middle of tree using header restart button", async () => {
    const user = userEvent.setup();
    render(<DecisionTree />);

    // Go to question 2
    await user.click(getFirst("option-0"));
    await waitFor(() => {
      expect(getFirst("progress-indicator").textContent).toContain("Question 2");
    });

    // Restart
    await user.click(getFirst("restart-button"));

    await waitFor(() => {
      expect(getFirst("progress-indicator").textContent).toContain("Question 1 of 2");
    });
  });

  it("displays progress bar that advances", async () => {
    const user = userEvent.setup();
    render(<DecisionTree />);

    const progressBar = getFirst("progress-bar");
    expect(progressBar).toBeDefined();

    // Initially at 0%
    const innerBar = progressBar.firstChild as HTMLElement;
    expect(innerBar.style.width).toBe("0%");

    // After first question
    await user.click(getFirst("option-0"));
    await waitFor(() => {
      const updatedBar = getFirst("progress-bar").firstChild as HTMLElement;
      expect(updatedBar.style.width).toBe("50%");
    });
  });

  it("shows step indicators", () => {
    render(<DecisionTree />);

    expect(screen.getAllByTestId("step-indicator-1").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByTestId("step-indicator-2").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByTestId("step-indicator-result").length).toBeGreaterThanOrEqual(1);
  });

  it("shows result progress at 100% when scenario is reached", async () => {
    const user = userEvent.setup();
    render(<DecisionTree />);

    await user.click(getFirst("option-0"));
    await waitFor(() => {
      expect(getFirst("progress-indicator").textContent).toContain("Question 2");
    });
    await user.click(getFirst("option-0"));

    await waitFor(() => {
      const progressBar = getFirst("progress-bar");
      const innerBar = progressBar.firstChild as HTMLElement;
      expect(innerBar.style.width).toBe("100%");
    });
  });

  it("handles fetch error for modification steps gracefully", async () => {
    const user = userEvent.setup();
    mockFetch.mockResolvedValue({
      ok: false,
      status: 500,
    });

    render(<DecisionTree />);

    await user.click(getFirst("option-0"));
    await waitFor(() => {
      expect(getFirst("progress-indicator").textContent).toContain("Question 2");
    });
    await user.click(getFirst("option-0"));

    await waitFor(() => {
      expect(
        screen.getAllByText("Unable to load modification steps.").length,
      ).toBeGreaterThanOrEqual(1);
    });
  });
});
