import type { Note } from "./types";

/** Clean, portable Markdown for copying or exporting a note. */
export function noteToMarkdown(note: Note): string {
  const lines: string[] = [`# ${note.title.trim() || "Untitled"}`, ""];

  if (note.tags && note.tags.length > 0) {
    lines.push(`Tags: ${note.tags.map((tag) => `#${tag}`).join(" ")}`, "");
  }

  if (note.type === "todo") {
    for (const task of note.tasks) {
      lines.push(`- [${task.done ? "x" : " "}] ${task.text}`);
    }
  } else {
    const body = note.content.replace(/\r\n/g, "\n").trim();
    if (body) lines.push(body, "");
    if (note.tasks.length > 0) {
      lines.push("## Tasks", "");
      for (const task of note.tasks) {
        lines.push(`- [${task.done ? "x" : " "}] ${task.text}`);
      }
    }
  }

  return `${lines.join("\n").replace(/\n{3,}/g, "\n\n").trimEnd()}\n`;
}

export function exportFileName(title: string): string {
  const base = title
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return `${base || "untitled"}.md`;
}

function legacyCopy(text: string): boolean {
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.top = "-1000px";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }
  area.remove();
  return ok;
}

export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      // Some browsers leave a clipboard request pending. Do not make the user wait.
      const attempt = navigator.clipboard.writeText(text).then(() => true);
      const timeout = new Promise<null>((resolve) => setTimeout(() => resolve(null), 700));
      const result = await Promise.race([attempt, timeout]);
      if (result === true) return true;
    }
  } catch {
    // Permission denied or insecure context. Fall back to a selected textarea.
  }
  return legacyCopy(text);
}

export function downloadMarkdown(note: Note): string {
  const name = exportFileName(note.title);
  const blob = new Blob([noteToMarkdown(note)], {
    type: "text/markdown;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return name;
}
