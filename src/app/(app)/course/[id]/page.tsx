import { redirect, notFound } from "next/navigation";

import { auth } from "@/auth";
import {
  getModuleById,
  getModuleDetail,
  getUserEnrolledAt,
  isModuleUnlocked,
  listModulesWithStatus,
  recordModuleView,
} from "@/lib/course";
import { ModuleDetail } from "@/components/course/module-detail";

export default async function ModuleDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/auth/sign-in");
  }

  const { id } = await params;

  // Check module exists
  const moduleRecord = await getModuleById(id);
  if (!moduleRecord) {
    notFound();
  }

  // Check published status for non-admins
  const isAdmin = (session.user as { role?: string }).role === "admin";
  if (!moduleRecord.isPublished && !isAdmin) {
    notFound();
  }

  // Check unlock status
  const enrolledAt = await getUserEnrolledAt(session.user.id);
  const unlocked = isModuleUnlocked(enrolledAt, moduleRecord.unlockDayOffset);

  if (!unlocked && !isAdmin) {
    redirect("/course");
  }

  // Fetch module detail and record view
  const [detail] = await Promise.all([
    getModuleDetail(id, session.user.id),
    recordModuleView(session.user.id, id),
  ]);

  if (!detail) {
    notFound();
  }

  // Get all modules for prev/next navigation
  const allModules = await listModulesWithStatus(session.user.id, isAdmin);
  const unlockedModules = allModules.filter((m) => m.isUnlocked);
  const currentIndex = unlockedModules.findIndex((m) => m.id === id);

  const previousModule =
    currentIndex > 0
      ? { id: unlockedModules[currentIndex - 1].id, title: unlockedModules[currentIndex - 1].title }
      : null;

  const nextModule =
    currentIndex >= 0 && currentIndex < unlockedModules.length - 1
      ? { id: unlockedModules[currentIndex + 1].id, title: unlockedModules[currentIndex + 1].title }
      : null;

  const moduleData = {
    id: detail.id,
    title: detail.title,
    description: detail.description,
    phase: detail.phase,
    contentBody: detail.contentBody,
    videoEmbedCode: detail.videoEmbedCode,
    resources: detail.resources.map((r) => ({
      id: r.id,
      title: r.title,
      fileType: r.fileType,
      fileUrl: r.fileUrl,
    })),
    viewedAt: detail.viewedAt,
    completedAt: detail.completedAt,
  };

  return (
    <div className="mx-auto max-w-3xl">
      <ModuleDetail
        module={moduleData}
        previousModule={previousModule}
        nextModule={nextModule}
      />
    </div>
  );
}
