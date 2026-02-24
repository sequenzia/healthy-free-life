/**
 * @vitest-environment jsdom
 */
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { ScenarioBadge } from "../scenario-badge";

afterEach(() => {
  cleanup();
});

function getFirst(testId: string): HTMLElement {
  return screen.getAllByTestId(testId)[0];
}

describe("ScenarioBadge", () => {
  it("renders scenario 1 with green styling and 'On Track' label", () => {
    render(<ScenarioBadge scenario={1} />);

    const badge = getFirst("scenario-badge");
    expect(badge.textContent).toContain("Scenario 1");
    expect(badge.textContent).toContain("On Track");
    expect(badge.className).toContain("bg-green-100");
  });

  it("renders scenario 2 with yellow styling and 'Adjust Diet' label", () => {
    render(<ScenarioBadge scenario={2} />);

    const badge = getFirst("scenario-badge");
    expect(badge.textContent).toContain("Scenario 2");
    expect(badge.textContent).toContain("Adjust Diet");
    expect(badge.className).toContain("bg-yellow-100");
  });

  it("renders scenario 3 with orange styling and 'Stabilize' label", () => {
    render(<ScenarioBadge scenario={3} />);

    const badge = getFirst("scenario-badge");
    expect(badge.textContent).toContain("Scenario 3");
    expect(badge.textContent).toContain("Stabilize");
    expect(badge.className).toContain("bg-orange-100");
  });

  it("renders scenario 4 with red styling and 'Reset' label", () => {
    render(<ScenarioBadge scenario={4} />);

    const badge = getFirst("scenario-badge");
    expect(badge.textContent).toContain("Scenario 4");
    expect(badge.textContent).toContain("Reset");
    expect(badge.className).toContain("bg-red-100");
  });

  it("displays weeks in scenario count when provided", () => {
    render(<ScenarioBadge scenario={2} weeksInScenario={3} />);

    const weeksEl = getFirst("weeks-in-scenario");
    expect(weeksEl.textContent).toBe("3 weeks");
  });

  it("displays singular 'week' for 1 week", () => {
    render(<ScenarioBadge scenario={1} weeksInScenario={1} />);

    const weeksEl = getFirst("weeks-in-scenario");
    expect(weeksEl.textContent).toBe("1 week");
  });

  it("does not display weeks count when weeksInScenario is undefined", () => {
    render(<ScenarioBadge scenario={1} />);

    const weeksElements = screen.queryAllByTestId("weeks-in-scenario");
    expect(weeksElements).toHaveLength(0);
  });

  it("does not display weeks count when weeksInScenario is 0", () => {
    render(<ScenarioBadge scenario={1} weeksInScenario={0} />);

    const weeksElements = screen.queryAllByTestId("weeks-in-scenario");
    expect(weeksElements).toHaveLength(0);
  });

  it("applies custom className", () => {
    const { container } = render(
      <ScenarioBadge scenario={1} className="custom-class" />,
    );

    const wrapper = container.firstChild as HTMLElement;
    expect(wrapper.className).toContain("custom-class");
  });
});
