import { randomBytes } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { attachmentsDir, dataDir, readWorkspace, replaceWorkspace } from "./store";
import { readTemplates, writeTemplates } from "./templateStore";
import { normalizeTemplates } from "./templates";
import type { Workspace } from "./types";

export const MAX_BACKUPS = 10;
const DAY_MS = 24 * 60 * 60 * 1000;

export type BackupKind = "auto" | "manual" | "safety";

export type BackupInfo = {
  id: string;
  createdAt: string;
  kind: BackupKind;
  note: string;
  size: number;
  counts: { notes: number; attachments: number; templates: number };
  settings?: Record<string, string>;
};

export type BackupList = {
  backups: BackupInfo[];
};

export type CreateResult = {
  backup: BackupInfo | null;
  skipped: boolean;
  backups: BackupInfo[];
};

export type RestoreResult = {
  ok: true;
  settings: Record<string, string> | null;
  safety: BackupInfo;
  backups: BackupInfo[];
};

function backupsDir(): string {
  return path.join(dataDir(), "backups");
}

function validId(id: string): boolean {
  return /^[a-zA-Z0-9._-]+$/.test(id) && !id.startsWith(".");
}

function validFile(file: string): boolean {
  return /^[a-zA-Z0-9._-]+$/.test(file) && !file.startsWith(".");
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

function cleanSettings(value: unknown): Record<string, string> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const out: Record<string, string> = {};
  let count = 0;
  for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
    if (count >= 20) break;
    if (!/^[a-zA-Z0-9._-]{1,40}$/.test(key)) continue;
    if (typeof entry !== "string") continue;
    out[key] = entry.slice(0, 500);
    count += 1;
  }
  return out;
}

function parseInfo(raw: unknown, fallbackId: string): BackupInfo | null {
  if (!raw || typeof raw !== "object") return null;
  const value = raw as Record<string, unknown>;
  const kind: BackupKind =
    value.kind === "auto" || value.kind === "manual" || value.kind === "safety"
      ? value.kind
      : "manual";
  if (typeof value.createdAt !== "string" || Number.isNaN(Date.parse(value.createdAt))) {
    return null;
  }
  const counts =
    value.counts && typeof value.counts === "object"
      ? (value.counts as Record<string, unknown>)
      : {};
  const info: BackupInfo = {
    id: typeof value.id === "string" && validId(value.id) ? value.id : fallbackId,
    createdAt: value.createdAt,
    kind,
    note: typeof value.note === "string" ? value.note.slice(0, 160) : "",
    size:
      typeof value.size === "number" && Number.isFinite(value.size) ? Math.max(0, value.size) : 0,
    counts: {
      notes: typeof counts.notes === "number" ? counts.notes : 0,
      attachments: typeof counts.attachments === "number" ? counts.attachments : 0,
      templates: typeof counts.templates === "number" ? counts.templates : 0,
    },
  };
  if (value.settings && typeof value.settings === "object") {
    const settings = cleanSettings(value.settings);
    if (Object.keys(settings).length > 0) info.settings = settings;
  }
  return info;
}

export async function listBackups(): Promise<BackupInfo[]> {
  const dir = backupsDir();
  let entries: import("node:fs").Dirent[] = [];
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
  const list: BackupInfo[] = [];
  for (const entry of entries) {
    if (!entry.isDirectory() || !validId(entry.name)) continue;
    try {
      const text = await fs.readFile(path.join(dir, entry.name, "manifest.json"), "utf8");
      const info = parseInfo(JSON.parse(text), entry.name);
      if (info) list.push(info);
    } catch {
      // Ignore a broken backup folder instead of hiding the rest.
    }
  }
  return list.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

async function listAttachmentNames(): Promise<string[]> {
  try {
    const entries = await fs.readdir(attachmentsDir(), { withFileTypes: true });
    return entries
      .filter((entry) => entry.isFile() && validFile(entry.name))
      .map((entry) => entry.name);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}

async function pruneBackups(): Promise<void> {
  const dir = backupsDir();
  const backups = await listBackups();
  for (const old of backups.slice(MAX_BACKUPS)) {
    await fs.rm(path.join(dir, old.id), { recursive: true, force: true }).catch(() => undefined);
  }
}

async function makeBackup(kind: BackupKind, note: string, settings?: Record<string, string>): Promise<BackupInfo> {
  const workspace = await readWorkspace();
  const templates = await readTemplates();
  const root = backupsDir();
  await fs.mkdir(root, { recursive: true });

  const now = new Date();
  const stamp = now.toISOString().replace(/[:.]/g, "-");
  const id = `${stamp}-${randomBytes(2).toString("hex")}`;
  const dir = path.join(root, id);
  const attachmentTarget = path.join(dir, "attachments");
  await fs.mkdir(attachmentTarget, { recursive: true });

  let size = 0;
  const workspaceText = `${JSON.stringify(workspace, null, 2)}\n`;
  const templatesText = `${JSON.stringify({ templates }, null, 2)}\n`;
  await fs.writeFile(path.join(dir, "workspace.json"), workspaceText, "utf8");
  await fs.writeFile(path.join(dir, "templates.json"), templatesText, "utf8");
  size += Buffer.byteLength(workspaceText) + Buffer.byteLength(templatesText);

  const files = await listAttachmentNames();
  for (const file of files) {
    try {
      const data = await fs.readFile(path.join(attachmentsDir(), file));
      await fs.writeFile(path.join(attachmentTarget, file), data);
      size += data.byteLength;
    } catch {
      // Skip a file that vanished. The rest of the backup still succeeds.
    }
  }

  const cleanSnapshot = cleanSettings(settings);
  const info: BackupInfo = {
    id,
    createdAt: now.toISOString(),
    kind,
    note: note.slice(0, 160),
    size,
    counts: {
      notes: workspace.notes.length,
      attachments: files.length,
      templates: templates.length,
    },
    ...(Object.keys(cleanSnapshot).length > 0 ? { settings: cleanSnapshot } : {}),
  };
  const manifestText = `${JSON.stringify(info, null, 2)}\n`;
  size += Buffer.byteLength(manifestText);
  info.size = size;
  await fs.writeFile(path.join(dir, "manifest.json"), `${JSON.stringify(info, null, 2)}\n`, "utf8");

  await pruneBackups();
  return info;
}

/** Create a backup now. Auto backups skip if the newest backup is under a day old. */
export function createBackup(
  kind: BackupKind,
  note: string,
  settings?: Record<string, string>,
): Promise<CreateResult> {
  return serial(async () => {
    if (kind === "auto") {
      const existing = await listBackups();
      const newest = existing[0];
      if (newest && Date.now() - Date.parse(newest.createdAt) < DAY_MS) {
        return { backup: null, skipped: true, backups: existing };
      }
    }
    const backup = await makeBackup(kind, note, settings);
    return { backup, skipped: false, backups: await listBackups() };
  });
}

/** Restore one backup. Current data is saved as a safety backup first. */
export function restoreBackup(id: string): Promise<RestoreResult> {
  return serial(async () => {
    if (!validId(id)) throw new Error("That backup name is not valid.");
    const dir = path.join(backupsDir(), id);
    let manifestText: string;
    try {
      manifestText = await fs.readFile(path.join(dir, "manifest.json"), "utf8");
    } catch {
      throw new Error("That backup was not found.");
    }
    const info = parseInfo(JSON.parse(manifestText), id);
    if (!info) throw new Error("That backup is not valid.");

    let workspaceText: string;
    try {
      workspaceText = await fs.readFile(path.join(dir, "workspace.json"), "utf8");
    } catch {
      throw new Error("That backup is missing its notes file.");
    }
    let workspaceData: Workspace;
    try {
      const parsed = JSON.parse(workspaceText) as unknown;
      if (!parsed || typeof parsed !== "object" || !Array.isArray((parsed as Workspace).notes)) {
        throw new Error("bad workspace");
      }
      workspaceData = parsed as Workspace;
    } catch {
      throw new Error("That backup's notes file is damaged.");
    }

    let templatesRaw: unknown = null;
    try {
      const parsed = JSON.parse(await fs.readFile(path.join(dir, "templates.json"), "utf8")) as unknown;
      if (parsed && typeof parsed === "object" && Array.isArray((parsed as { templates?: unknown }).templates)) {
        templatesRaw = (parsed as { templates: unknown }).templates;
      }
    } catch {
      // Templates are optional in a backup.
    }

    const label = new Date(info.createdAt).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
    const safety = await makeBackup("safety", `Before restoring the backup from ${label}`);

    await replaceWorkspace(workspaceData);
    if (templatesRaw) {
      await writeTemplates(normalizeTemplates(templatesRaw));
    }

    const backupAttachments = path.join(dir, "attachments");
    let attached: string[] = [];
    try {
      const entries = await fs.readdir(backupAttachments, { withFileTypes: true });
      attached = entries
        .filter((entry) => entry.isFile() && validFile(entry.name))
        .map((entry) => entry.name);
    } catch {
      attached = [];
    }
    if (attached.length > 0) {
      const target = attachmentsDir();
      await fs.mkdir(target, { recursive: true });
      for (const file of attached) {
        try {
          const data = await fs.readFile(path.join(backupAttachments, file));
          await fs.writeFile(path.join(target, file), data);
        } catch {
          // Skip a file that cannot be copied. The rest of the restore works.
        }
      }
    }

    return {
      ok: true,
      settings: info.settings ?? null,
      safety,
      backups: await listBackups(),
    };
  });
}
