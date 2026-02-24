import { NextRequest, NextResponse } from "next/server";

import { auth } from "@/auth";
import { getNotifications } from "@/lib/notifications";

export async function GET(request: NextRequest): Promise<NextResponse> {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const limit = Math.min(
    Math.max(parseInt(searchParams.get("limit") ?? "20", 10) || 20, 1),
    100,
  );
  const offset = Math.max(
    parseInt(searchParams.get("offset") ?? "0", 10) || 0,
    0,
  );

  const result = await getNotifications(session.user.id, { limit, offset });

  return NextResponse.json({
    notifications: result.notifications.map((n) => ({
      id: n.id,
      userId: n.userId,
      type: n.type,
      title: n.title,
      body: n.body,
      isRead: n.isRead,
      emailSent: n.emailSent,
      createdAt: n.createdAt.toISOString(),
    })),
    total: result.total,
    unreadCount: result.unreadCount,
    hasMore: result.hasMore,
  });
}
