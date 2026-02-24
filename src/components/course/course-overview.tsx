"use client";

import { ModuleCard, type ModuleCardData } from "./module-card";

export interface CourseProgressData {
  totalModules: number;
  viewedModules: number;
  completedModules: number;
  completionPercentage: number;
}

interface CourseOverviewProps {
  grouped: {
    prepare: ModuleCardData[];
    reboot: ModuleCardData[];
  };
  progress: CourseProgressData;
}

function ProgressBar({ progress }: { progress: CourseProgressData }) {
  return (
    <div className="rounded-lg border bg-card p-4">
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium">Course Progress</span>
        <span className="text-muted-foreground">
          {progress.completedModules} of {progress.totalModules} modules completed
        </span>
      </div>
      <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-primary transition-all duration-500"
          style={{ width: `${progress.completionPercentage}%` }}
          role="progressbar"
          aria-valuenow={progress.completionPercentage}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`Course progress: ${progress.completionPercentage}%`}
        />
      </div>
      <p className="mt-1.5 text-right text-xs text-muted-foreground">
        {progress.completionPercentage}%
      </p>
    </div>
  );
}

function PhaseSection({
  title,
  description,
  modules,
}: {
  title: string;
  description: string;
  modules: ModuleCardData[];
}) {
  if (modules.length === 0) return null;

  return (
    <section>
      <div className="mb-4">
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {modules.map((module) => (
          <ModuleCard key={module.id} module={module} />
        ))}
      </div>
    </section>
  );
}

export function CourseOverview({ grouped, progress }: CourseOverviewProps) {
  const hasModules = grouped.prepare.length > 0 || grouped.reboot.length > 0;

  if (!hasModules) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed py-16 text-center">
        <p className="text-lg font-medium text-foreground">No modules available</p>
        <p className="text-sm text-muted-foreground">
          Course modules will appear here once they are published.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <ProgressBar progress={progress} />

      <PhaseSection
        title="Prepare Phase"
        description="Build your foundation with these preparatory modules."
        modules={grouped.prepare}
      />

      <PhaseSection
        title="Reboot Phase"
        description="Begin your metabolic reboot with these core modules."
        modules={grouped.reboot}
      />
    </div>
  );
}
