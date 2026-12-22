"use client";

import { useEffect, useRef } from "react";
import type { Note } from "@/lib/types";
import { trashDaysLeft } from "@/lib/vault";
import { ArchiveIcon, ChecklistIcon, CloseIcon, NoteIcon, RestoreIcon, TrashIcon } from "./icons";

type Props = {
  kind: "archive" | "trash";
  notes: Note[];
  closing?: boolean;
  onClose: () => void;
  onRestore: (id: string) => void;
  /** Archive only: move a note to Trash. */
  onDelete?: (id: string) => void;
  /** Trash only: remove a note for good. */
  onDeleteForever?: (id: string) => void;
};

export default function VaultDialog({
  kind,
  notes,
  closing = false,
  onClose,
  onRestore,
  onDelete,
  onDeleteForever,
}: Props) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    return () => {
      if (previous && previous.isConnected) previous.focus();
    };
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || closing) return;
      event.preventDefault();
      event.stopPropagation();
      onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [closing, onClose]);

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

  const title = kind === "archive" ? "Archive" : "Trash";
  const Icon = kind === "archive" ? ArchiveIcon : TrashIcon;

  return (
    <div
      data-state={closing ? "closing" : "open"}
      className="f-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !closing) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="folio-vault-title"
        onKeyDown={keepFocusInside}
        className="f-dialog f-vault flex max-h-[72vh] flex-col"
      >
        <header className="f-dialog-head">
          <h2 id="folio-vault-title" className="f-dialog-title">
            <Icon size={16} />
            {title}
            {notes.length > 0 ? <span className="f-dialog-count">{notes.length}</span> : null}
          </h2>
          <button
            ref={closeRef}
            type="button"
            aria-label={`Close ${title}`}
            title="Close (Esc)"
            onClick={() => {
              if (!closing) onClose();
            }}
            className="f-icon-btn"
          >
            <CloseIcon size={15} />
          </button>
        </header>

        <p className="f-dialog-copy">
          {kind === "archive"
            ? "Archived notes stay out of search and the explorer. Restore one any time."
            : "Notes in Trash are removed forever after 30 days. Restore them sooner if you still need them."}
        </p>

        <div className="f-vault-list">
          {notes.length === 0 ? (
            <p className="f-vault-empty">
              {kind === "archive" ? "Nothing is archived." : "Trash is empty."}
            </p>
          ) : (
            <ul className="f-rows mt-0">
              {notes.map((note) => {
                const left = note.trashedAt ? trashDaysLeft(note.trashedAt) : 0;
                return (
                  <li key={note.id} className="f-list-row f-vault-row">
                    <span className="f-list-icon">
                      {note.type === "todo" ? <ChecklistIcon size={15} /> : <NoteIcon size={15} />}
                    </span>
                    <span className="f-list-main">
                      <span className="f-list-title">{note.title}</span>
                      {kind === "trash" ? (
                        <span className="f-list-sub">
                          {left === 0
                            ? "Removed today"
                            : `${left} ${left === 1 ? "day" : "days"} left`}
                        </span>
                      ) : null}
                    </span>
                    <span className="f-row-actions">
                      <button
                        type="button"
                        onClick={() => onRestore(note.id)}
                        title="Restore note"
                        className="f-link-btn"
                      >
                        <RestoreIcon size={13} />
                        Restore
                      </button>
                      {kind === "archive" && onDelete ? (
                        <button
                          type="button"
                          onClick={() => onDelete(note.id)}
                          title="Move to Trash"
                          className="f-link-btn"
                        >
                          Delete
                        </button>
                      ) : null}
                      {kind === "trash" && onDeleteForever ? (
                        <button
                          type="button"
                          onClick={() => onDeleteForever(note.id)}
                          title="Delete forever"
                          className="f-link-btn !text-[var(--danger)]"
                        >
                          Delete forever
                        </button>
                      ) : null}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <footer className="f-dialog-foot">
          <span>Esc closes</span>
          <span>{kind === "trash" ? "30-day keep" : "Hidden from search"}</span>
        </footer>
      </div>
    </div>
  );
}
