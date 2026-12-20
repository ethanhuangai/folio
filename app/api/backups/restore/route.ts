import { NextResponse } from "next/server";
import { restoreBackup } from "@/lib/backup";

export const runtime = "nodejs";
export const revalidate = 0;

function error(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return error("Expected a JSON body.");
  }
  const raw = (body ?? {}) as Record<string, unknown>;
  const id = typeof raw.id === "string" ? raw.id : "";
  if (!id) return error("Choose a backup to restore.");
  if (!/^[a-zA-Z0-9._-]+$/.test(id) || id.startsWith(".")) {
    return error("That backup name is not valid.");
  }

  try {
    const result = await restoreBackup(id);
    return NextResponse.json(result);
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : "The backup could not be restored.";
    const status = /not found/i.test(message) ? 404 : /not valid|damaged|missing/i.test(message) ? 400 : 500;
    return error(message, status);
  }
}
