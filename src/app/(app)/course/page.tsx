import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { listModulesWithStatus, getCourseProgress } from "@/lib/course";
import { CourseOverview } from "@/components/course/course-overview";

export default async function CoursePage() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/auth/sign-in");
  }

  const isAdmin = (session.user as { role?: string }).role === "admin";

  const [modules, progress] = await Promise.all([
    listModulesWithStatus(session.user.id, isAdmin),
    getCourseProgress(session.user.id),
  ]);

  const prepare = modules
    .filter((m) => m.phase === "prepare")
    .map((m) => ({
      id: m.id,
      title: m.title,
      description: m.description,
      phase: m.phase,
      isUnlocked: m.isUnlocked,
      unlockDate: m.unlockDate,
      hasVideo: m.hasVideo,
      viewedAt: m.viewedAt,
      completedAt: m.completedAt,
    }));

  const reboot = modules
    .filter((m) => m.phase === "reboot")
    .map((m) => ({
      id: m.id,
      title: m.title,
      description: m.description,
      phase: m.phase,
      isUnlocked: m.isUnlocked,
      unlockDate: m.unlockDate,
      hasVideo: m.hasVideo,
      viewedAt: m.viewedAt,
      completedAt: m.completedAt,
    }));

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Course</h1>
        <p className="mt-2 text-muted-foreground">
          Access your Metabolic Reboot course modules and learning materials.
        </p>
      </div>
      <CourseOverview
        grouped={{ prepare, reboot }}
        progress={progress}
      />
    </div>
  );
}
