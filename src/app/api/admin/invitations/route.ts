import { NextRequest, NextResponse } from "next/server";

import { requireAdmin, handleAuthError } from "@/lib/auth";
import { createInvitation, listInvitations } from "@/lib/invitations";
import { validateEmailBatch } from "@/lib/admin";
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
 * POST /api/admin/invitations
 * Creates invitations and sends invitation emails.
 * Supports single and batch invitations with deduplication, email validation,
 * and already-registered skip/report.
 * Requires admin role.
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

  let body: { emails: string[]; expiryDays?: number };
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

  // Validate and deduplicate emails
  const { valid, invalid } = validateEmailBatch(body.emails);

  const results: Array<{
    email: string;
    status: "sent" | "created" | "skipped" | "failed" | "invalid";
    emailSent: boolean;
    error?: string;
    expiresAt?: string;
  }> = [];

  // Report invalid emails
  for (const inv of invalid) {
    results.push({
      email: inv.email,
      status: "invalid",
      emailSent: false,
      error: inv.reason,
    });
  }

  let sent = 0;
  let failed = 0;
  let skipped = 0;

  for (const email of valid) {
    try {
      const { token, invitation } = await createInvitation({
        email,
        invitedBy: session.user.id,
        expiryDays: body.expiryDays,
      });

      const registrationUrl = buildRegistrationUrl(token);

      // Attempt to send the invitation email
      let emailSent = false;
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
        emailSent = true;
      } catch {
        // Email delivery failed — invitation created but email not sent
        emailSent = false;
      }

      results.push({
        email,
        status: emailSent ? "sent" : "created",
        emailSent,
        expiresAt: invitation.expiresAt.toISOString(),
      });
      sent++;
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Unknown error";

      // Skip already-registered or already-pending emails — report them
      if (
        errorMessage.includes("already registered") ||
        errorMessage.includes("pending invitation already exists")
      ) {
        results.push({
          email,
          status: "skipped",
          emailSent: false,
          error: errorMessage,
        });
        skipped++;
      } else {
        results.push({
          email,
          status: "failed",
          emailSent: false,
          error: errorMessage,
        });
        failed++;
      }
    }
  }

  return NextResponse.json(
    {
      sent,
      failed,
      skipped,
      invalidCount: invalid.length,
      results,
    },
    { status: 201 },
  );
}

/**
 * GET /api/admin/invitations?status=pending|accepted|expired|all
 * Lists invitations with optional status filter.
 * Requires admin role.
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
  const statusFilter = searchParams.get("status") ?? "all";

  if (!["all", "pending", "accepted", "expired"].includes(statusFilter)) {
    return NextResponse.json(
      {
        error:
          "Invalid status filter. Must be: all, pending, accepted, or expired",
      },
      { status: 400 },
    );
  }

  const invitationList = await listInvitations(
    statusFilter as "all" | "pending" | "accepted" | "expired",
  );

  return NextResponse.json({ invitations: invitationList });
}
