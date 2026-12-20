import { promises as fs } from "node:fs";
import path from "node:path";
import { normalizeTags } from "./tags";
import type { Attachment, Note, NoteLock, Task, Workspace } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const FILE = path.join(DATA_DIR, "workspace.json");

export function dataDir(): string {
  return DATA_DIR;
}

export function attachmentsDir(): string {
  return path.join(DATA_DIR, "attachments");
}

let queue: Promise<unknown> = Promise.resolve();

function serial<T>(job: () => Promise<T>): Promise<T> {
  const run = queue.then(job, job);
  queue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

function normalizeTask(value: unknown): Task | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;
  if (typeof raw.id !== "string" || typeof raw.text !== "string") return null;
  return { id: raw.id, text: raw.text, done: Boolean(raw.done) };
}

function normalizeAttachment(value: unknown): Attachment | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;
  if (typeof raw.file !== "string" || typeof raw.name !== "string") return null;
  if (!/^[a-zA-Z0-9._-]+$/.test(raw.file) || raw.file.startsWith(".")) return null;
  return {
    file: raw.file,
    name: raw.name.slice(0, 140),
    mime: typeof raw.mime === "string" ? raw.mime : "application/octet-stream",
    size: typeof raw.size === "number" && Number.isFinite(raw.size) ? raw.size : 0,
    created: typeof raw.created === "string" ? raw.created : new Date().toISOString(),
  };
}

function normalizeAttachmentList(value: unknown): Attachment[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const list: Attachment[] = [];
  for (const item of value) {
    const attachment = normalizeAttachment(item);
    if (!attachment || seen.has(attachment.file)) continue;
    seen.add(attachment.file);
    list.push(attachment);
    if (list.length >= 200) break;
  }
  return list;
}

function normalizeLock(value: unknown): NoteLock | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;
  if (typeof raw.salt !== "string" || typeof raw.hash !== "string") return null;
  if (!/^[a-f0-9]{16,128}$/.test(raw.salt) || !/^[a-f0-9]{32,256}$/.test(raw.hash)) return null;
  const iterations =
    typeof raw.iterations === "number" && Number.isFinite(raw.iterations)
      ? Math.max(10000, Math.min(1000000, Math.round(raw.iterations)))
      : 150000;
  return { salt: raw.salt, hash: raw.hash, iterations };
}

function normalizeNote(value: unknown): Note | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;
  if (typeof raw.id !== "string" || typeof raw.title !== "string") return null;
  const note: Note = {
    id: raw.id,
    title: raw.title,
    type: raw.type === "todo" ? "todo" : "note",
    content: typeof raw.content === "string" ? raw.content : "",
    tasks: Array.isArray(raw.tasks)
      ? raw.tasks.map(normalizeTask).filter((task): task is Task => task !== null)
      : [],
    tags: normalizeTags(raw.tags),
    pinned: raw.pinned === true,
    attachments: normalizeAttachmentList(raw.attachments),
    archived: raw.archived === true,
    trashedAt:
      typeof raw.trashedAt === "string" && Number.isFinite(Date.parse(raw.trashedAt))
        ? raw.trashedAt
        : null,
    created: typeof raw.created === "string" ? raw.created : new Date().toISOString(),
    updated: typeof raw.updated === "string" ? raw.updated : new Date().toISOString(),
  };
  const lock = normalizeLock(raw.lock);
  if (lock) note.lock = lock;
  return note;
}

function normalizeWorkspace(value: unknown): Workspace {
  if (!value || typeof value !== "object") return { notes: [] };
  const raw = value as Record<string, unknown>;
  const notes = Array.isArray(raw.notes) ? raw.notes : [];
  return {
    notes: notes.map(normalizeNote).filter((note): note is Note => note !== null),
  };
}

const TRASH_RETENTION_MS = 30 * 24 * 60 * 60 * 1000;

/** Trash keeps a note for 30 days. Expired notes are dropped from the workspace. */
function pruneExpiredTrash(workspace: Workspace): Workspace {
  const now = Date.now();
  return {
    notes: workspace.notes.filter((note) => {
      if (!note.trashedAt) return true;
      const at = Date.parse(note.trashedAt);
      return Number.isNaN(at) || now - at < TRASH_RETENTION_MS;
    }),
  };
}

async function readFile(): Promise<Workspace> {
  let text: string;
  try {
    text = await fs.readFile(FILE, "utf8");
  } catch (error) {
    // A missing file is a fresh vault. Any other read error must surface,
    // so a later save cannot overwrite a file we could not read.
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return { notes: [] };
    throw error;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("data/workspace.json is not valid JSON. Fix the file, then try again.");
  }
  return pruneExpiredTrash(normalizeWorkspace(parsed));
}

/** Write to a temp file first, then swap it in, so a crash cannot leave half a file. */
async function writeFile(workspace: Workspace): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const temp = `${FILE}.${process.pid}.${Date.now().toString(36)}.tmp`;
  try {
    await fs.writeFile(temp, `${JSON.stringify(workspace, null, 2)}\n`, "utf8");
    await fs.rename(temp, FILE);
  } catch (error) {
    await fs.rm(temp, { force: true }).catch(() => undefined);
    throw error;
  }
}

export function readWorkspace(): Promise<Workspace> {
  return serial(() => readFile());
}

export function mutateWorkspace<T>(job: (workspace: Workspace) => T | Promise<T>): Promise<T> {
  return serial(async () => {
    const workspace = await readFile();
    const result = await job(workspace);
    await writeFile(workspace);
    return result;
  });
}

/** Replace the whole workspace, used when a backup is restored. */
export function replaceWorkspace(workspace: Workspace): Promise<Workspace> {
  return serial(async () => {
    const clean = normalizeWorkspace(workspace);
    await writeFile(clean);
    return clean;
  });
}

export function slugify(title: string): string {
  const base = title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return base || "untitled";
}

export function uniqueId(workspace: Workspace, title: string): string {
  const base = slugify(title);
  const taken = new Set(workspace.notes.map((note) => note.id));
  if (!taken.has(base)) return base;
  let n = 2;
  while (taken.has(`${base}-${n}`)) n += 1;
  return `${base}-${n}`;
}

export function cleanTitle(value: unknown, fallback = "Untitled"): string {
  if (typeof value !== "string") return fallback;
  const title = value.replace(/[\[\]\r\n]+/g, " ").trim().slice(0, 120);
  return title || fallback;
}

/** Only these fields can be written from the browser. */
export function applyPatch(note: Note, patch: unknown): Note {
  if (!patch || typeof patch !== "object") return note;
  const raw = patch as Record<string, unknown>;
  let touched = false;

  if (typeof raw.title === "string") {
    note.title = cleanTitle(raw.title, note.title);
    touched = true;
  }
  if (typeof raw.content === "string") {
    note.content = raw.content;
    touched = true;
  }
  if (Array.isArray(raw.tasks)) {
    note.tasks = raw.tasks
      .map(normalizeTask)
      .filter((task): task is Task => task !== null)
      .map((task) => ({ ...task, text: task.text.slice(0, 500) }));
    touched = true;
  }
  if (Array.isArray(raw.tags)) {
    note.tags = normalizeTags(raw.tags);
    touched = true;
  }
  if (typeof raw.pinned === "boolean") {
    note.pinned = raw.pinned;
  }
  if (Array.isArray(raw.attachments)) {
    note.attachments = normalizeAttachmentList(raw.attachments);
  }
  if (typeof raw.archived === "boolean") {
    note.archived = raw.archived;
  }
  if (raw.trashedAt === null) {
    note.trashedAt = null;
  } else if (typeof raw.trashedAt === "string" && Number.isFinite(Date.parse(raw.trashedAt))) {
    note.trashedAt = raw.trashedAt;
  }
  if (raw.lock === null) {
    delete note.lock;
  } else if (raw.lock && typeof raw.lock === "object") {
    const lock = normalizeLock(raw.lock);
    if (lock) note.lock = lock;
  }

  if (touched) note.updated = new Date().toISOString();
  return note;
}
