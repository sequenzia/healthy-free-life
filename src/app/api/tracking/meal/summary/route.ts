import { NextRequest, NextResponse } from "next/server";

import { auth } from "@/auth";
import { getMonthlySummary } from "@/lib/tracking/meal-queries";

export async function GET(request: NextRequest): Promise<NextResponse> {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const yearParam = searchParams.get("year");
  const monthParam = searchParams.get("month");

  // Default to current month
  const now = new Date();
  const year = yearParam ? parseInt(yearParam, 10) : now.getFullYear();
  const month = monthParam ? parseInt(monthParam, 10) : now.getMonth() + 1;

  if (isNaN(year) || year < 2000 || year > 2100) {
    return NextResponse.json(
      { error: "Invalid year. Must be between 2000 and 2100" },
      { status: 400 },
    );
  }

  if (isNaN(month) || month < 1 || month > 12) {
    return NextResponse.json(
      { error: "Invalid month. Must be between 1 and 12" },
      { status: 400 },
    );
  }

  try {
    const summary = await getMonthlySummary(session.user.id, year, month);

    return NextResponse.json({
      year,
      month,
      days: summary,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to retrieve monthly summary" },
      { status: 500 },
    );
  }
}
