import { NextResponse } from "next/server";
import { readTemplates, writeTemplates } from "@/lib/templateStore";
import { normalizeTemplates } from "@/lib/templates";

export const revalidate = 0;

function error(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function GET() {
  try {
    const templates = await readTemplates();
    return NextResponse.json(
      { templates },
      { headers: { "cache-control": "no-store" } },
    );
  } catch (cause) {
    return error(
      cause instanceof Error ? cause.message : "Templates could not be read.",
      500,
    );
  }
}

export async function PUT(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return error("Expected a JSON body.");
  }

  const raw = (body ?? {}) as Record<string, unknown>;
  if (!Array.isArray(raw.templates)) return error("Expected a templates list.");

  try {
    const templates = await writeTemplates(normalizeTemplates(raw.templates));
    return NextResponse.json({ templates });
  } catch (cause) {
    return error(
      cause instanceof Error ? cause.message : "Templates could not be saved.",
      500,
    );
  }
}
