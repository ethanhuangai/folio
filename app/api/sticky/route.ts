import { NextResponse } from "next/server";
import { readStickyNotes, writeStickyNotes } from "@/lib/stickyStore";

export const revalidate = 0;

function error(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

function storeError(cause: unknown) {
  const message =
    cause instanceof Error ? cause.message : "Sticky notes could not be read or written.";
  return NextResponse.json({ error: message }, { status: 500 });
}

export async function GET() {
  try {
    const notes = await readStickyNotes();
    return NextResponse.json({ notes }, { headers: { "cache-control": "no-store" } });
  } catch (cause) {
    return storeError(cause);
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
  if (!Array.isArray(raw.notes)) return error("Expected a sticky notes list.");

  try {
    const notes = await writeStickyNotes(raw.notes);
    return NextResponse.json({ notes });
  } catch (cause) {
    return storeError(cause);
  }
}
