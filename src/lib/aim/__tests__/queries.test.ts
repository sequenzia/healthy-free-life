import { describe, expect, it, vi, beforeEach } from "vitest";

// Mock DB
const mockSelect = vi.fn();
const mockInsert = vi.fn();
const mockDelete = vi.fn();
const mockFrom = vi.fn();
const mockWhere = vi.fn();
const mockLimit = vi.fn();
const mockReturning = vi.fn();
const mockValues = vi.fn();

vi.mock("@/db", () => ({
  db: {
    select: (...args: unknown[]) => mockSelect(...args),
    insert: (...args: unknown[]) => mockInsert(...args),
    delete: (...args: unknown[]) => mockDelete(...args),
  },
}));

vi.mock("@/db/schema/aim-step-completion", () => ({
  aimStepCompletions: {
    id: "id",
    userId: "userId",
    stepId: "stepId",
    completedAt: "completedAt",
  },
}));

import {
  getStepsWithCompletions,
  markStepTried,
  unmarkStepTried,
  getCompletedStepIds,
} from "../queries";

function setupSelectChain(data: unknown[]) {
  mockLimit.mockResolvedValue(data);
  mockWhere.mockReturnValue({ limit: mockLimit });
  mockFrom.mockReturnValue({ where: mockWhere });
  mockSelect.mockReturnValue({ from: mockFrom });
}

function setupSelectChainNoLimit(data: unknown[]) {
  mockWhere.mockResolvedValue(data);
  mockFrom.mockReturnValue({ where: mockWhere });
  mockSelect.mockReturnValue({ from: mockFrom });
}

describe("getStepsWithCompletions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns steps with tried=false when no completions exist", async () => {
    setupSelectChainNoLimit([]);

    const result = await getStepsWithCompletions("user-1", 1);

    expect(result.length).toBeGreaterThan(0);
    expect(result.every((s) => s.tried === false)).toBe(true);
    expect(result.every((s) => s.completedAt === null)).toBe(true);
  });

  it("returns steps with tried=true for completed steps", async () => {
    const completedAt = new Date("2026-02-20T00:00:00.000Z");
    setupSelectChainNoLimit([
      { stepId: "s1-step-1", completedAt },
    ]);

    const result = await getStepsWithCompletions("user-1", 1);

    const step1 = result.find((s) => s.id === "s1-step-1");
    expect(step1?.tried).toBe(true);
    expect(step1?.completedAt).toBe("2026-02-20T00:00:00.000Z");

    // Other steps should not be tried
    const otherSteps = result.filter((s) => s.id !== "s1-step-1");
    expect(otherSteps.every((s) => s.tried === false)).toBe(true);
  });

  it("returns steps in order", async () => {
    setupSelectChainNoLimit([]);

    const result = await getStepsWithCompletions("user-1", 2);

    for (let i = 1; i < result.length; i++) {
      expect(result[i].order).toBeGreaterThan(result[i - 1].order);
    }
  });
});

describe("markStepTried", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns alreadyMarked=true when step is already completed", async () => {
    setupSelectChain([{ id: "existing-id" }]);

    const result = await markStepTried("user-1", "s1-step-1");

    expect(result.success).toBe(true);
    expect(result.alreadyMarked).toBe(true);
    expect(mockInsert).not.toHaveBeenCalled();
  });

  it("inserts a new completion when step not yet marked", async () => {
    setupSelectChain([]);
    mockValues.mockResolvedValue(undefined);
    mockInsert.mockReturnValue({ values: mockValues });

    const result = await markStepTried("user-1", "s1-step-1");

    expect(result.success).toBe(true);
    expect(result.alreadyMarked).toBe(false);
    expect(mockInsert).toHaveBeenCalled();
  });

  it("throws for unknown step ID", async () => {
    await expect(markStepTried("user-1", "nonexistent")).rejects.toThrow(
      "Unknown modification step: nonexistent",
    );
  });
});

describe("unmarkStepTried", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns wasMarked=true when a completion was deleted", async () => {
    mockReturning.mockResolvedValue([{ id: "deleted-id" }]);
    mockWhere.mockReturnValue({ returning: mockReturning });
    mockDelete.mockReturnValue({ where: mockWhere });

    const result = await unmarkStepTried("user-1", "s1-step-1");

    expect(result.success).toBe(true);
    expect(result.wasMarked).toBe(true);
  });

  it("returns wasMarked=false when no completion existed", async () => {
    mockReturning.mockResolvedValue([]);
    mockWhere.mockReturnValue({ returning: mockReturning });
    mockDelete.mockReturnValue({ where: mockWhere });

    const result = await unmarkStepTried("user-1", "s1-step-1");

    expect(result.success).toBe(true);
    expect(result.wasMarked).toBe(false);
  });

  it("throws for unknown step ID", async () => {
    await expect(unmarkStepTried("user-1", "nonexistent")).rejects.toThrow(
      "Unknown modification step: nonexistent",
    );
  });
});

describe("getCompletedStepIds", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns empty array when no completions exist", async () => {
    setupSelectChainNoLimit([]);

    const result = await getCompletedStepIds("user-1");

    expect(result).toEqual([]);
  });

  it("returns step IDs for completed steps", async () => {
    setupSelectChainNoLimit([
      { stepId: "s1-step-1" },
      { stepId: "s2-step-3" },
    ]);

    const result = await getCompletedStepIds("user-1");

    expect(result).toEqual(["s1-step-1", "s2-step-3"]);
  });
});
