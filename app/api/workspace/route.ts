import { promises as fs } from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import type { Note } from "@/lib/types";
import {
  applyPatch,
  attachmentsDir,
  cleanTitle,
  mutateWorkspace,
  readWorkspace,
  uniqueId,
} from "@/lib/store";

export const revalidate = 0;

function error(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

function storeError(cause: unknown) {
  const message = cause instanceof Error ? cause.message : "The workspace file could not be read or written.";
  return NextResponse.json({ error: message }, { status: 500 });
}

export async function GET() {
  try {
    const workspace = await readWorkspace();
    return NextResponse.json(workspace, {
      headers: { "cache-control": "no-store" },
    });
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
  const title = cleanTitle(raw.title, "Untitled");
  const type: Note["type"] = raw.type === "todo" ? "todo" : "note";
  const content = typeof raw.content === "string" ? raw.content.slice(0, 200000) : "";

  try {
    const result = await mutateWorkspace((workspace) => {
      const existing = workspace.notes.find(
        (candidate) => candidate.title.toLowerCase() === title.toLowerCase(),
      );
      if (existing) return { note: existing, created: false };

      const now = new Date().toISOString();
      const fresh: Note = {
        id: uniqueId(workspace, title),
        title,
        type,
        content,
        tasks: [],
        tags: [],
        pinned: false,
        attachments: [],
        archived: false,
        trashedAt: null,
        created: now,
        updated: now,
      };
      workspace.notes.push(fresh);
      return { note: fresh, created: true };
    });

    return NextResponse.json(result.note, { status: result.created ? 201 : 200 });
  } catch (cause) {
    return storeError(cause);
  }
}

export async function DELETE(request: Request) {
  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!id) return error("A note id is required.");

  const attachmentPattern = /attachments\/([a-zA-Z0-9._-]+)/g;

  try {
    const result = await mutateWorkspace((workspace) => {
      const index = workspace.notes.findIndex((note) => note.id === id);
      if (index < 0) return null;
      const [note] = workspace.notes.splice(index, 1);

      const stillUsed = new Set<string>();
      for (const other of workspace.notes) {
        for (const attachment of other.attachments) stillUsed.add(attachment.file);
        for (const match of other.content.matchAll(attachmentPattern)) stillUsed.add(match[1]);
      }
      const candidates = new Set<string>(note.attachments.map((item) => item.file));
      for (const match of note.content.matchAll(attachmentPattern)) candidates.add(match[1]);

      const files = [...candidates].filter(
        (file) => !stillUsed.has(file) && /^[a-zA-Z0-9._-]+$/.test(file) && !file.startsWith("."),
      );
      return { files };
    });

    if (!result) return error("Note not found.", 404);
    for (const file of result.files) {
      await fs.rm(path.join(attachmentsDir(), file), { force: true }).catch(() => undefined);
    }
    return NextResponse.json({ ok: true });
  } catch (cause) {
    return storeError(cause);
  }
}

export async function PATCH(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return error("Expected a JSON body.");
  }

  const raw = (body ?? {}) as Record<string, unknown>;
  const id = typeof raw.id === "string" ? raw.id : "";
  if (!id) return error("A note id is required.");

  try {
    const updated = await mutateWorkspace((workspace) => {
      const note = workspace.notes.find((candidate) => candidate.id === id);
      if (!note) return null;
      return applyPatch(note, raw.patch);
    });

    if (!updated) return error("Note not found.", 404);
    return NextResponse.json({ note: updated });
  } catch (cause) {
    return storeError(cause);
  }
}
