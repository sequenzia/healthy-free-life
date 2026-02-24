"use client";

import { DecisionTree } from "@/components/aim/decision-tree";

export default function AimDecisionTreePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          AIM Decision Tree
        </h1>
        <p className="mt-1 text-muted-foreground">
          Walk through the AIM investigation process step by step to understand
          your metabolic patterns and get personalized modification guidance.
        </p>
      </div>

      <DecisionTree />
    </div>
  );
}
