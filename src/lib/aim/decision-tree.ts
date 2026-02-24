import type { AimScenario } from "@/lib/tracking/aim-detection";

export interface DecisionTreeNode {
  id: string;
  type: "question" | "result";
  /** The question or result heading */
  title: string;
  /** Explanation shown below the question/result */
  explanation: string;
  /** Options only present for "question" nodes */
  options?: DecisionTreeOption[];
  /** Scenario only present for "result" nodes */
  scenario?: AimScenario;
}

export interface DecisionTreeOption {
  label: string;
  description: string;
  nextNodeId: string;
}

/**
 * The AIM decision tree structure.
 *
 * Two branching questions:
 * 1. Is your HEC in check? (yes/no)
 * 2. Are you losing inches or weight? (yes/no)
 *
 * Leading to 4 scenario results.
 */
export const DECISION_TREE_NODES: DecisionTreeNode[] = [
  {
    id: "q1-hec",
    type: "question",
    title: "Is your HEC in check?",
    explanation:
      "HEC stands for Hunger, Energy, and Cravings. Your HEC is considered 'in check' when your total weekly HEC score is 15 or higher (each rated 1-7, where 7 is ideal). This means your hunger is manageable, your energy is stable throughout the day, and your cravings are under control.",
    options: [
      {
        label: "Yes, my HEC is in check",
        description:
          "My hunger is manageable, energy is stable, and cravings are under control (HEC score >= 15).",
        nextNodeId: "q2-losing-hec-yes",
      },
      {
        label: "No, my HEC is not in check",
        description:
          "I'm experiencing excessive hunger, low energy, or strong cravings (HEC score < 15).",
        nextNodeId: "q2-losing-hec-no",
      },
    ],
  },
  {
    id: "q2-losing-hec-yes",
    type: "question",
    title: "Are you losing inches or weight?",
    explanation:
      "Compare your current week's measurements to last week. You are 'losing' if either your total body inches or your weight has decreased compared to the previous week. Even a small reduction counts.",
    options: [
      {
        label: "Yes, I'm losing",
        description:
          "My total inches or weight are lower than last week.",
        nextNodeId: "result-scenario-1",
      },
      {
        label: "No, I'm not losing",
        description:
          "My measurements are the same or higher than last week.",
        nextNodeId: "result-scenario-2",
      },
    ],
  },
  {
    id: "q2-losing-hec-no",
    type: "question",
    title: "Are you losing inches or weight?",
    explanation:
      "Compare your current week's measurements to last week. You are 'losing' if either your total body inches or your weight has decreased compared to the previous week. Even a small reduction counts.",
    options: [
      {
        label: "Yes, I'm losing",
        description:
          "My total inches or weight are lower than last week.",
        nextNodeId: "result-scenario-3",
      },
      {
        label: "No, I'm not losing",
        description:
          "My measurements are the same or higher than last week.",
        nextNodeId: "result-scenario-4",
      },
    ],
  },
  {
    id: "result-scenario-1",
    type: "result",
    title: "Scenario 1: On Track",
    explanation:
      "Your HEC is in check and you are losing inches or weight. This is the ideal state! Your metabolism is responding well to your current approach. The key now is consistency -- keep doing what you're doing. Below are your maintenance steps to stay on track.",
    scenario: 1,
  },
  {
    id: "result-scenario-2",
    type: "result",
    title: "Scenario 2: Adjust Diet",
    explanation:
      "Your HEC is in check but you are not losing inches or weight. This means your metabolism is balanced (no excessive hunger, good energy, minimal cravings), but your body composition isn't changing. You likely need to adjust your diet composition. Follow the modification steps below in order -- try each one for at least a week before moving to the next.",
    scenario: 2,
  },
  {
    id: "result-scenario-3",
    type: "result",
    title: "Scenario 3: Stabilize (Dieter's Trap)",
    explanation:
      "Your HEC is not in check but you are still losing inches or weight. This is known as the 'dieter's trap' -- you're losing, but your body is fighting back with increased hunger, low energy, or cravings. This approach is unsustainable and will eventually stall or reverse. You need to stabilize your metabolism first. Follow the steps below to restore metabolic balance.",
    scenario: 3,
  },
  {
    id: "result-scenario-4",
    type: "result",
    title: "Scenario 4: Reset Fundamentals",
    explanation:
      "Your HEC is not in check and you are not losing inches or weight. This is the most challenging scenario, but it's also the clearest signal that a fundamental reset is needed. Your metabolism is compensating against your current approach. Don't try to push harder -- instead, go back to basics and rebuild from a solid foundation. Follow the steps below in order.",
    scenario: 4,
  },
];

/**
 * Get a decision tree node by ID.
 */
export function getDecisionTreeNode(id: string): DecisionTreeNode | undefined {
  return DECISION_TREE_NODES.find((node) => node.id === id);
}

/**
 * Get the root (first question) node of the decision tree.
 */
export function getRootNode(): DecisionTreeNode {
  return DECISION_TREE_NODES[0];
}

/**
 * Get the total number of question steps in the longest path.
 */
export function getTotalQuestionSteps(): number {
  return 2;
}
