import { NextRequest, NextResponse } from "next/server";

import { requireAdmin, handleAuthError } from "@/lib/auth";
import {
  listUsers,
  updateUser,
  listCohorts,
  validateEmailBatch,
  queueInvitation,
  getUserStatusCounts,
} from "@/lib/admin";
import { createInvitation } from "@/lib/invitations";
import { sendEmail } from "@/lib/email/send-email";
import { InvitationEmail } from "@/lib/email/templates/invitation-email";
import { Resend } from "resend";

const resend = new Resend(
  process.env.AUTH_RESEND_KEY ?? process.env.RESEND_API_KEY,
);

function buildRegistrationUrl(token: string): string {
  const baseUrl =
    process.env.NEXTAUTH_URL ??
    process.env.NEXT_PUBLIC_APP_URL ??
    "http://localhost:3000";
  return `${baseUrl}/auth/register?token=${token}`;
}

/**
 * GET /api/admin/users
 * Lists users with search, filtering, and pagination.
 * Query params: search, status, cohortId, page, pageSize
 * Also supports ?action=cohorts to list cohorts and ?action=counts for status counts.
 */
export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
  } catch (error) {
    const authResponse = handleAuthError(error);
    if (authResponse) return authResponse;
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }

  const { searchParams } = new URL(request.url);
  const action = searchParams.get("action");

  if (action === "cohorts") {
    const cohortList = await listCohorts();
    return NextResponse.json({ cohorts: cohortList });
  }

  if (action === "counts") {
    const counts = await getUserStatusCounts();
    return NextResponse.json({ counts });
  }

  const search = searchParams.get("search") ?? undefined;
  const status =
    (searchParams.get("status") as
      | "invited"
      | "active"
      | "inactive"
      | "all") ?? "all";
  const cohortId = searchParams.get("cohortId") ?? undefined;
  const page = parseInt(searchParams.get("page") ?? "1", 10);
  const pageSize = Math.min(
    parseInt(searchParams.get("pageSize") ?? "20", 10),
    100,
  );

  if (!["all", "invited", "active", "inactive"].includes(status)) {
    return NextResponse.json(
      { error: "Invalid status filter" },
      { status: 400 },
    );
  }

  const result = await listUsers({ search, status, cohortId, page, pageSize });
  return NextResponse.json(result);
}

/**
 * PATCH /api/admin/users
 * Updates a user's status or cohort assignment.
 * Body: { userId, status?, cohortId? }
 */
export async function PATCH(request: NextRequest) {
  try {
    await requireAdmin();
  } catch (error) {
    const authResponse = handleAuthError(error);
    if (authResponse) return authResponse;
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }

  let body: { userId: string; status?: string; cohortId?: string | null };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400 },
    );
  }

  if (!body.userId) {
    return NextResponse.json(
      { error: "userId is required" },
      { status: 400 },
    );
  }

  if (
    body.status !== undefined &&
    !["active", "inactive"].includes(body.status)
  ) {
    return NextResponse.json(
      { error: "Status must be 'active' or 'inactive'" },
      { status: 400 },
    );
  }

  try {
    const updated = await updateUser({
      userId: body.userId,
      status: body.status as "active" | "inactive" | undefined,
      cohortId: body.cohortId,
    });
    return NextResponse.json({ user: updated });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

/**
 * POST /api/admin/users/invite
 * Handles single + batch invitations with cohort assignment.
 * Body: { emails: string[], cohortId?: string }
 */
export async function POST(request: NextRequest) {
  let session;
  try {
    session = await requireAdmin();
  } catch (error) {
    const authResponse = handleAuthError(error);
    if (authResponse) return authResponse;
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }

  let body: { emails: string[]; cohortId?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400 },
    );
  }

  if (
    !body.emails ||
    !Array.isArray(body.emails) ||
    body.emails.length === 0
  ) {
    return NextResponse.json(
      { error: "At least one email address is required" },
      { status: 400 },
    );
  }

  const { valid, invalid } = validateEmailBatch(body.emails);

  const results: Array<{
    email: string;
    status: "sent" | "failed" | "queued" | "invalid";
    error?: string;
  }> = [];

  // Add invalid emails to results
  for (const inv of invalid) {
    results.push({
      email: inv.email,
      status: "invalid",
      error: inv.reason,
    });
  }

  let sent = 0;
  let failed = 0;
  let queued = 0;

  for (const email of valid) {
    try {
      const { token } = await createInvitation({
        email,
        invitedBy: session.user.id,
      });

      const registrationUrl = buildRegistrationUrl(token);

      try {
        await sendEmail(resend, {
          to: email,
          subject: "You're invited to join Metabolic Reboot",
          react: InvitationEmail({
            inviteeName: email.split("@")[0],
            inviterName: session.user.name ?? "Your coach",
            registrationUrl,
          }),
        });

        results.push({ email, status: "sent" });
        sent++;
      } catch {
        // Email service down - queue for retry
        await queueInvitation({
          email,
          invitedBy: session.user.id,
          cohortId: body.cohortId,
        });
        results.push({
          email,
          status: "queued",
          error: "Email service unavailable, queued for retry",
        });
        queued++;
      }
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Unknown error";
      results.push({
        email,
        status: "failed",
        error: errorMessage,
      });
      failed++;
    }
  }

  return NextResponse.json(
    {
      sent,
      failed,
      queued,
      invalidCount: invalid.length,
      results,
    },
    { status: 201 },
  );
}
