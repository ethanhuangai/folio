import type { Attachment } from "./types";

export const MAX_ATTACHMENT_BYTES = 25 * 1024 * 1024;

const MIME_BY_EXT: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  avif: "image/avif",
  svg: "image/svg+xml",
  bmp: "image/bmp",
  ico: "image/x-icon",
  pdf: "application/pdf",
  txt: "text/plain; charset=utf-8",
  md: "text/markdown; charset=utf-8",
  csv: "text/csv; charset=utf-8",
  json: "application/json",
  zip: "application/zip",
  mp3: "audio/mpeg",
  wav: "audio/wav",
  mp4: "video/mp4",
  webm: "video/webm",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ppt: "application/vnd.ms-powerpoint",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
};

const IMAGE_EXT = /\.(png|jpe?g|gif|webp|avif|svg|bmp|ico)$/i;

export function mimeFromName(name: string, fallback = "application/octet-stream"): string {
  const dot = name.lastIndexOf(".");
  if (dot < 0) return fallback;
  const ext = name.slice(dot + 1).toLowerCase();
  return MIME_BY_EXT[ext] ?? fallback;
}

export function isImageAttachment(attachment: Pick<Attachment, "mime" | "file" | "name">): boolean {
  if (attachment.mime && attachment.mime.startsWith("image/")) return true;
  return IMAGE_EXT.test(attachment.name || attachment.file);
}

export function attachmentUrl(file: string): string {
  return `/api/attachments/${encodeURIComponent(file)}`;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) {
    const kb = bytes / 1024;
    return `${kb < 10 ? kb.toFixed(1) : Math.round(kb)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function escapeLabel(name: string): string {
  const clean = name.replace(/[\[\]]/g, " ").replace(/\s+/g, " ").trim();
  return clean || "Attachment";
}

/** Markdown that points at a local attachment: images embed, other files become chips. */
export function attachmentMarkdown(attachment: Attachment): string {
  const label = escapeLabel(attachment.name);
  const href = `attachments/${attachment.file}`;
  return isImageAttachment(attachment)
    ? `![${label}](${href})`
    : `[${label}](${href})`;
}

/** Read a local `attachments/<file>` href, or null for anything else. */
export function localAttachmentFile(href: string): string | null {
  if (!href.startsWith("attachments/")) return null;
  const file = href.slice("attachments/".length);
  if (!/^[a-zA-Z0-9._-]+$/.test(file) || file.startsWith(".")) return null;
  return file;
}

export async function uploadAttachment(file: File): Promise<Attachment> {
  if (file.size > MAX_ATTACHMENT_BYTES) {
    throw new Error(`${file.name || "This file"} is larger than 25 MB.`);
  }
  const form = new FormData();
  form.append("file", file, file.name || "attachment");
  const response = await fetch("/api/attachments", { method: "POST", body: form });
  let data: ({ error?: string } & Partial<Attachment>) | null = null;
  try {
    data = (await response.json()) as { error?: string } & Partial<Attachment>;
  } catch {
    // The status check below reports the failure.
  }
  if (!response.ok || !data || typeof data.file !== "string" || typeof data.name !== "string") {
    throw new Error(data?.error || "Could not attach the file.");
  }
  return {
    file: data.file,
    name: data.name,
    mime: typeof data.mime === "string" ? data.mime : mimeFromName(data.file),
    size: typeof data.size === "number" ? data.size : file.size,
    created: typeof data.created === "string" ? data.created : new Date().toISOString(),
  };
}
