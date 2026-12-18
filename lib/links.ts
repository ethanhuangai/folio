import type { Note } from "./types";

export type GraphNode = {
  id: string;
  label: string;
  created: boolean;
  noteId?: string;
  degree: number;
};

export type GraphLink = {
  source: string;
  target: string;
};

const WIKI = /\[\[([^\]\n]+)\]\]/g;

/** Every [[Target]] inside a markdown string, trimmed and de-duplicated. */
export function wikiTargets(content: string): string[] {
  const found: string[] = [];
  const seen = new Set<string>();
  for (const match of content.matchAll(WIKI)) {
    const title = match[1].trim();
    const key = title.toLowerCase();
    if (!title || seen.has(key)) continue;
    seen.add(key);
    found.push(title);
  }
  return found;
}

export function titleKey(title: string): string {
  return title.trim().toLowerCase();
}

export function findNoteByTitle(notes: Note[], title: string): Note | undefined {
  const key = titleKey(title);
  return notes.find((note) => titleKey(note.title) === key);
}

export function backlinksFor(notes: Note[], note: Note): Note[] {
  const key = titleKey(note.title);
  return notes.filter(
    (other) =>
      other.id !== note.id &&
      wikiTargets(other.content).some((target) => titleKey(target) === key),
  );
}

export function buildGraph(notes: Note[]): { nodes: GraphNode[]; links: GraphLink[] } {
  const byTitle = new Map<string, Note>();
  for (const note of notes) byTitle.set(titleKey(note.title), note);

  const nodes = new Map<string, GraphNode>();
  const links: GraphLink[] = [];
  const seenLinks = new Set<string>();

  for (const note of notes) {
    nodes.set(`note:${note.id}`, {
      id: `note:${note.id}`,
      label: note.title,
      created: true,
      noteId: note.id,
      degree: 0,
    });
  }

  for (const note of notes) {
    for (const target of wikiTargets(note.content)) {
      const existing = byTitle.get(titleKey(target));
      const sourceId = `note:${note.id}`;
      const targetId = existing ? `note:${existing.id}` : `missing:${titleKey(target)}`;

      if (!existing && !nodes.has(targetId)) {
        nodes.set(targetId, {
          id: targetId,
          label: target,
          created: false,
          degree: 0,
        });
      }

      const linkKey = `${sourceId}->${targetId}`;
      if (sourceId === targetId || seenLinks.has(linkKey)) continue;
      seenLinks.add(linkKey);
      links.push({ source: sourceId, target: targetId });

      const a = nodes.get(sourceId);
      const b = nodes.get(targetId);
      if (a) a.degree += 1;
      if (b) b.degree += 1;
    }
  }

  return { nodes: [...nodes.values()], links };
}

export function wordCount(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean);
  return words.length;
}

export function snippet(content: string): string {
  return content
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/\[\[([^\]]+)\]\]/g, "$1")
    .replace(/[#>*_`-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
