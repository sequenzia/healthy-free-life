import { NextRequest, NextResponse } from "next/server";

import { requireAdmin, handleAuthError } from "@/lib/auth/session";
import {
  listAdminModules,
  createModule,
  reorderModules,
} from "@/lib/admin/course";

/**
 * GET /api/admin/course
 * List all course modules (including unpublished) for admin.
 */
export async function GET() {
  try {
    await requireAdmin();
  } catch (error) {
    const authResponse = handleAuthError(error);
    if (authResponse) return authResponse;
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }

  const modules = await listAdminModules();

  const prepare = modules.filter((m) => m.phase === "prepare");
  const reboot = modules.filter((m) => m.phase === "reboot");

  return NextResponse.json({ modules, grouped: { prepare, reboot } });
}

/**
 * POST /api/admin/course
 * Create a new course module.
 * Body: { title, description?, phase, unlockDayOffset, contentBody?, videoEmbedCode?, isPublished? }
 */
export async function POST(request: NextRequest) {
  try {
    await requireAdmin();
  } catch (error) {
    const authResponse = handleAuthError(error);
    if (authResponse) return authResponse;
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }

  let body: {
    title?: string;
    description?: string | null;
    phase?: string;
    unlockDayOffset?: number;
    contentBody?: string | null;
    videoEmbedCode?: string | null;
    isPublished?: boolean;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400 },
    );
  }

  if (!body.title || typeof body.title !== "string" || !body.title.trim()) {
    return NextResponse.json(
      { error: "title is required" },
      { status: 400 },
    );
  }

  if (!body.phase || !["prepare", "reboot"].includes(body.phase)) {
    return NextResponse.json(
      { error: "phase must be 'prepare' or 'reboot'" },
      { status: 400 },
    );
  }

  if (body.unlockDayOffset === undefined || typeof body.unlockDayOffset !== "number" || body.unlockDayOffset < 0) {
    return NextResponse.json(
      { error: "unlockDayOffset must be a non-negative number" },
      { status: 400 },
    );
  }

  try {
    const created = await createModule({
      title: body.title.trim(),
      description: body.description ?? null,
      phase: body.phase as "prepare" | "reboot",
      unlockDayOffset: body.unlockDayOffset,
      contentBody: body.contentBody ?? null,
      videoEmbedCode: body.videoEmbedCode ?? null,
      isPublished: body.isPublished ?? false,
    });

    return NextResponse.json({ module: created }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/**
 * PATCH /api/admin/course
 * Bulk reorder modules.
 * Body: { items: Array<{ id: string, sortOrder: number }> }
 */
export async function PATCH(request: NextRequest) {
  try {
    await requireAdmin();
  } catch (error) {
    const authResponse = handleAuthError(error);
    if (authResponse) return authResponse;
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }

  let body: { items?: Array<{ id: string; sortOrder: number }> };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400 },
    );
  }

  if (!body.items || !Array.isArray(body.items) || body.items.length === 0) {
    return NextResponse.json(
      { error: "items array is required" },
      { status: 400 },
    );
  }

  for (const item of body.items) {
    if (!item.id || typeof item.sortOrder !== "number") {
      return NextResponse.json(
        { error: "Each item must have id and sortOrder" },
        { status: 400 },
      );
    }
  }

  try {
    await reorderModules(body.items);
    return NextResponse.json({ success: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
