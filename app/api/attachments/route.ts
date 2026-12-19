import { randomBytes } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { MAX_ATTACHMENT_BYTES, mimeFromName } from "@/lib/attachments";
import { attachmentsDir } from "@/lib/store";
import type { Attachment } from "@/lib/types";

export const runtime = "nodejs";
export const revalidate = 0;

function error(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(request: Request) {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return error("Expected a file upload.");
  }

  const value = form.get("file");
  if (!(value instanceof File)) return error("Choose a file to attach.");
  if (value.size === 0) return error("The file is empty.");
  if (value.size > MAX_ATTACHMENT_BYTES) return error("Files up to 25 MB are supported.", 413);

  const rawName = (value.name || "attachment").replace(/[\\/\r\n\0]/g, "_").trim();
  const original = (rawName || "attachment").slice(0, 140);
  const dot = original.lastIndexOf(".");
  const rawExt = dot > 0 ? original.slice(dot) : "";
  const ext = rawExt.toLowerCase().replace(/[^.a-z0-9]/g, "").slice(0, 12);
  const stem =
    original
      .slice(0, dot > 0 ? dot : original.length)
      .normalize("NFKD")
      .replace(/[^a-zA-Z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "file";
  const file = `${randomBytes(4).toString("hex")}-${stem}${ext}`;

  try {
    const dir = attachmentsDir();
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(path.join(dir, file), Buffer.from(await value.arrayBuffer()), {
      flag: "wx",
    });
    const attachment: Attachment = {
      file,
      name: original,
      mime: value.type && value.type !== "application/octet-stream" ? value.type : mimeFromName(file),
      size: value.size,
      created: new Date().toISOString(),
    };
    return NextResponse.json(attachment, { status: 201 });
  } catch {
    return error("Could not save the attachment.", 500);
  }
}
