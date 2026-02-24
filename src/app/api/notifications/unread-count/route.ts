import { NextResponse } from "next/server";

import { auth } from "@/auth";
import { getUnreadCount } from "@/lib/notifications";

export async function GET(): Promise<NextResponse> {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const unreadCount = await getUnreadCount(session.user.id);

  return NextResponse.json({ unreadCount });
}
