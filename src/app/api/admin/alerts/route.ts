import { NextRequest, NextResponse } from "next/server";

import { requireAdmin, handleAuthError } from "@/lib/auth";
import {
  listAdminAlerts,
  getAdminAlertCount,
  dismissAlert,
  dismissAllAlerts,
} from "@/lib/admin";
import type { AlertSubtype } from "@/lib/admin";

const VALID_SUBTYPES = ["all", "inactive", "hec_decline", "stuck_scenario"] as const;

/**
 * GET /api/admin/alerts
 * Lists admin alerts with filtering and pagination.
 * Query params: subtype, page, pageSize, includeRead
 * Also supports ?action=count for unread alert count (nav badge).
 */
export async function GET(request: NextRequest) {
  let session;
  try {
    session = await requireAdmin();
  } catch (error) {
    const authResponse = handleAuthError(error);
    if (authResponse) return authResponse;
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }

  const { searchParams } = new URL(request.url);
  const action = searchParams.get("action");

  // Return just the unread count for the nav badge
  if (action === "count") {
    const count = await getAdminAlertCount(session.user.id);
    return NextResponse.json({ count });
  }

  const subtype = (searchParams.get("subtype") ?? "all") as AlertSubtype | "all";
  const page = Math.max(1, parseInt(searchParams.get("page") ?? "1", 10));
  const pageSize = Math.min(
    Math.max(1, parseInt(searchParams.get("pageSize") ?? "20", 10)),
    100,
  );
  const includeRead = searchParams.get("includeRead") !== "false";

  if (!VALID_SUBTYPES.includes(subtype as (typeof VALID_SUBTYPES)[number])) {
    return NextResponse.json(
      { error: "Invalid subtype filter. Valid values: all, inactive, hec_decline, stuck_scenario" },
      { status: 400 },
    );
  }

  const result = await listAdminAlerts(session.user.id, {
    subtype,
    page,
    pageSize,
    includeRead,
  });

  return NextResponse.json(result);
}

/**
 * PATCH /api/admin/alerts
 * Dismiss (acknowledge) alert(s).
 * Body: { alertId: string } for single, or { action: "dismiss_all" } for all.
 */
export async function PATCH(request: NextRequest) {
  let session;
  try {
    session = await requireAdmin();
  } catch (error) {
    const authResponse = handleAuthError(error);
    if (authResponse) return authResponse;
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }

  let body: { alertId?: string; action?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400 },
    );
  }

  // Dismiss all alerts
  if (body.action === "dismiss_all") {
    const count = await dismissAllAlerts(session.user.id);
    return NextResponse.json({ dismissed: count });
  }

  // Dismiss single alert
  if (!body.alertId) {
    return NextResponse.json(
      { error: "alertId is required" },
      { status: 400 },
    );
  }

  const dismissed = await dismissAlert(body.alertId, session.user.id);
  if (!dismissed) {
    return NextResponse.json(
      { error: "Alert not found" },
      { status: 404 },
    );
  }

  return NextResponse.json({ dismissed: true });
}
