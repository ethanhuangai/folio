"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { snippet } from "@/lib/links";
import type { Note } from "@/lib/types";
import { ChecklistIcon, CommandIcon, NoteIcon, SearchIcon } from "./icons";

export type CommandItem = {
  id: string;
  label: string;
  hint?: string;
  run: () => void;
};

type Props = {
  notes: Note[];
  lockedIds: Set<string>;
  commands: CommandItem[];
  initialMode: "search" | "commands";
  closing?: boolean;
  onClose: () => void;
  onOpen: (id: string) => void;
  onCreate: (title: string) => void;
};

function Highlight({ text, query }: { text: string; query: string }) {
  const needle = query.trim();
  if (!needle) return <>{text}</>;
  const index = text.toLowerCase().indexOf(needle.toLowerCase());
  if (index < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, index)}
      <span className="text-[#c4b5fd]">
        {text.slice(index, index + needle.length)}
      </span>
      {text.slice(index + needle.length)}
    </>
  );
}

export default function QuickSearch({
  notes,
  lockedIds,
  commands,
  initialMode,
  closing = false,
  onClose,
  onOpen,
  onCreate,
}: Props) {
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const trimmedRaw = query.trimStart();
  const inCommands = initialMode === "commands" || trimmedRaw.startsWith(">");
  const commandQuery = inCommands ? trimmedRaw.replace(/^>\s*/, "") : "";

  const results = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    const sorted = [...notes].sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return a.title.localeCompare(b.title, undefined, { sensitivity: "base" });
    });
    if (!trimmed) return sorted;
    return sorted.filter((note) => {
      // A locked note matches by title only, so search cannot reveal its body.
      const haystack = lockedIds.has(note.id)
        ? note.title.toLowerCase()
        : `${note.title} ${snippet(note.content)} ${note.tags
            .map((tag) => `#${tag}`)
            .join(" ")} ${note.tasks.map((task) => task.text).join(" ")}`.toLowerCase();
      return haystack.includes(trimmed);
    });
  }, [notes, query, lockedIds]);

  const filteredCommands = useMemo(() => {
    const needle = commandQuery.toLowerCase();
    if (!needle) return commands;
    return commands.filter((command) => command.label.toLowerCase().includes(needle));
  }, [commands, commandQuery]);

  const canCreate =
    !inCommands &&
    query.trim().length > 0 &&
    !notes.some((note) => note.title.toLowerCase() === query.trim().toLowerCase());

  const count = inCommands ? filteredCommands.length : results.length + (canCreate ? 1 : 0);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    inputRef.current?.focus();
    return () => {
      if (previous && previous.isConnected) previous.focus();
    };
  }, []);

  useEffect(() => {
    setCursor(0);
  }, [query, initialMode]);

  useEffect(() => {
    setCursor((current) => (count === 0 ? 0 : Math.min(current, count - 1)));
  }, [count]);

  useEffect(() => {
    const element = listRef.current?.querySelector<HTMLElement>(`[data-index="${cursor}"]`);
    element?.scrollIntoView({ block: "nearest" });
  }, [cursor, count]);

  const commit = (index: number) => {
    if (inCommands) {
      const command = filteredCommands[index];
      if (!command) return;
      onClose();
      command.run();
      return;
    }
    if (index >= results.length) {
      if (canCreate) onCreate(query.trim());
      return;
    }
    const note = results[index];
    if (note) onOpen(note.id);
  };

  const moveCursor = (step: number) => {
    if (count === 0) return;
    setCursor((current) => (current + step + count) % count);
  };

  return (
    <div
      data-state={closing ? "closing" : "open"}
      className="folio-overlay fixed inset-0 z-50 flex items-start justify-center bg-black/50 px-4 pt-[12vh]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={inCommands ? "Command palette" : "Search notes"}
        className="folio-palette folio-dialog folio-glass w-full max-w-[540px] overflow-hidden rounded-[6px] border border-ink-800 bg-ink-900 shadow-[0_20px_60px_rgba(0,0,0,0.55)]"
      >
        <div className="folio-palette-field flex items-center gap-2.5 border-b border-ink-800 px-3">
          {inCommands ? (
            <CommandIcon size={15} className="shrink-0 text-ink-600" />
          ) : (
            <SearchIcon size={15} className="shrink-0 text-ink-600" />
          )}
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                event.preventDefault();
                onClose();
              } else if (event.key === "ArrowDown") {
                event.preventDefault();
                moveCursor(1);
              } else if (event.key === "ArrowUp") {
                event.preventDefault();
                moveCursor(-1);
              } else if (event.key === "Enter") {
                event.preventDefault();
                commit(cursor);
              }
            }}
            placeholder={
              inCommands
                ? "Type a command…"
                : "Search notes, tasks and tags… (type > for commands)"
            }
            aria-label={inCommands ? "Search commands" : "Search notes"}
            spellCheck={false}
            className="h-11 w-full bg-transparent text-[13px] text-ink-100 outline-none placeholder:text-ink-600"
          />
          <kbd className="shrink-0 rounded-[3px] border border-ink-800 px-1.5 py-[1px] font-sans text-[10px] text-ink-600">
            esc
          </kbd>
        </div>

        <div ref={listRef} className="folio-palette-list max-h-[46vh] overflow-y-auto py-1">
          {inCommands
            ? filteredCommands.map((command, index) => (
                <button
                  key={command.id}
                  type="button"
                  data-index={index}
                  onMouseEnter={() => setCursor(index)}
                  onClick={() => commit(index)}
                  className={`flex w-full items-center gap-2.5 px-3 py-[7px] text-left transition-colors duration-fast ease-folio ${
                    cursor === index ? "bg-ink-800" : "hover:bg-folio-hover"
                  }`}
                >
                  <span className="min-w-0 flex-1 truncate text-[12.5px] text-ink-200">
                    <Highlight text={command.label} query={commandQuery} />
                  </span>
                  {command.hint ? (
                    <kbd className="shrink-0 rounded-[3px] border border-ink-800 bg-folio-sunken px-1.5 py-[1px] font-sans text-[10px] text-ink-600">
                      {command.hint}
                    </kbd>
                  ) : null}
                </button>
              ))
            : results.map((note, index) => {
                const preview = lockedIds.has(note.id)
                  ? "Locked note · passcode needed"
                  : snippet(note.content) ||
                    note.tasks.map((task) => task.text).join(" · ") ||
                    (note.tags.length > 0
                      ? note.tags.map((tag) => `#${tag}`).join(" ")
                      : "Empty note");
                return (
                  <button
                    key={note.id}
                    type="button"
                    data-index={index}
                    onMouseEnter={() => setCursor(index)}
                    onClick={() => commit(index)}
                    className={`flex w-full items-start gap-2.5 px-3 py-[7px] text-left transition-colors duration-fast ease-folio ${
                      cursor === index ? "bg-ink-800" : "hover:bg-folio-hover"
                    }`}
                  >
                    {note.type === "todo" ? (
                      <ChecklistIcon size={14} className="mt-[2px] shrink-0 text-ink-600" />
                    ) : (
                      <NoteIcon size={14} className="mt-[2px] shrink-0 text-ink-600" />
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[12.5px] text-ink-200">
                        <Highlight text={note.title} query={query} />
                      </span>
                      <span className="block truncate text-[11px] text-ink-600">
                        {preview.slice(0, 110)}
                      </span>
                    </span>
                  </button>
                );
              })}

          {!inCommands && canCreate ? (
            <button
              type="button"
              data-index={results.length}
              onMouseEnter={() => setCursor(results.length)}
              onClick={() => commit(results.length)}
              className={`flex w-full items-center gap-2.5 px-3 py-[7px] text-left text-[12.5px] transition-colors duration-fast ease-folio ${
                cursor === results.length ? "bg-ink-800" : "hover:bg-folio-hover"
              }`}
            >
              <NoteIcon size={14} className="shrink-0 text-ink-600" />
              <span className="truncate text-ink-300">
                Create <span className="text-[#a78bfa]">{query.trim()}</span>
              </span>
            </button>
          ) : null}

          {inCommands && filteredCommands.length === 0 ? (
            <p className="px-3 py-3 text-[12px] text-ink-600">No command matches.</p>
          ) : null}

          {!inCommands && results.length === 0 && !canCreate ? (
            <p className="px-3 py-3 text-[12px] text-ink-600">Nothing matches.</p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
