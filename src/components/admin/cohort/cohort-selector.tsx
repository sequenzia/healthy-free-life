"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface Cohort {
  id: string;
  name: string;
  startDate: string;
}

interface CohortSelectorProps {
  cohorts: Cohort[];
  selectedCohortId: string;
  onCohortChange: (cohortId: string) => void;
  isLoading?: boolean;
}

export function CohortSelector({
  cohorts,
  selectedCohortId,
  onCohortChange,
  isLoading,
}: CohortSelectorProps) {
  if (cohorts.length === 0 && !isLoading) {
    return null;
  }

  return (
    <Select value={selectedCohortId} onValueChange={onCohortChange}>
      <SelectTrigger className="w-[240px]" disabled={isLoading}>
        <SelectValue placeholder="Select a cohort" />
      </SelectTrigger>
      <SelectContent>
        {cohorts.map((c) => (
          <SelectItem key={c.id} value={c.id}>
            {c.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
