"use client";

import { useEffect, useRef } from "react";
import { splitDue } from "@/lib/due";
import { isSameLocalDay, type TaskLogEntry } from "@/lib/review";
import type { Note } from "@/lib/types";
import { CheckIcon, CloseIcon } from "./icons";

type TaskItem = {
  key: string;
  noteId: string;
  noteTitle: string;
  taskId: string;
  text: string;
  due: string | null;
  done: boolean;
  at: number;
};

type Props = {
  closing?: boolean;
  notes: Note[];
  lockedIds: Set<string>;
  entries: TaskLogEntry[];
  onClose: () => void;
  onOpenNote: (id: string) => void;
  onToggleTask: (noteId: string, taskId: string) => void;
  onMoveTomorrow: (noteId: string, taskId: string) => void;
};

const TIME = new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit" });
const DATE = new Intl.DateTimeFormat(undefined, {
  weekday: "long",
  month: "long",
  day: "numeric",
});

function timeOf(iso: string): string {
  const at = new Date(iso);
  return Number.isNaN(at.getTime()) ? "" : TIME.format(at);
}

/** One-line hint of the latest change in a note. */
function previewOf(note: Note, locked: boolean): string {
  if (locked) return "Locked note";
  const lines = note.content
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.length > 0) {
    const clean = lines[lines.length - 1]
      .replace(/^#{1,6}\s+/, "")
      .replace(/^[-*+]\s+(\[[ xX]\]\s+)?/, "")
      .replace(/^>\s*/, "")
      .replace(/[*_`~]/g, "")
      .trim();
    if (clean) return clean.slice(0, 120);
  }
  if (note.tasks.length > 0) {
    const last = splitDue(note.tasks[note.tasks.length - 1].text).text;
    if (last) return last.slice(0, 120);
  }
  if (note.tags.length > 0) return note.tags.map((tag) => `#${tag}`).join(" ");
  return "Empty note";
}

export default function ReviewDialog({
  closing = false,
  notes,
  lockedIds,
  entries,
  onClose,
  onOpenNote,
  onToggleTask,
  onMoveTomorrow,
}: Props) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const now = new Date();

  const notesToday = notes
    .filter((note) => isSameLocalDay(note.updated, now))
    .sort((a, b) => (Date.parse(b.updated) || 0) - (Date.parse(a.updated) || 0));

  const noteById = new Map(notes.map((note) => [note.id, note]));
  const latest = new Map<string, TaskLogEntry>();
  for (const entry of entries) {
    if (!isSameLocalDay(entry.at, now)) continue;
    const key = `${entry.noteId}:${entry.taskId}`;
    const prev = latest.get(key);
    if (!prev || Date.parse(entry.at) >= Date.parse(prev.at)) latest.set(key, entry);
  }

  const doneItems: TaskItem[] = [];
  const openItems: TaskItem[] = [];
  for (const entry of latest.values()) {
    const note = noteById.get(entry.noteId);
    if (!note || lockedIds.has(note.id)) continue;
    const task = note.tasks.find((candidate) => candidate.id === entry.taskId);
    if (!task) continue;
    const parts = splitDue(task.text);
    const item: TaskItem = {
      key: `${note.id}:${task.id}`,
      noteId: note.id,
      noteTitle: note.title,
      taskId: task.id,
      text: parts.text || "Untitled task",
      due: parts.due,
      done: task.done,
      at: Date.parse(entry.at) || 0,
    };
    if (task.done) doneItems.push(item);
    else openItems.push(item);
  }
  doneItems.sort((a, b) => b.at - a.at);
  openItems.sort((a, b) => b.at - a.at);

  const showGroups = doneItems.length > 0 && openItems.length > 0;
  const nothing = notesToday.length === 0 && doneItems.length === 0 && openItems.length === 0;

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    dialogRef.current?.focus();
    return () => {
      if (previous && previous.isConnected) previous.focus();
    };
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const keepFocusInside = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Tab") return;
    const root = dialogRef.current;
    if (!root) return;
    const nodes = Array.from(root.querySelectorAll<HTMLElement>("button:not([disabled])"));
    if (nodes.length === 0) return;
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const renderTask = (item: TaskItem) => (
    <li
      key={item.key}
      className={`f-eod-task-row${item.done ? " is-done" : ""}`}
    >
      <button
        type="button"
        role="checkbox"
        aria-checked={item.done}
        aria-label={item.text}
        onClick={() => onToggleTask(item.noteId, item.taskId)}
        className="f-check"
      >
        <CheckIcon size={11} />
      </button>
      <span className="f-eod-task-main">
        <span className="f-eod-task-text">
          {item.text}
          {item.due ? <span className="f-eod-due">@{item.due}</span> : null}
        </span>
        <span className="f-eod-task-note">{item.noteTitle}</span>
      </span>
      {!item.done ? (
        <button
          type="button"
          title="Move this task to tomorrow"
          onClick={() => onMoveTomorrow(item.noteId, item.taskId)}
          className="f-eod-tomorrow"
        >
          Tomorrow
        </button>
      ) : null}
    </li>
  );

  return (
    <div
      data-state={closing ? "closing" : "open"}
      className="f-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        tabIndex={-1}
        aria-labelledby="folio-eod-title"
        onKeyDown={keepFocusInside}
        className="f-dialog f-eod"
      >
        <header className="f-dialog-head">
          <span className="f-wordmark f-eod-brand">Folio</span>
          <button
            ref={closeRef}
            type="button"
            aria-label="Close end of day review"
            title="Close (Esc)"
            onClick={onClose}
            className="f-icon-btn"
          >
            <CloseIcon size={15} />
          </button>
        </header>

        <div className="f-eod-body">
          <div className="f-eod-intro">
            <h2 id="folio-eod-title" className="f-eod-title">
              Today
            </h2>
            <p className="f-eod-date">{DATE.format(now)}</p>
          </div>

          {nothing ? (
            <p className="f-eod-empty">Nothing changed today.</p>
          ) : (
            <>
              {notesToday.length > 0 ? (
                <section className="f-eod-section">
                  <h3 className="f-eyebrow">Notes</h3>
                  <ul className="f-eod-list">
                    {notesToday.map((note) => (
                      <li key={note.id}>
                        <button
                          type="button"
                          onClick={() => onOpenNote(note.id)}
                          className="f-eod-note-row"
                        >
                          <span className="f-eod-note-main">
                            <span className="f-eod-note-title">{note.title}</span>
                            <span className="f-eod-note-preview">
                              {previewOf(note, lockedIds.has(note.id))}
                            </span>
                          </span>
                          <span className="f-eod-time">{timeOf(note.updated)}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}

              {doneItems.length > 0 || openItems.length > 0 ? (
                <section className="f-eod-section">
                  <h3 className="f-eyebrow">Tasks</h3>
                  {showGroups ? <p className="f-eod-group-label">Done</p> : null}
                  {doneItems.length > 0 ? (
                    <ul className="f-eod-list">{doneItems.map(renderTask)}</ul>
                  ) : null}
                  {showGroups ? <p className="f-eod-group-label">Open</p> : null}
                  {openItems.length > 0 ? (
                    <ul className="f-eod-list">{openItems.map(renderTask)}</ul>
                  ) : null}
                </section>
              ) : null}
            </>
          )}
        </div>

        <footer className="f-dialog-foot">
          <span>Esc closes</span>
          <button type="button" onClick={onClose} className="f-btn f-btn-sm f-btn-quiet">
            Done
          </button>
        </footer>
      </div>
    </div>
  );
}
