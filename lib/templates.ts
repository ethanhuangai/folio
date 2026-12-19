import type { NoteType } from "./types";

export type NoteTemplate = {
  id: string;
  name: string;
  type: NoteType;
  content: string;
};

export const DEFAULT_TEMPLATES: NoteTemplate[] = [
  {
    id: "interview-notes",
    name: "Interview Notes",
    type: "note",
    content: `## Context

Who, what role, and why now.

## Questions

1. Tell me about the work you do now.
2. What is the hardest part of it?
3. What have you tried so far?
4. What would make this worth your time?

## Notes

## Follow-ups

- [ ] Send a thank-you note
`,
  },
  {
    id: "article-outline",
    name: "Article Outline",
    type: "note",
    content: `## Angle

One sentence that says why this piece matters.

## Key points

1. 
2. 
3. 

## Evidence

## Open questions

## Draft
`,
  },
  {
    id: "pitch",
    name: "Pitch",
    type: "note",
    content: `## The problem

## The idea

## Why now

## How it works

## The ask
`,
  },
  {
    id: "daily-plan",
    name: "Daily Plan",
    type: "note",
    content: `## Today

Three things that matter, and room to think.

- [ ] 
- [ ] 
- [ ] 

## Notes
`,
  },
];

export function cleanTemplateName(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.replace(/[\r\n]+/g, " ").trim().slice(0, 80);
}

function templateSlug(name: string): string {
  const base = name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return base || "template";
}

/** Accept a saved list or any old or hand-edited shape and keep it safe. */
export function normalizeTemplates(value: unknown): NoteTemplate[] {
  if (!Array.isArray(value)) return DEFAULT_TEMPLATES.map((template) => ({ ...template }));

  const templates: NoteTemplate[] = [];
  const seen = new Set<string>();

  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const raw = item as Record<string, unknown>;
    const name = cleanTemplateName(raw.name);
    if (!name) continue;

    let id =
      typeof raw.id === "string"
        ? raw.id.toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 48)
        : "";
    if (!id || seen.has(id)) {
      const base = templateSlug(name);
      id = base;
      let n = 2;
      while (seen.has(id)) {
        id = `${base}-${n}`;
        n += 1;
      }
    }
    seen.add(id);

    templates.push({
      id,
      name,
      type: raw.type === "todo" ? "todo" : "note",
      content: typeof raw.content === "string" ? raw.content.slice(0, 20000) : "",
    });
    if (templates.length >= 50) break;
  }

  return templates;
}
