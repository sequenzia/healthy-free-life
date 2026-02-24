import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";

import { auth } from "@/auth";
import { db } from "@/db";
import { users } from "@/db/schema";
import { ProfilePageClient } from "@/components/profile";

export default async function ProfilePage() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/auth/sign-in");
  }

  const user = await db.query.users.findFirst({
    where: eq(users.id, session.user.id),
    columns: {
      id: true,
      name: true,
      email: true,
      eatingPlan: true,
      enrolledAt: true,
      status: true,
      cohortId: true,
      createdAt: true,
    },
  });

  if (!user) {
    redirect("/auth/sign-in");
  }

  const serializedUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    eatingPlan: (user.eatingPlan ?? "3_2_1") as "3_2_1" | "4_2_2" | "3_3",
    enrolledAt: user.enrolledAt ? user.enrolledAt.toISOString() : null,
    status: user.status,
    cohortId: user.cohortId,
    createdAt: user.createdAt.toISOString(),
  };

  // Default notification preferences -- these would eventually come from
  // a user_preferences table. For now, provide sensible defaults.
  const notificationPreferences = {
    emailReminders: true,
    reminderDay: "0", // Sunday
    reminderTime: "09:00",
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Profile</h1>
        <p className="mt-2 text-muted-foreground">
          Manage your profile settings and notification preferences.
        </p>
      </div>
      <ProfilePageClient
        initialUser={serializedUser}
        initialPreferences={notificationPreferences}
      />
    </div>
  );
}
