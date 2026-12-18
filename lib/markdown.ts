export type ListItem = {
  text: string;
  checked: boolean | null;
  line: number;
  level: number;
};

export type Block =
  | { kind: "heading"; level: 2 | 3 | 4; text: string }
  | { kind: "paragraph"; text: string }
  | { kind: "list"; ordered: boolean; items: ListItem[] }
  | { kind: "quote"; text: string }
  | { kind: "code"; code: string }
  | { kind: "hr" };

const BULLET = /^(\s*)([-*+]|\d+\.)\s+(.*)$/;
const HEADING = /^(#{1,4})\s+(.*)$/;

/**
 * Small markdown reader for the document canvas. It keeps source line numbers
 * on checklist items so a checkbox click can rewrite the exact source line.
 */
export function parseMarkdown(source: string): Block[] {
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  const blocks: Block[] = [];
  let paragraph: string[] = [];
  let i = 0;

  const flushParagraph = () => {
    if (paragraph.length > 0) {
      blocks.push({ kind: "paragraph", text: paragraph.join(" ") });
      paragraph = [];
    }
  };

  while (i < lines.length) {
    const raw = lines[i];
    const line = raw.trim();

    if (!line) {
      flushParagraph();
      i += 1;
      continue;
    }

    if (line.startsWith("```")) {
      flushParagraph();
      i += 1;
      const code: string[] = [];
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        code.push(lines[i]);
        i += 1;
      }
      i += 1;
      blocks.push({ kind: "code", code: code.join("\n") });
      continue;
    }

    const heading = HEADING.exec(line);
    if (heading) {
      flushParagraph();
      const level = Math.min(4, Math.max(2, heading[1].length)) as 2 | 3 | 4;
      blocks.push({ kind: "heading", level, text: heading[2] });
      i += 1;
      continue;
    }

    if (/^(---|\*\*\*|___)$/.test(line)) {
      flushParagraph();
      blocks.push({ kind: "hr" });
      i += 1;
      continue;
    }

    if (line.startsWith(">")) {
      flushParagraph();
      const quoted: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        quoted.push(lines[i].trim().replace(/^>\s?/, ""));
        i += 1;
      }
      blocks.push({ kind: "quote", text: quoted.join(" ") });
      continue;
    }

    if (BULLET.test(raw)) {
      flushParagraph();
      const ordered = /^\s*\d+\./.test(raw);
      const items: ListItem[] = [];

      while (i < lines.length) {
        const bullet = BULLET.exec(lines[i]);
        if (!bullet) break;

        const indent = bullet[1].replace(/\t/g, "  ").length;
        let text = bullet[3];
        let checked: boolean | null = null;
        const checkbox = /^\[([ xX])\]\s*(.*)$/.exec(text);
        if (checkbox) {
          checked = checkbox[1].toLowerCase() === "x";
          text = checkbox[2];
        }

        items.push({
          text,
          checked,
          line: i,
          level: Math.min(2, Math.floor(indent / 2)),
        });
        i += 1;

        if (i < lines.length && !lines[i].trim()) {
          let next = i;
          while (next < lines.length && !lines[next].trim()) next += 1;
          if (next < lines.length && BULLET.test(lines[next])) {
            i = next;
          } else {
            break;
          }
        }
      }

      blocks.push({ kind: "list", ordered, items });
      continue;
    }

    paragraph.push(line);
    i += 1;
  }

  flushParagraph();
  return blocks;
}

/** Flip a single `- [ ]` line in the markdown source. */
export function toggleCheckboxLine(source: string, line: number, checked: boolean): string {
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  if (line < 0 || line >= lines.length) return source;
  lines[line] = lines[line].replace(/^(\s*[-*+]\s*)\[([ xX])\]/, (_all, prefix: string) => {
    return `${prefix}[${checked ? "x" : " "}]`;
  });
  return lines.join("\n");
}
