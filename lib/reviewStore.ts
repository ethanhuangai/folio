import { promises as fs } from "node:fs";
import path from "node:path";
import type { TaskChange, TaskLogAction, TaskLogEntry } from "./review";

/**
 * Local task change log for the end of day review.
 * Stored in data/review-log.json. Never synced. Safe to delete.
 */
const DATA_DIR = path.join(process.cwd(), "data");
const FILE = path.join(DATA_DIR, "review-log.json");
const MAX_ENTRIES = 500;

let queue: Promise<unknown> = Promise.resolve();

function serial<T>(job: () => Promise<T>): Promise<T> {
  const run = queue.then(job, job);
  queue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

const ACTIONS: TaskLogAction[] = ["done", "reopened", "tomorrow"];

function normalizeEntry(value: unknown): TaskLogEntry | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;
  if (typeof raw.noteId !== "string" || typeof raw.taskId !== "string") return null;
  if (!ACTIONS.includes(raw.action as TaskLogAction)) return null;
  if (typeof raw.at !== "string" || !Number.isFinite(Date.parse(raw.at))) return null;
  return {
    noteId: raw.noteId.slice(0, 120),
    taskId: raw.taskId.slice(0, 120),
    text: typeof raw.text === "string" ? raw.text.slice(0, 500) : "",
    action: raw.action as TaskLogAction,
    at: raw.at,
  };
}

async function readFileSafe(): Promise<TaskLogEntry[]> {
  let text: string;
  try {
    text = await fs.readFile(FILE, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    // A damaged or hand-edited log only means less to show.
    return [];
  }
  const raw =
    parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>).entries
      : parsed;
  if (!Array.isArray(raw)) return [];
  return raw
    .map(normalizeEntry)
    .filter((entry): entry is TaskLogEntry => entry !== null)
    .slice(-MAX_ENTRIES);
}

async function writeFile(entries: TaskLogEntry[]): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const temp = `${FILE}.${process.pid}.${Date.now().toString(36)}.tmp`;
  try {
    await fs.writeFile(temp, `${JSON.stringify({ entries }, null, 2)}\n`, "utf8");
    await fs.rename(temp, FILE);
  } catch (error) {
    await fs.rm(temp, { force: true }).catch(() => undefined);
    throw error;
  }
}

export function readReviewLog(): Promise<TaskLogEntry[]> {
  return serial(readFileSafe);
}

export function appendReviewLog(noteId: string, changes: TaskChange[]): Promise<TaskLogEntry[]> {
  return serial(async () => {
    if (changes.length === 0) return [];
    const entries = await readFileSafe();
    const now = Date.now();
    const added: TaskLogEntry[] = changes.map((change, index) => ({
      noteId: noteId.slice(0, 120),
      taskId: change.taskId.slice(0, 120),
      text: change.text.slice(0, 500),
      action: change.action,
      at: new Date(now + index).toISOString(),
    }));
    const next = [...entries, ...added].slice(-MAX_ENTRIES);
    await writeFile(next);
    return added;
  });
}
