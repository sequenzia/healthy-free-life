import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";

import { auth } from "@/auth";
import { db } from "@/db";
import { users } from "@/db/schema";

export async function GET() {
  const session = await auth();

  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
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
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  return NextResponse.json({ user });
}

export async function PATCH(request: Request) {
  const session = await auth();

  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const allowedFields = ["name", "eatingPlan", "emailReminders", "reminderDay", "reminderTime"];
  const updateData: Record<string, unknown> = {};

  for (const key of allowedFields) {
    if (key in body) {
      updateData[key] = body[key];
    }
  }

  if (Object.keys(updateData).length === 0) {
    return NextResponse.json({ error: "No valid fields to update" }, { status: 400 });
  }

  // Validate name if provided
  if ("name" in updateData) {
    const name = updateData.name;
    if (typeof name !== "string" || name.trim().length === 0) {
      return NextResponse.json({ error: "Name is required" }, { status: 400 });
    }
    if (name.trim().length > 255) {
      return NextResponse.json({ error: "Name must be 255 characters or fewer" }, { status: 400 });
    }
    updateData.name = name.trim();
  }

  // Validate eatingPlan if provided
  if ("eatingPlan" in updateData) {
    const plan = updateData.eatingPlan;
    if (!["3_2_1", "4_2_2", "3_3"].includes(plan as string)) {
      return NextResponse.json({ error: "Invalid eating plan" }, { status: 400 });
    }
  }

  // Build the Drizzle update object with only DB-supported fields
  const drizzleUpdate: Record<string, unknown> = {};
  if ("name" in updateData) {
    drizzleUpdate.name = updateData.name;
  }
  if ("eatingPlan" in updateData) {
    drizzleUpdate.eatingPlan = updateData.eatingPlan;
  }

  // Only hit DB if there are DB fields to update
  if (Object.keys(drizzleUpdate).length > 0) {
    try {
      await db.update(users).set(drizzleUpdate).where(eq(users.id, session.user.id));
    } catch {
      return NextResponse.json({ error: "Failed to save changes. Please try again." }, { status: 500 });
    }
  }

  // Re-fetch the updated user
  const updatedUser = await db.query.users.findFirst({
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

  return NextResponse.json({ user: updatedUser });
}
