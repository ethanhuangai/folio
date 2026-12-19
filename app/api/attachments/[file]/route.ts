import { promises as fs } from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { mimeFromName } from "@/lib/attachments";
import { attachmentsDir } from "@/lib/store";

export const runtime = "nodejs";
export const revalidate = 0;

function validFile(file: string): boolean {
  return /^[a-zA-Z0-9._-]+$/.test(file) && !file.startsWith(".");
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ file: string }> },
) {
  const { file } = await params;
  if (!validFile(file)) return NextResponse.json({ error: "Not found." }, { status: 404 });

  try {
    const data = await fs.readFile(path.join(attachmentsDir(), file));
    const download = new URL(request.url).searchParams.get("download") === "1";
    const mime = mimeFromName(file);
    return new Response(new Uint8Array(data), {
      headers: {
        "content-type": mime,
        "content-length": String(data.byteLength),
        "cache-control": "private, max-age=3600",
        "content-disposition": `${download ? "attachment" : "inline"}; filename*=UTF-8''${encodeURIComponent(file)}`,
        "x-content-type-options": "nosniff",
      },
    });
  } catch {
    return NextResponse.json({ error: "Attachment not found." }, { status: 404 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ file: string }> },
) {
  const { file } = await params;
  if (!validFile(file)) return NextResponse.json({ error: "Not found." }, { status: 404 });

  try {
    await fs.rm(path.join(attachmentsDir(), file), { force: true });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Could not remove the attachment." }, { status: 500 });
  }
}
