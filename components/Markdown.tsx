"use client";

import type { ReactNode } from "react";
import { parseMarkdown } from "@/lib/markdown";
import type { Note } from "@/lib/types";
import { CheckIcon } from "./icons";

type Props = {
  content: string;
  notes: Note[];
  onOpenTitle: (title: string) => void;
  onToggleLine: (line: number, checked: boolean) => void;
};

const INLINE =
  /\[\[([^\]\n]+)\]\]|\*\*([^*\n]+)\*\*|\*([^*\n]+)\*|`([^`\n]+)`|\[([^\]\n]+)\]\(([^)\s]+)\)/g;

/** Only ordinary web and mail links become anchors. Anything else stays plain text. */
function safeHref(url: string): string | null {
  const trimmed = url.trim();
  if (/^https?:\/\//i.test(trimmed) || /^mailto:/i.test(trimmed)) return trimmed;
  return null;
}

function inline(
  text: string,
  notes: Note[],
  onOpenTitle: (title: string) => void,
  keyPrefix: string,
): ReactNode[] {
  const nodes: ReactNode[] = [];
  let last = 0;
  let counter = 0;
  INLINE.lastIndex = 0;

  let match: RegExpExecArray | null;
  while ((match = INLINE.exec(text)) !== null) {
    if (match.index > last) nodes.push(text.slice(last, match.index));
    const key = `${keyPrefix}-${counter++}`;

    if (match[1] !== undefined) {
      const title = match[1].trim();
      const exists = notes.some(
        (note) => note.title.trim().toLowerCase() === title.toLowerCase(),
      );
      nodes.push(
        <button
          key={key}
          type="button"
          onClick={() => onOpenTitle(title)}
          title={exists ? `Open ${title}` : `Create ${title}`}
          className={`inline text-[#a78bfa] underline-offset-[3px] hover:underline ${
            exists ? "decoration-[#a78bfa]/40" : "decoration-[#a78bfa]/40 decoration-dotted"
          }`}
        >
          {title}
        </button>,
      );
    } else if (match[2] !== undefined) {
      nodes.push(
        <strong key={key} className="font-semibold text-ink-100">
          {match[2]}
        </strong>,
      );
    } else if (match[3] !== undefined) {
      nodes.push(
        <em key={key} className="italic text-ink-300">
          {match[3]}
        </em>,
      );
    } else if (match[4] !== undefined) {
      nodes.push(
        <code
          key={key}
          className="rounded-[3px] bg-folio-hover px-[5px] py-[1px] font-mono text-[0.84em] text-ink-300"
        >
          {match[4]}
        </code>,
      );
    } else if (match[5] !== undefined) {
      const href = match[6] ? safeHref(match[6]) : null;
      nodes.push(
        href ? (
          <a
            key={key}
            href={href}
            target="_blank"
            rel="noreferrer"
            className="text-[#a78bfa] underline underline-offset-[3px] decoration-[#a78bfa]/40"
          >
            {match[5]}
          </a>
        ) : (
          <span key={key}>{match[5]}</span>
        ),
      );
    }

    last = INLINE.lastIndex;
  }

  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

function indentFor(level: number): string {
  if (level >= 2) return "pl-10";
  if (level === 1) return "pl-5";
  return "";
}

export default function Markdown({ content, notes, onOpenTitle, onToggleLine }: Props) {
  const blocks = parseMarkdown(content);

  return (
    <div className="text-ink-300">
      {blocks.map((block, index) => {
        const key = `block-${index}`;

        if (block.kind === "heading") {
          const Tag = block.level === 2 ? "h2" : block.level === 3 ? "h3" : "h4";
          const size =
            block.level === 2
              ? "text-[1.32em] mt-8 mb-2"
              : block.level === 3
                ? "text-[1.08em] mt-6 mb-1.5"
                : "text-[0.95em] mt-5 mb-1";
          return (
            <Tag
              key={key}
              className={`font-semibold tracking-[-0.01em] text-ink-100 first:mt-0 ${size}`}
            >
              {inline(block.text, notes, onOpenTitle, key)}
            </Tag>
          );
        }

        if (block.kind === "paragraph") {
          return (
            <p key={key} className="mb-4">
              {inline(block.text, notes, onOpenTitle, key)}
            </p>
          );
        }

        if (block.kind === "quote") {
          return (
            <blockquote
              key={key}
              className="my-5 border-l-2 border-ink-700 pl-4 text-ink-400"
            >
              {inline(block.text, notes, onOpenTitle, key)}
            </blockquote>
          );
        }

        if (block.kind === "code") {
          return (
            <pre
              key={key}
              className="my-5 overflow-x-auto rounded-[4px] bg-folio-soft p-3 font-mono text-[0.82em] leading-relaxed text-ink-300"
            >
              <code>{block.code}</code>
            </pre>
          );
        }

        if (block.kind === "hr") {
          return <hr key={key} className="my-7 border-0 border-t border-ink-800" />;
        }

        return (
          <ul key={key} className="my-4 flex flex-col gap-[5px]">
            {block.items.map((item, itemIndex) => {
              const itemKey = `${key}-${itemIndex}`;
              const indent = indentFor(item.level);

              if (item.checked !== null) {
                return (
                  <li key={itemKey} className={`flex items-start gap-2.5 ${indent}`}>
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={item.checked}
                      onClick={() => onToggleLine(item.line, !item.checked)}
                      className={`mt-[4px] grid h-[15px] w-[15px] shrink-0 place-items-center rounded-[3px] border transition-colors ${
                        item.checked
                          ? "border-accent bg-accent text-white"
                          : "border-ink-600 text-transparent hover:border-ink-500 hover:bg-folio-hover4"
                      }`}
                    >
                      <CheckIcon size={11} />
                    </button>
                    <span
                      className={
                        item.checked
                          ? "text-ink-600 line-through decoration-ink-600"
                          : "text-ink-300"
                      }
                    >
                      {inline(item.text, notes, onOpenTitle, itemKey)}
                    </span>
                  </li>
                );
              }

              return (
                <li key={itemKey} className={`flex items-start gap-2.5 ${indent}`}>
                  <span className="mt-[10px] h-[3px] w-[3px] shrink-0 rounded-full bg-ink-600" />
                  <span>
                    {block.ordered ? (
                      <span className="mr-1.5 text-[0.72em] tabular-nums text-ink-600">
                        {itemIndex + 1}.
                      </span>
                    ) : null}
                    {inline(item.text, notes, onOpenTitle, itemKey)}
                  </span>
                </li>
              );
            })}
          </ul>
        );
      })}
    </div>
  );
}
