import { NextResponse } from "next/server";

import { auth } from "@/auth";
import { markAllNotificationsAsRead } from "@/lib/notifications";

export async function POST(): Promise<NextResponse> {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const count = await markAllNotificationsAsRead(session.user.id);

  return NextResponse.json({ success: true, count });
}
