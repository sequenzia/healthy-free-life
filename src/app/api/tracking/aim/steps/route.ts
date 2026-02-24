import { NextRequest, NextResponse } from "next/server";

import { handleAuthError, requireAuth } from "@/lib/auth/session";
import {
  getStepsWithCompletions,
  markStepTried,
  unmarkStepTried,
  getModificationStepById,
} from "@/lib/aim";
import type { AimScenario } from "@/lib/tracking/aim-detection";

/**
 * GET /api/tracking/aim/steps?scenario=N
 * Retrieve modification steps for a given scenario with user completion status.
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
  const scenarioParam = searchParams.get("scenario");

  if (!scenarioParam) {
    return NextResponse.json(
      {
        error: {
          code: "MISSING_PARAMETER",
          message: "scenario query parameter is required",
        },
      },
      { status: 400 },
    );
  }

  const parsed = parseInt(scenarioParam, 10);
  if (Number.isNaN(parsed) || parsed < 1 || parsed > 4) {
    return NextResponse.json(
      {
        error: {
          code: "INVALID_PARAMETER",
          message: "scenario must be an integer between 1 and 4",
        },
      },
      { status: 400 },
    );
  }

  const scenario = parsed as AimScenario;

  try {
    const steps = await getStepsWithCompletions(session.user.id, scenario);
    return NextResponse.json({ scenario, steps });
  } catch {
    return NextResponse.json(
      { error: "Failed to retrieve modification steps. Please try again." },
      { status: 500 },
    );
  }
}

/**
 * POST /api/tracking/aim/steps
 * Toggle a modification step as tried/untried.
 * Body: { stepId: string, tried: boolean }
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
      {
        error: {
          code: "INVALID_BODY",
          message: "Invalid request body",
        },
      },
      { status: 400 },
    );
  }

  const { stepId, tried } = body;

  if (typeof stepId !== "string" || stepId.trim().length === 0) {
    return NextResponse.json(
      {
        error: {
          code: "INVALID_PARAMETER",
          message: "stepId must be a non-empty string",
        },
      },
      { status: 400 },
    );
  }

  if (typeof tried !== "boolean") {
    return NextResponse.json(
      {
        error: {
          code: "INVALID_PARAMETER",
          message: "tried must be a boolean",
        },
      },
      { status: 400 },
    );
  }

  const step = getModificationStepById(stepId);
  if (!step) {
    return NextResponse.json(
      {
        error: {
          code: "NOT_FOUND",
          message: `Unknown modification step: ${stepId}`,
        },
      },
      { status: 404 },
    );
  }

  try {
    if (tried) {
      const result = await markStepTried(session.user.id, stepId);
      return NextResponse.json(result);
    } else {
      const result = await unmarkStepTried(session.user.id, stepId);
      return NextResponse.json(result);
    }
  } catch {
    return NextResponse.json(
      { error: "Failed to update step completion. Please try again." },
      { status: 500 },
    );
  }
}
