import { NextRequest, NextResponse } from "next/server";

import { registerWithPassword } from "@/lib/invitations/register";

/**
 * POST /api/auth/register
 * Registers a new user with email/password using an invitation token.
 * Public endpoint (user is not yet registered).
 */
export async function POST(request: NextRequest) {
  let body: { token: string; name: string; email: string; password: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid request body" },
      { status: 400 },
    );
  }

  const { token, name, email, password } = body;

  if (!token || !name || !email || !password) {
    return NextResponse.json(
      { success: false, error: "All fields are required" },
      { status: 400 },
    );
  }

  const result = await registerWithPassword({ token, name, email, password });

  if (!result.success) {
    return NextResponse.json(
      { success: false, error: result.error },
      { status: 400 },
    );
  }

  return NextResponse.json(
    { success: true, userId: result.userId },
    { status: 201 },
  );
}
