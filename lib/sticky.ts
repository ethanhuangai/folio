import type { StickyMode, StickyNote, Task } from "./types";

/** Sticky notes are small paper slips kept apart from the note vault. */
export const STICKY_MAX_NOTES = 50;
export const STICKY_TEXT_MAX = 20000;
export const STICKY_MAX_TASKS = 200;

export function stickyTaskId(): string {
  return `st-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function emptyStickyTask(): Task {
  return { id: stickyTaskId(), text: "", done: false };
}

export function newStickyNote(): StickyNote {
  const now = new Date().toISOString();
  return {
    id: `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    mode: "text",
    text: "",
    tasks: [],
    created: now,
    updated: now,
  };
}

function normalizeStickyTask(value: unknown): Task | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;
  if (typeof raw.id !== "string" || typeof raw.text !== "string") return null;
  return {
    id: raw.id.slice(0, 80),
    text: raw.text.slice(0, 500),
    done: raw.done === true,
  };
}

function normalizeStickyNote(value: unknown): StickyNote | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;
  if (typeof raw.id !== "string" || !/^[a-zA-Z0-9._-]{1,80}$/.test(raw.id)) return null;
  const mode: StickyMode = raw.mode === "tasks" ? "tasks" : "text";
  const created =
    typeof raw.created === "string" && Number.isFinite(Date.parse(raw.created))
      ? raw.created
      : new Date().toISOString();
  const updated =
    typeof raw.updated === "string" && Number.isFinite(Date.parse(raw.updated))
      ? raw.updated
      : created;
  return {
    id: raw.id,
    mode,
    text: typeof raw.text === "string" ? raw.text.slice(0, STICKY_TEXT_MAX) : "",
    tasks: Array.isArray(raw.tasks)
      ? raw.tasks
          .map(normalizeStickyTask)
          .filter((task): task is Task => task !== null)
          .slice(0, STICKY_MAX_TASKS)
      : [],
    created,
    updated,
  };
}

export function normalizeStickyNotes(value: unknown): StickyNote[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const notes: StickyNote[] = [];
  for (const item of value) {
    const note = normalizeStickyNote(item);
    if (!note || seen.has(note.id)) continue;
    seen.add(note.id);
    notes.push(note);
    if (notes.length >= STICKY_MAX_NOTES) break;
  }
  return notes;
}

/** First non-empty line, used for the stack tab label. */
export function stickyPreview(note: StickyNote): string {
  if (note.mode === "tasks") {
    const first = note.tasks.find((task) => task.text.trim());
    return first ? first.text.trim() : "";
  }
  const line = note.text.split(/\r?\n/).find((candidate) => candidate.trim());
  return line ? line.trim() : "";
}
