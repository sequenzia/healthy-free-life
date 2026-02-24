import type { AimScenario } from "@/lib/tracking/aim-detection";

export interface ModificationStep {
  id: string;
  scenario: AimScenario;
  order: number;
  title: string;
  description: string;
}

/**
 * Modification steps per AIM scenario.
 * Sourced from the Metabolic Reboot course content.
 * Stored as structured data so it can be updated without code changes to consumers.
 */
const MODIFICATION_STEPS: ModificationStep[] = [
  // Scenario 1: HEC in check + losing (ideal) - Maintain current approach
  {
    id: "s1-step-1",
    scenario: 1,
    order: 1,
    title: "Continue current eating plan",
    description:
      "Your HEC is balanced and you are losing. Keep following your current plan without changes.",
  },
  {
    id: "s1-step-2",
    scenario: 1,
    order: 2,
    title: "Monitor weekly progress",
    description:
      "Track your measurements and HEC scores weekly to ensure you stay on course.",
  },
  {
    id: "s1-step-3",
    scenario: 1,
    order: 3,
    title: "Maintain sleep and stress habits",
    description:
      "Keep prioritizing the lifestyle factors that are supporting your progress.",
  },

  // Scenario 2: HEC in check + NOT losing - Adjust diet composition
  {
    id: "s2-step-1",
    scenario: 2,
    order: 1,
    title: "Cut starchy carbs back by one serving",
    description:
      "Reduce your starch intake by removing one starchy carb serving from your daily meals.",
  },
  {
    id: "s2-step-2",
    scenario: 2,
    order: 2,
    title: "Increase protein at each meal",
    description:
      "Add an extra palm-sized portion of protein to help with satiety and metabolic rate.",
  },
  {
    id: "s2-step-3",
    scenario: 2,
    order: 3,
    title: "Add a 20-minute walk after your largest meal",
    description:
      "Post-meal walking helps improve glucose metabolism and supports fat loss.",
  },
  {
    id: "s2-step-4",
    scenario: 2,
    order: 4,
    title: "Reduce fat portions slightly",
    description:
      "Cut back on added fats (oils, dressings, nuts) while keeping HEC balanced.",
  },
  {
    id: "s2-step-5",
    scenario: 2,
    order: 5,
    title: "Consider switching eating plans",
    description:
      "If the above steps haven't helped after 2 weeks, discuss a plan change with your coach.",
  },

  // Scenario 3: HEC NOT in check + losing (dieter's trap) - Stabilize metabolism
  {
    id: "s3-step-1",
    scenario: 3,
    order: 1,
    title: "Add a starchy carb serving back",
    description:
      "Your HEC is suffering because you're under-eating. Add one starch serving to stabilize hunger and energy.",
  },
  {
    id: "s3-step-2",
    scenario: 3,
    order: 2,
    title: "Eat more frequently if needed",
    description:
      "Consider adding a protein-based snack between meals to keep energy and cravings stable.",
  },
  {
    id: "s3-step-3",
    scenario: 3,
    order: 3,
    title: "Prioritize sleep quality",
    description:
      "Poor sleep amplifies hunger and cravings. Aim for 7-9 hours and consistent sleep/wake times.",
  },
  {
    id: "s3-step-4",
    scenario: 3,
    order: 4,
    title: "Reduce exercise intensity temporarily",
    description:
      "High-intensity exercise with poor HEC can worsen metabolic compensation. Switch to walking or light movement.",
  },

  // Scenario 4: HEC NOT in check + NOT losing (worst case) - Reset fundamentals
  {
    id: "s4-step-1",
    scenario: 4,
    order: 1,
    title: "Return to your base eating plan",
    description:
      "Go back to the standard meal template for your plan. Remove any recent modifications.",
  },
  {
    id: "s4-step-2",
    scenario: 4,
    order: 2,
    title: "Focus on protein and fiber at every meal",
    description:
      "Ensure each meal has a quality protein source and vegetables/fiber to stabilize HEC.",
  },
  {
    id: "s4-step-3",
    scenario: 4,
    order: 3,
    title: "Prioritize stress management",
    description:
      "Chronic stress drives cortisol, which disrupts HEC and blocks fat loss. Add daily stress-relief practices.",
  },
  {
    id: "s4-step-4",
    scenario: 4,
    order: 4,
    title: "Improve sleep hygiene",
    description:
      "Sleep is foundational. Address any issues with sleep duration, quality, or consistency.",
  },
  {
    id: "s4-step-5",
    scenario: 4,
    order: 5,
    title: "Walk 30 minutes daily",
    description:
      "Gentle daily movement supports metabolic recovery without taxing your HEC further.",
  },
  {
    id: "s4-step-6",
    scenario: 4,
    order: 6,
    title: "Contact your coach for personalized guidance",
    description:
      "If you've been in Scenario 4 for 2+ weeks, reach out to your coach for additional support.",
  },
];

/**
 * Get all modification steps for a given AIM scenario, ordered by step number.
 */
export function getModificationSteps(scenario: AimScenario): ModificationStep[] {
  return MODIFICATION_STEPS
    .filter((step) => step.scenario === scenario)
    .sort((a, b) => a.order - b.order);
}

/**
 * Get all modification steps across all scenarios.
 */
export function getAllModificationSteps(): ModificationStep[] {
  return [...MODIFICATION_STEPS].sort((a, b) => {
    if (a.scenario !== b.scenario) return a.scenario - b.scenario;
    return a.order - b.order;
  });
}

/**
 * Get a single modification step by ID.
 */
export function getModificationStepById(id: string): ModificationStep | undefined {
  return MODIFICATION_STEPS.find((step) => step.id === id);
}
