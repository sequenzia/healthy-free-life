import { NextRequest, NextResponse } from "next/server";

import { requireAdmin, handleAuthError } from "@/lib/auth";
import { resendInvitation } from "@/lib/invitations";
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
 * POST /api/admin/invitations/:id/resend
 * Resends an expired invitation by generating a new token and extending the expiry.
 * Requires admin role.
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  let session;
  try {
    session = await requireAdmin();
  } catch (error) {
    const authResponse = handleAuthError(error);
    if (authResponse) return authResponse;
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }

  const { id } = await params;

  let body: { expiryDays?: number } = {};
  try {
    body = await request.json();
  } catch {
    // Body is optional for resend — defaults are fine
  }

  try {
    const { token, invitation } = await resendInvitation(id, body.expiryDays);

    const registrationUrl = buildRegistrationUrl(token);

    // Attempt to send the invitation email
    let emailSent = false;
    try {
      await sendEmail(resend, {
        to: invitation.email,
        subject: "You're invited to join Metabolic Reboot",
        react: InvitationEmail({
          inviteeName: invitation.email.split("@")[0],
          inviterName: session.user.name ?? "Your coach",
          registrationUrl,
        }),
      });
      emailSent = true;
    } catch {
      // Email delivery failed — invitation renewed but email not sent
      emailSent = false;
    }

    return NextResponse.json({
      invitation: {
        id: invitation.id,
        email: invitation.email,
        status: invitation.status,
        expiresAt: invitation.expiresAt.toISOString(),
        emailSent,
      },
    });
  } catch (err) {
    const errorMessage =
      err instanceof Error ? err.message : "Unknown error";

    if (errorMessage.includes("not found")) {
      return NextResponse.json({ error: errorMessage }, { status: 404 });
    }

    if (errorMessage.includes("Cannot resend")) {
      return NextResponse.json({ error: errorMessage }, { status: 400 });
    }

    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}
