import { promises as fs } from "node:fs";
import path from "node:path";
import { normalizeStickyNotes } from "./sticky";
import type { StickyNote } from "./types";

/**
 * Sticky notes live in data/sticky-notes.json, apart from the note vault.
 * The file is local, never synced and ignored by Git.
 */
const DATA_DIR = path.join(process.cwd(), "data");
const FILE = path.join(DATA_DIR, "sticky-notes.json");

let queue: Promise<unknown> = Promise.resolve();

function serial<T>(job: () => Promise<T>): Promise<T> {
  const run = queue.then(job, job);
  queue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

async function readFileSafe(): Promise<StickyNote[]> {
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
    throw new Error("data/sticky-notes.json is not valid JSON. Fix the file, then try again.");
  }
  const raw =
    parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>).notes
      : parsed;
  return normalizeStickyNotes(raw);
}

async function writeFile(notes: StickyNote[]): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const temp = `${FILE}.${process.pid}.${Date.now().toString(36)}.tmp`;
  try {
    await fs.writeFile(temp, `${JSON.stringify({ notes }, null, 2)}\n`, "utf8");
    await fs.rename(temp, FILE);
  } catch (error) {
    await fs.rm(temp, { force: true }).catch(() => undefined);
    throw error;
  }
}

export function readStickyNotes(): Promise<StickyNote[]> {
  return serial(readFileSafe);
}

export function writeStickyNotes(notes: unknown): Promise<StickyNote[]> {
  return serial(async () => {
    const clean = normalizeStickyNotes(notes);
    await writeFile(clean);
    return clean;
  });
}
