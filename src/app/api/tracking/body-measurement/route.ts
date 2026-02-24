import { NextRequest, NextResponse } from "next/server";

import { handleAuthError, requireAuth } from "@/lib/auth/session";
import {
  validateMeasurementInput,
  upsertBodyMeasurement,
  getBodyMeasurementHistory,
} from "@/lib/tracking/body-measurement";

/**
 * POST /api/tracking/body-measurement
 * Create or update body measurements for a given week (upsert on user_id + week_of).
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  let session;
  try {
    session = await requireAuth();
  } catch (error) {
    const authResponse = handleAuthError(error);
    if (authResponse) return authResponse as NextResponse;
    return NextResponse.json(
      { error: "Authentication failed" },
      { status: 500 },
    );
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400 },
    );
  }

  const validation = validateMeasurementInput(body);

  if (validation.errors.length > 0) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid measurement values",
          details: validation.errors,
        },
      },
      { status: 400 },
    );
  }

  try {
    const result = await upsertBodyMeasurement(session.user.id, {
      week_of: body.week_of as string,
      weight: body.weight as number | null | undefined,
      bust: body.bust as number | null | undefined,
      waist: body.waist as number | null | undefined,
      hips: body.hips as number | null | undefined,
      chest: body.chest as number | null | undefined,
      upper_arm_left: body.upper_arm_left as number | null | undefined,
      upper_arm_right: body.upper_arm_right as number | null | undefined,
      thigh_left: body.thigh_left as number | null | undefined,
      thigh_right: body.thigh_right as number | null | undefined,
    });

    const response: Record<string, unknown> = { ...result.measurement };
    if (result.warnings.length > 0) {
      response.warnings = result.warnings;
    }

    return NextResponse.json(response);
  } catch {
    return NextResponse.json(
      { error: "Failed to save measurement. Please try again." },
      { status: 500 },
    );
  }
}

/**
 * GET /api/tracking/body-measurement
 * Retrieve measurement history with computed totals and week-over-week changes.
 * Query params: ?weeks=N (default 12)
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  let session;
  try {
    session = await requireAuth();
  } catch (error) {
    const authResponse = handleAuthError(error);
    if (authResponse) return authResponse as NextResponse;
    return NextResponse.json(
      { error: "Authentication failed" },
      { status: 500 },
    );
  }

  const { searchParams } = new URL(request.url);
  const weeksParam = searchParams.get("weeks");
  const parsed = weeksParam !== null ? parseInt(weeksParam, 10) : NaN;
  const weeks = Math.min(
    Math.max(Number.isNaN(parsed) ? 12 : parsed, 1),
    104,
  );

  try {
    const result = await getBodyMeasurementHistory(session.user.id, weeks);
    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "Failed to retrieve measurements. Please try again." },
      { status: 500 },
    );
  }
}
