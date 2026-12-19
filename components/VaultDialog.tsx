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
      className="folio-overlay fixed inset-0 z-50 flex items-start justify-center bg-black/45 px-4 pt-[14vh]"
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
        className="folio-settings folio-dialog folio-glass flex max-h-[70vh] w-full max-w-[440px] flex-col overflow-hidden rounded-[6px] border border-ink-800 bg-ink-900 shadow-[0_20px_60px_rgba(0,0,0,0.55)]"
      >
        <header className="flex h-11 shrink-0 items-center justify-between border-b border-folio-line pl-4 pr-2">
          <div className="flex items-center gap-2">
            <Icon size={14} className="text-ink-500" />
            <h2 id="folio-vault-title" className="text-[12.5px] font-medium text-ink-100">
              {title}
            </h2>
            {notes.length > 0 ? (
              <span className="text-[11px] tabular-nums text-ink-600">{notes.length}</span>
            ) : null}
          </div>
          <button
            ref={closeRef}
            type="button"
            aria-label={`Close ${title}`}
            title="Close (Esc)"
            onClick={() => {
              if (!closing) onClose();
            }}
            className="folio-press grid h-7 w-7 place-items-center rounded-[3px] text-ink-500 transition-colors hover:bg-folio-hover hover:text-ink-200"
          >
            <CloseIcon size={14} />
          </button>
        </header>

        <p className="shrink-0 px-4 pb-2 pt-3 text-[11.5px] leading-relaxed text-ink-500">
          {kind === "archive"
            ? "Archived notes stay out of search and the explorer. Restore one any time."
            : "Notes in Trash are removed forever after 30 days. Restore them sooner if you still need them."}
        </p>

        <div className="min-h-0 flex-1 overflow-y-auto px-2.5 pb-3">
          {notes.length === 0 ? (
            <p className="px-2 py-4 text-[12px] text-ink-600">
              {kind === "archive" ? "Nothing is archived." : "Trash is empty."}
            </p>
          ) : (
            <ul className="flex flex-col gap-[1px]">
              {notes.map((note) => {
                const left = note.trashedAt ? trashDaysLeft(note.trashedAt) : 0;
                return (
                  <li
                    key={note.id}
                    className="flex items-center gap-2.5 rounded-[3px] px-1.5 py-[6px] transition-colors hover:bg-folio-hover"
                  >
                    {note.type === "todo" ? (
                      <ChecklistIcon size={14} className="shrink-0 text-ink-600" />
                    ) : (
                      <NoteIcon size={14} className="shrink-0 text-ink-600" />
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[12.5px] text-ink-300">
                        {note.title}
                      </span>
                      {kind === "trash" ? (
                        <span className="block text-[10.5px] text-ink-600">
                          {left === 0
                            ? "Removed today"
                            : `${left} ${left === 1 ? "day" : "days"} left`}
                        </span>
                      ) : null}
                    </span>
                    <button
                      type="button"
                      onClick={() => onRestore(note.id)}
                      title="Restore note"
                      className="folio-press inline-flex shrink-0 items-center gap-1 rounded-[3px] px-1.5 py-[3px] text-[11px] text-ink-400 transition-colors hover:bg-folio-hover2 hover:text-ink-100"
                    >
                      <RestoreIcon size={11} />
                      Restore
                    </button>
                    {kind === "archive" && onDelete ? (
                      <button
                        type="button"
                        onClick={() => onDelete(note.id)}
                        title="Move to Trash"
                        className="folio-press shrink-0 rounded-[3px] px-1.5 py-[3px] text-[11px] text-ink-600 transition-colors hover:bg-folio-hover2 hover:text-ink-200"
                      >
                        Delete
                      </button>
                    ) : null}
                    {kind === "trash" && onDeleteForever ? (
                      <button
                        type="button"
                        onClick={() => onDeleteForever(note.id)}
                        title="Delete forever"
                        className="folio-press shrink-0 rounded-[3px] px-1.5 py-[3px] text-[11px] text-[#d9a0a0] transition-colors hover:bg-folio-hover2"
                      >
                        Delete forever
                      </button>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-folio-line px-4 py-2 text-[10.5px] text-ink-600">
          <span>Esc closes</span>
          <span>{kind === "trash" ? "30-day keep" : "Hidden from search"}</span>
        </footer>
      </div>
    </div>
  );
}
