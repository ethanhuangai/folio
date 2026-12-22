"use client";

import { wordCount } from "@/lib/links";
import type { Note } from "@/lib/types";
import Markdown from "./Markdown";
import { CheckIcon } from "./icons";

type Props = {
  note: Note;
  notes: Note[];
};

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

const noop = () => undefined;

/** The clean paper layout. Hidden on screen; shown only by the print stylesheet. */
export default function PrintSheet({ note, notes }: Props) {
  const done = note.tasks.filter((task) => task.done).length;
  const total = note.tasks.length;
  const title = note.title.trim() || "Untitled";
  const hasContent = note.type === "note" && note.content.trim().length > 0;

  return (
    <div className="folio-print-root">
      <div className="folio-print-page">
        <header className="folio-print-header">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/folio/folio-mark.svg" alt="" width={26} height={26} />
          <span className="folio-print-brand f-wordmark">Folio</span>
          <span className="folio-print-header-right">
            {note.type === "todo" ? "Todo list" : "Note"}
          </span>
        </header>

        <h1 className="folio-print-title">{title}</h1>
        <div className="folio-print-meta">
          {formatDate(note.updated)}
          {note.type === "note"
            ? ` · ${wordCount(note.content)} words`
            : ` · ${done} of ${total} done`}
        </div>
        {note.tags.length > 0 ? (
          <div className="folio-print-tags">{note.tags.map((tag) => `#${tag}`).join("  ")}</div>
        ) : null}

        {hasContent ? (
          <div className="folio-print-body">
            <Markdown
              content={note.content}
              notes={notes}
              attachments={note.attachments}
              print
              onOpenTitle={noop}
              onToggleLine={noop}
            />
          </div>
        ) : null}

        {note.tasks.length > 0 ? (
          <section className="folio-print-tasks">
            <h2 className="folio-print-tasks-title">
              {note.type === "todo" ? "Tasks" : "Tasks"}
            </h2>
            <ul className="folio-print-task-list">
              {note.tasks.map((task) => (
                <li
                  key={task.id}
                  className={`folio-print-task${task.done ? " is-done" : ""}`}
                >
                  <span className={`folio-print-check${task.done ? " is-checked" : ""}`}>
                    {task.done ? <CheckIcon size={9} /> : null}
                  </span>
                  <span>{task.text}</span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <footer className="folio-print-footer">
          <span>{title}</span>
          <span className="f-wordmark">Folio</span>
        </footer>
      </div>
    </div>
  );
}
