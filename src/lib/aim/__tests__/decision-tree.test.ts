import { describe, expect, it } from "vitest";

import {
  DECISION_TREE_NODES,
  getDecisionTreeNode,
  getRootNode,
  getTotalQuestionSteps,
} from "../decision-tree";

describe("decision-tree data", () => {
  it("has a root node that is a question", () => {
    const root = getRootNode();
    expect(root.type).toBe("question");
    expect(root.id).toBe("q1-hec");
    expect(root.options).toBeDefined();
    expect(root.options!.length).toBe(2);
  });

  it("returns total question steps as 2", () => {
    expect(getTotalQuestionSteps()).toBe(2);
  });

  it("retrieves nodes by ID", () => {
    const node = getDecisionTreeNode("result-scenario-1");
    expect(node).toBeDefined();
    expect(node!.type).toBe("result");
    expect(node!.scenario).toBe(1);
  });

  it("returns undefined for unknown node ID", () => {
    expect(getDecisionTreeNode("nonexistent")).toBeUndefined();
  });

  describe("all 4 scenarios are reachable", () => {
    it("reaches scenario 1 via HEC yes -> losing yes", () => {
      const root = getRootNode();
      const yesOption = root.options![0]; // "Yes, my HEC is in check"
      const q2 = getDecisionTreeNode(yesOption.nextNodeId)!;
      expect(q2.type).toBe("question");

      const losingYes = q2.options![0]; // "Yes, I'm losing"
      const result = getDecisionTreeNode(losingYes.nextNodeId)!;
      expect(result.type).toBe("result");
      expect(result.scenario).toBe(1);
    });

    it("reaches scenario 2 via HEC yes -> losing no", () => {
      const root = getRootNode();
      const yesOption = root.options![0];
      const q2 = getDecisionTreeNode(yesOption.nextNodeId)!;

      const losingNo = q2.options![1]; // "No, I'm not losing"
      const result = getDecisionTreeNode(losingNo.nextNodeId)!;
      expect(result.type).toBe("result");
      expect(result.scenario).toBe(2);
    });

    it("reaches scenario 3 via HEC no -> losing yes", () => {
      const root = getRootNode();
      const noOption = root.options![1]; // "No, my HEC is not in check"
      const q2 = getDecisionTreeNode(noOption.nextNodeId)!;
      expect(q2.type).toBe("question");

      const losingYes = q2.options![0];
      const result = getDecisionTreeNode(losingYes.nextNodeId)!;
      expect(result.type).toBe("result");
      expect(result.scenario).toBe(3);
    });

    it("reaches scenario 4 via HEC no -> losing no", () => {
      const root = getRootNode();
      const noOption = root.options![1];
      const q2 = getDecisionTreeNode(noOption.nextNodeId)!;

      const losingNo = q2.options![1];
      const result = getDecisionTreeNode(losingNo.nextNodeId)!;
      expect(result.type).toBe("result");
      expect(result.scenario).toBe(4);
    });
  });

  it("all nodes have titles and explanations", () => {
    for (const node of DECISION_TREE_NODES) {
      expect(node.title).toBeTruthy();
      expect(node.explanation).toBeTruthy();
    }
  });

  it("all question nodes have exactly 2 options", () => {
    const questions = DECISION_TREE_NODES.filter((n) => n.type === "question");
    expect(questions.length).toBe(3);
    for (const q of questions) {
      expect(q.options).toHaveLength(2);
    }
  });

  it("all result nodes have a scenario number", () => {
    const results = DECISION_TREE_NODES.filter((n) => n.type === "result");
    expect(results.length).toBe(4);
    const scenarios = results.map((r) => r.scenario).sort();
    expect(scenarios).toEqual([1, 2, 3, 4]);
  });

  it("all option nextNodeIds reference existing nodes", () => {
    const nodeIds = new Set(DECISION_TREE_NODES.map((n) => n.id));
    for (const node of DECISION_TREE_NODES) {
      if (node.options) {
        for (const opt of node.options) {
          expect(nodeIds.has(opt.nextNodeId)).toBe(true);
        }
      }
    }
  });
});
