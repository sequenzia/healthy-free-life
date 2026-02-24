import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";

import { auth } from "@/auth";
import { db } from "@/db";
import { users } from "@/db/schema";
import { MealTrackerView } from "@/components/trackers/meals";
import type { EatingPlan } from "@/lib/tracking/compliance";

export default async function MealsPage() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/auth/sign-in");
  }

  const user = await db.query.users.findFirst({
    where: eq(users.id, session.user.id),
    columns: {
      eatingPlan: true,
    },
  });

  const eatingPlan: EatingPlan = (user?.eatingPlan ?? "3_2_1") as EatingPlan;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Meal Tracker</h1>
        <p className="mt-2 text-muted-foreground">
          Log your daily meals and track your eating plan compliance.
        </p>
      </div>
      <MealTrackerView eatingPlan={eatingPlan} />
    </div>
  );
}
