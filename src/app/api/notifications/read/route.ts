import { NextRequest, NextResponse } from "next/server";

import { auth } from "@/auth";
import { markNotificationAsRead } from "@/lib/notifications";

export async function POST(request: NextRequest): Promise<NextResponse> {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as { notificationId?: string };
  if (!body.notificationId || typeof body.notificationId !== "string") {
    return NextResponse.json(
      { error: "notificationId is required" },
      { status: 400 },
    );
  }

  const updated = await markNotificationAsRead(
    body.notificationId,
    session.user.id,
  );

  if (!updated) {
    return NextResponse.json(
      { error: "Notification not found" },
      { status: 404 },
    );
  }

  return NextResponse.json({ success: true });
}
