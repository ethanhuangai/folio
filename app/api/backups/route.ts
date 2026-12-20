import { NextResponse } from "next/server";
import { createBackup, listBackups, type BackupKind } from "@/lib/backup";

export const runtime = "nodejs";
export const revalidate = 0;

function error(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function GET() {
  try {
    const backups = await listBackups();
    return NextResponse.json({ backups }, { headers: { "cache-control": "no-store" } });
  } catch (cause) {
    return error(
      cause instanceof Error ? cause.message : "Backups could not be read.",
      500,
    );
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    body = {};
  }
  const raw = (body ?? {}) as Record<string, unknown>;
  const kind: BackupKind = raw.kind === "auto" ? "auto" : "manual";
  const note =
    typeof raw.note === "string" && raw.note.trim()
      ? raw.note.trim().slice(0, 160)
      : kind === "auto"
        ? "Daily backup"
        : "Manual backup";
  const settings =
    raw.settings && typeof raw.settings === "object" && !Array.isArray(raw.settings)
      ? (raw.settings as Record<string, string>)
      : undefined;

  try {
    const result = await createBackup(kind, note, settings);
    return NextResponse.json(result);
  } catch (cause) {
    return error(
      cause instanceof Error ? cause.message : "The backup could not be saved.",
      500,
    );
  }
}
