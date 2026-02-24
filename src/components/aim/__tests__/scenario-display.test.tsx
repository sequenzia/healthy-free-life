/**
 * @vitest-environment jsdom
 */
import { cleanup, render, screen, waitFor } from "@testing-library/react";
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

import { ScenarioDisplay } from "../scenario-display";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const mockFetch = vi.fn();

beforeEach(() => {
  vi.stubGlobal("fetch", mockFetch);
});

function getFirst(testId: string): HTMLElement {
  return screen.getAllByTestId(testId)[0];
}

const MOCK_SCENARIO = {
  number: 2,
  label: "HEC in check. Not losing inches/weight.",
  weeks_in_scenario: 3,
};

const MOCK_STEPS_RESPONSE = {
  scenario: 2,
  steps: [
    { id: "s2-step-1", order: 1, title: "Cut starchy carbs", description: "Reduce starch", tried: false },
    { id: "s2-step-2", order: 2, title: "Increase protein", description: "More protein", tried: true },
  ],
};

describe("ScenarioDisplay", () => {
  it("shows onboarding message when scenario is null", () => {
    render(<ScenarioDisplay scenario={null} />);

    const onboarding = getFirst("aim-onboarding");
    expect(onboarding).toBeDefined();
    expect(onboarding.textContent).toContain("Complete your first weekly assessment");
  });

  it("renders scenario badge when scenario is provided", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => MOCK_STEPS_RESPONSE,
    });

    render(<ScenarioDisplay scenario={MOCK_SCENARIO} />);

    const display = getFirst("aim-scenario-display");
    expect(display).toBeDefined();

    const badge = getFirst("scenario-badge");
    expect(badge.textContent).toContain("Scenario 2");
  });

  it("displays weeks in scenario", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => MOCK_STEPS_RESPONSE,
    });

    render(<ScenarioDisplay scenario={MOCK_SCENARIO} />);

    const weeksEl = getFirst("weeks-in-scenario");
    expect(weeksEl.textContent).toBe("3 weeks");
  });

  it("fetches and displays modification steps", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => MOCK_STEPS_RESPONSE,
    });

    render(<ScenarioDisplay scenario={MOCK_SCENARIO} />);

    await waitFor(() => {
      expect(getFirst("modification-steps-list")).toBeDefined();
    });

    expect(mockFetch).toHaveBeenCalledWith("/api/tracking/aim/steps?scenario=2");
  });

  it("shows loading state while fetching steps", async () => {
    let resolveFetch: (value: unknown) => void;
    const fetchPromise = new Promise((resolve) => {
      resolveFetch = resolve;
    });
    mockFetch.mockReturnValueOnce(fetchPromise);

    render(<ScenarioDisplay scenario={MOCK_SCENARIO} />);

    expect(getFirst("steps-loading")).toBeDefined();

    resolveFetch!({
      ok: true,
      json: async () => MOCK_STEPS_RESPONSE,
    });
  });

  it("shows error state when fetch fails", async () => {
    mockFetch.mockResolvedValueOnce({ ok: false, status: 500 });

    render(<ScenarioDisplay scenario={MOCK_SCENARIO} />);

    await waitFor(() => {
      expect(getFirst("steps-error")).toBeDefined();
    });

    expect(getFirst("steps-error").textContent).toContain("Unable to load");
  });

  it("refetches steps when scenario changes", async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => MOCK_STEPS_RESPONSE,
    });

    const { rerender } = render(<ScenarioDisplay scenario={MOCK_SCENARIO} />);

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith("/api/tracking/aim/steps?scenario=2");
    });

    const newScenario = { number: 3, label: "Test", weeks_in_scenario: 1 };
    rerender(<ScenarioDisplay scenario={newScenario} />);

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith("/api/tracking/aim/steps?scenario=3");
    });
  });

  it("displays the scenario description label", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => MOCK_STEPS_RESPONSE,
    });

    render(<ScenarioDisplay scenario={MOCK_SCENARIO} />);

    const display = getFirst("aim-scenario-display");
    expect(display.textContent).toContain("HEC in check. Not losing");
  });
});
