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
            <span key={key} className="f-attachment-image">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={local ? attachmentUrl(local) : src}
                alt={alt || label}
                loading="lazy"
                className="f-attachment-img"
              />
              {local && onRemoveAttachment ? (
                <button
                  type="button"
                  aria-label={`Remove attachment ${label}`}
                  title="Remove attachment"
                  onClick={() => onRemoveAttachment(local)}
                  className="f-attachment-remove"
                >
                  <CloseIcon size={13} />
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
            className={`f-wikilink${exists ? "" : " is-missing"}`}
          >
            {title}
          </button>,
        );
      }
    } else if (match[4] !== undefined) {
      nodes.push(
        <strong key={key} className={print ? undefined : "font-semibold text-[var(--text)]"}>
          {match[4]}
        </strong>,
      );
    } else if (match[5] !== undefined) {
      nodes.push(
        <em key={key} className={print ? undefined : "italic text-[var(--text-2)]"}>
          {match[5]}
        </em>,
      );
    } else if (match[6] !== undefined) {
      nodes.push(<code key={key}>{match[6]}</code>);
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
            <span key={key} className="f-file-chip">
              <FileIcon size={16} className="f-file-chip-icon" />
              <span className="min-w-0">
                <a
                  href={`${attachmentUrl(local)}?download=1`}
                  download={name}
                  title={`Download ${name}`}
                  className="f-file-chip-name"
                >
                  {name}
                </a>
                {meta ? <span className="f-file-chip-meta">{formatBytes(meta.size)}</span> : null}
              </span>
              {onRemoveAttachment ? (
                <button
                  type="button"
                  aria-label={`Remove attachment ${name}`}
                  title="Remove attachment"
                  onClick={() => onRemoveAttachment(local)}
                  className="f-file-chip-remove"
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
              className={print ? undefined : "f-link"}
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
    <div className={print ? "folio-print-content" : "f-prose"}>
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
          return (
            <Tag key={key} className={`f-h${block.level}`}>
              {inline(block.text, notes, attachments, false, onOpenTitle, onRemoveAttachment, key)}
            </Tag>
          );
        }

        if (block.kind === "paragraph") {
          return (
            <p key={key} className={print ? "folio-print-p" : undefined}>
              {inline(block.text, notes, attachments, print, onOpenTitle, onRemoveAttachment, key)}
            </p>
          );
        }

        if (block.kind === "quote") {
          return (
            <blockquote key={key} className={print ? "folio-print-quote" : undefined}>
              {inline(block.text, notes, attachments, print, onOpenTitle, onRemoveAttachment, key)}
            </blockquote>
          );
        }

        if (block.kind === "code") {
          return (
            <pre key={key} className={print ? "folio-print-code" : undefined}>
              <code>{block.code}</code>
            </pre>
          );
        }

        if (block.kind === "hr") {
          return <hr key={key} className={print ? "folio-print-hr" : undefined} />;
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
          <ul key={key} className="f-list">
            {block.items.map((item, itemIndex) => {
              const itemKey = `${key}-${itemIndex}`;
              const indent = indentFor(item.level);

              if (item.checked !== null) {
                return (
                  <li key={itemKey} className={indent}>
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={item.checked}
                      onClick={() => onToggleLine(item.line, !item.checked)}
                      className="f-check"
                    >
                      <CheckIcon size={11} />
                    </button>
                    <span className={item.checked ? "f-task-done" : undefined}>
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
                <li key={itemKey} className={indent}>
                  {block.ordered ? null : <span className="f-list-dot" />}
                  <span>
                    {block.ordered ? (
                      <span className="f-list-num">{itemIndex + 1}.</span>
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
