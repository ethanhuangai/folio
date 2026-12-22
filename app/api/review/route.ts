import { NextResponse } from "next/server";
import type { TaskChange, TaskLogAction } from "@/lib/review";
import { appendReviewLog, readReviewLog } from "@/lib/reviewStore";

export const revalidate = 0;

const ACTIONS: TaskLogAction[] = ["done", "reopened", "tomorrow"];

function error(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

function storeError(cause: unknown) {
  const message =
    cause instanceof Error ? cause.message : "The review log could not be read or written.";
  return NextResponse.json({ error: message }, { status: 500 });
}

export async function GET() {
  try {
    const entries = await readReviewLog();
    return NextResponse.json({ entries }, { headers: { "cache-control": "no-store" } });
  } catch (cause) {
    return storeError(cause);
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return error("Expected a JSON body.");
  }

  const raw = (body ?? {}) as Record<string, unknown>;
  const noteId = typeof raw.noteId === "string" ? raw.noteId : "";
  if (!noteId) return error("A note id is required.");

  const rawChanges = Array.isArray(raw.changes) ? raw.changes : [];
  const changes: TaskChange[] = [];
  for (const item of rawChanges.slice(0, 50)) {
    if (!item || typeof item !== "object") continue;
    const change = item as Record<string, unknown>;
    if (typeof change.taskId !== "string") continue;
    if (!ACTIONS.includes(change.action as TaskLogAction)) continue;
    changes.push({
      taskId: change.taskId,
      text: typeof change.text === "string" ? change.text : "",
      action: change.action as TaskLogAction,
    });
  }

  try {
    const entries = await appendReviewLog(noteId, changes);
    return NextResponse.json({ entries }, { status: 201 });
  } catch (cause) {
    return storeError(cause);
  }
}
