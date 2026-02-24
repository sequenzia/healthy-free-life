import { NextRequest, NextResponse } from "next/server";

import { auth } from "@/auth";
import {
  validateAssessmentInput,
  upsertWeeklyAssessment,
  getWeeklyAssessmentHistory,
  computeHecStatus,
} from "@/lib/tracking";

export async function POST(request: NextRequest): Promise<NextResponse> {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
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

  const errors = validateAssessmentInput(body);
  if (errors.length > 0) {
    return NextResponse.json({ errors }, { status: 400 });
  }

  const input = {
    week_of: body.week_of as string,
    hunger: body.hunger as number,
    energy: body.energy as number,
    cravings: body.cravings as number,
    sleep: (body.sleep as number | undefined) ?? null,
    mood: (body.mood as number | undefined) ?? null,
    skin: (body.skin as number | undefined) ?? null,
    digestion: (body.digestion as number | undefined) ?? null,
    pain: (body.pain as number | undefined) ?? null,
    stress_management:
      (body.stress_management as number | undefined) ?? null,
  };

  try {
    const assessment = await upsertWeeklyAssessment(session.user.id, input);

    const totalHec = assessment.totalHec ?? input.hunger + input.energy + input.cravings;

    return NextResponse.json({
      assessment: {
        ...assessment,
        hecStatus: computeHecStatus(totalHec),
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to save assessment. Please try again." },
      { status: 500 },
    );
  }
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const weeksParam = searchParams.get("weeks");
  const parsed = weeksParam !== null ? parseInt(weeksParam, 10) : NaN;
  const weeks = Math.min(
    Math.max(Number.isNaN(parsed) ? 12 : parsed, 1),
    52,
  );

  try {
    const assessments = await getWeeklyAssessmentHistory(
      session.user.id,
      weeks,
    );

    return NextResponse.json({ assessments });
  } catch {
    return NextResponse.json(
      { error: "Failed to retrieve assessments. Please try again." },
      { status: 500 },
    );
  }
}
