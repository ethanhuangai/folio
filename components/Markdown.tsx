"use client";

import type { ReactNode } from "react";
import {
  attachmentUrl,
  formatBytes,
  localAttachmentFile,
} from "@/lib/attachments";
import { parseMarkdown } from "@/lib/markdown";
import type { Attachment, Note } from "@/lib/types";
import { CheckIcon, CloseIcon, FileIcon } from "./icons";

type Props = {
  content: string;
  notes: Note[];
  attachments?: Attachment[];
  /** Static markup for the print sheet: no buttons, no editing controls. */
  print?: boolean;
  onOpenTitle: (title: string) => void;
  onToggleLine: (line: number, checked: boolean) => void;
  onRemoveAttachment?: (file: string) => void;
};

const INLINE =
  /!\[([^\]\n]*)\]\(([^)\s]+)\)|\[\[([^\]\n]+)\]\]|\*\*([^*\n]+)\*\*|\*([^*\n]+)\*|`([^`\n]+)`|\[([^\]\n]+)\]\(([^)\s]+)\)/g;

/** Only ordinary web and mail links become anchors. Anything else stays plain text. */
function safeHref(url: string): string | null {
  const trimmed = url.trim();
  if (/^https?:\/\//i.test(trimmed) || /^mailto:/i.test(trimmed)) return trimmed;
  return null;
}

function inline(
  text: string,
  notes: Note[],
  attachments: Attachment[],
  print: boolean,
  onOpenTitle: (title: string) => void,
  onRemoveAttachment: ((file: string) => void) | undefined,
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
      const alt = match[1].trim();
      const src = match[2];
      const local = localAttachmentFile(src);
      const remote = /^https?:\/\//i.test(src);
      if (local || remote) {
        const meta = local ? attachments.find((item) => item.file === local) : undefined;
        const label = meta?.name || alt || local || "Image";
        if (print) {
          nodes.push(
            <span key={key} className="folio-print-image">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={local ? attachmentUrl(local) : src} alt={alt || label} />
            </span>,
          );
        } else {
          nodes.push(
            <span
              key={key}
              className="folio-attachment-image group/att relative my-2 inline-block max-w-full align-top"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={local ? attachmentUrl(local) : src}
                alt={alt || label}
                loading="lazy"
                className="folio-attachment-img block max-h-[520px] max-w-full rounded-[4px] border border-ink-800"
              />
              {local && onRemoveAttachment ? (
                <button
                  type="button"
                  aria-label={`Remove attachment ${label}`}
                  title="Remove attachment"
                  onClick={() => onRemoveAttachment(local)}
                  className="folio-attachment-remove absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-[3px] border border-ink-800 bg-folio-menu text-ink-400 opacity-0 shadow-[0_4px_12px_rgba(0,0,0,0.35)] transition-opacity duration-150 hover:text-ink-100 focus-visible:opacity-100 group-hover/att:opacity-100 group-focus-within/att:opacity-100"
                >
                  <CloseIcon size={12} />
                </button>
              ) : null}
            </span>,
          );
        }
      } else {
        nodes.push(match[0]);
      }
    } else if (match[3] !== undefined) {
      const title = match[3].trim();
      if (print) {
        nodes.push(
          <span key={key} className="folio-print-wikilink">
            {title}
          </span>,
        );
      } else {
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
      }
    } else if (match[4] !== undefined) {
      nodes.push(
        <strong key={key} className={print ? undefined : "font-semibold text-ink-100"}>
          {match[4]}
        </strong>,
      );
    } else if (match[5] !== undefined) {
      nodes.push(
        <em key={key} className={print ? undefined : "italic text-ink-300"}>
          {match[5]}
        </em>,
      );
    } else if (match[6] !== undefined) {
      nodes.push(
        <code key={key} className={print ? undefined : "rounded-[3px] bg-folio-hover px-[5px] py-[1px] font-mono text-[0.84em] text-ink-300"}>
          {match[6]}
        </code>,
      );
    } else if (match[7] !== undefined) {
      const text = match[7];
      const rawHref = match[8] ?? "";
      const local = localAttachmentFile(rawHref);

      if (local) {
        const meta = attachments.find((item) => item.file === local);
        const name = meta?.name || text.trim() || local;
        if (print) {
          nodes.push(
            <span key={key} className="folio-print-file">
              {name}
              {meta ? ` · ${formatBytes(meta.size)}` : ""}
            </span>,
          );
        } else {
          nodes.push(
            <span
              key={key}
              className="folio-file-chip group/chip my-1 inline-flex max-w-full items-center gap-2 rounded-[4px] border border-ink-800 bg-folio-soft py-1 pl-2 pr-1.5 align-middle text-[0.84em] leading-tight"
            >
              <FileIcon size={16} className="shrink-0 text-ink-500" />
              <span className="min-w-0">
                <a
                  href={`${attachmentUrl(local)}?download=1`}
                  download={name}
                  title={`Download ${name}`}
                  className="block max-w-[260px] truncate text-ink-300 underline-offset-2 hover:text-[#a78bfa] hover:underline"
                >
                  {name}
                </a>
                {meta ? (
                  <span className="block text-[0.82em] text-ink-600">{formatBytes(meta.size)}</span>
                ) : null}
              </span>
              {onRemoveAttachment ? (
                <button
                  type="button"
                  aria-label={`Remove attachment ${name}`}
                  title="Remove attachment"
                  onClick={() => onRemoveAttachment(local)}
                  className="folio-press ml-1 grid h-5 w-5 shrink-0 place-items-center rounded-[3px] text-ink-600 transition-colors hover:bg-folio-hover2 hover:text-ink-200"
                >
                  <CloseIcon size={11} />
                </button>
              ) : null}
            </span>,
          );
        }
      } else {
        const href = safeHref(rawHref);
        nodes.push(
          href ? (
            <a
              key={key}
              href={href}
              target={print ? undefined : "_blank"}
              rel={print ? undefined : "noreferrer"}
              className={
                print
                  ? undefined
                  : "text-[#a78bfa] underline underline-offset-[3px] decoration-[#a78bfa]/40"
              }
            >
              {text}
            </a>
          ) : (
            <span key={key}>{text}</span>
          ),
        );
      }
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

export default function Markdown({
  content,
  notes,
  attachments = [],
  print = false,
  onOpenTitle,
  onToggleLine,
  onRemoveAttachment,
}: Props) {
  const blocks = parseMarkdown(content);

  return (
    <div className={print ? "folio-print-content" : "text-ink-300"}>
      {blocks.map((block, index) => {
        const key = `block-${index}`;

        if (block.kind === "heading") {
          const Tag = block.level === 2 ? "h2" : block.level === 3 ? "h3" : "h4";
          if (print) {
            return (
              <Tag key={key} className={`folio-print-h${block.level}`}>
                {inline(block.text, notes, attachments, true, onOpenTitle, undefined, key)}
              </Tag>
            );
          }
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
              {inline(block.text, notes, attachments, false, onOpenTitle, onRemoveAttachment, key)}
            </Tag>
          );
        }

        if (block.kind === "paragraph") {
          return (
            <p key={key} className={print ? "folio-print-p" : "mb-4"}>
              {inline(block.text, notes, attachments, print, onOpenTitle, onRemoveAttachment, key)}
            </p>
          );
        }

        if (block.kind === "quote") {
          return (
            <blockquote
              key={key}
              className={print ? "folio-print-quote" : "my-5 border-l-2 border-ink-700 pl-4 text-ink-400"}
            >
              {inline(block.text, notes, attachments, print, onOpenTitle, onRemoveAttachment, key)}
            </blockquote>
          );
        }

        if (block.kind === "code") {
          return (
            <pre
              key={key}
              className={print ? "folio-print-code" : "my-5 overflow-x-auto rounded-[4px] bg-folio-soft p-3 font-mono text-[0.82em] leading-relaxed text-ink-300"}
            >
              <code>{block.code}</code>
            </pre>
          );
        }

        if (block.kind === "hr") {
          return <hr key={key} className={print ? "folio-print-hr" : "my-7 border-0 border-t border-ink-800"} />;
        }

        if (print) {
          return (
            <ul key={key} className="folio-print-list">
              {block.items.map((item, itemIndex) => {
                const itemKey = `${key}-${itemIndex}`;
                const style = item.level > 0 ? { marginLeft: `${item.level * 18}px` } : undefined;
                if (item.checked !== null) {
                  return (
                    <li key={itemKey} className="folio-print-list-item" style={style}>
                      <span className={`folio-print-check${item.checked ? " is-checked" : ""}`}>
                        {item.checked ? <CheckIcon size={9} /> : null}
                      </span>
                      <span className={item.checked ? "folio-print-done" : undefined}>
                        {inline(item.text, notes, attachments, true, onOpenTitle, undefined, itemKey)}
                      </span>
                    </li>
                  );
                }
                return (
                  <li key={itemKey} className="folio-print-list-item" style={style}>
                    {block.ordered ? (
                      <span className="folio-print-num">{itemIndex + 1}.</span>
                    ) : (
                      <span className="folio-print-bullet" />
                    )}
                    <span>
                      {inline(item.text, notes, attachments, true, onOpenTitle, undefined, itemKey)}
                    </span>
                  </li>
                );
              })}
            </ul>
          );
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
                      {inline(
                        item.text,
                        notes,
                        attachments,
                        false,
                        onOpenTitle,
                        onRemoveAttachment,
                        itemKey,
                      )}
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
                    {inline(
                      item.text,
                      notes,
                      attachments,
                      false,
                      onOpenTitle,
                      onRemoveAttachment,
                      itemKey,
                    )}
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
