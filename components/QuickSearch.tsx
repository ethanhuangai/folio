"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { snippet } from "@/lib/links";
import type { Note } from "@/lib/types";
import { ChecklistIcon, CommandIcon, NoteIcon, PlusIcon, SearchIcon } from "./icons";

export type CommandItem = {
  id: string;
  label: string;
  hint?: string;
  /** Small accent dot, used when there are open sticky notes. */
  dot?: boolean;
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
      <span className="f-highlight">{text.slice(index, index + needle.length)}</span>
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
  const cancelMomentumRef = useRef<(() => void) | null>(null);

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

  // Momentum projection for the result list: wheel input glides and settles.
  // Keyboard navigation cancels it at once, and reduced motion keeps native scroll.
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let target = list.scrollTop;
    let current = list.scrollTop;
    let raf = 0;
    let active = false;
    let lastDir = 0;

    const stop = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      active = false;
    };

    const tick = () => {
      const max = Math.max(0, list.scrollHeight - list.clientHeight);
      target = Math.max(0, Math.min(max, target));
      const delta = target - current;
      if (Math.abs(delta) < 0.4) {
        current = target;
        list.scrollTop = current;
        active = false;
        raf = 0;
        return;
      }
      current += delta * 0.28;
      list.scrollTop = current;
      raf = requestAnimationFrame(tick);
    };

    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      const max = Math.max(0, list.scrollHeight - list.clientHeight);
      if (max <= 0) return;
      event.preventDefault();
      const dir = Math.sign(event.deltaY);
      if (!dir) return;
      if (!active) {
        current = list.scrollTop;
        target = current;
      }
      // A direction change starts from where the list is now, so the glide
      // reverses at once instead of finishing the old movement.
      if (dir !== lastDir) target = current + event.deltaY * 1.15;
      else target += event.deltaY * 1.35;
      lastDir = dir;
      if (!active) {
        active = true;
        raf = requestAnimationFrame(tick);
      }
    };

    list.addEventListener("wheel", onWheel, { passive: false });
    const cancel = () => stop();
    cancelMomentumRef.current = cancel;
    return () => {
      list.removeEventListener("wheel", onWheel);
      stop();
      if (cancelMomentumRef.current === cancel) cancelMomentumRef.current = null;
    };
  }, []);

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
      className="f-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={inCommands ? "Command palette" : "Search notes"}
        className="f-palette"
      >
        <div className="f-palette-field">
          {inCommands ? <CommandIcon size={17} /> : <SearchIcon size={17} />}
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              cancelMomentumRef.current?.();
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
              inCommands ? "Type a command…" : "Search notes, tasks and tags…"
            }
            aria-label={inCommands ? "Search commands" : "Search notes"}
            spellCheck={false}
          />
          <kbd className="f-kbd">esc</kbd>
        </div>

        <div ref={listRef} className="f-palette-list">
          <div className="f-palette-label">{inCommands ? "Commands" : "Notes"}</div>

          {inCommands
            ? filteredCommands.map((command, index) => (
                <button
                  key={command.id}
                  type="button"
                  data-index={index}
                  data-active={cursor === index}
                  onMouseEnter={() => setCursor(index)}
                  onClick={() => commit(index)}
                  className="f-palette-row"
                >
                  {command.dot ? <span className="f-palette-dot" aria-hidden="true" /> : null}
                  <span className="f-palette-main">
                    <span className="f-palette-title">
                      <Highlight text={command.label} query={commandQuery} />
                    </span>
                  </span>
                  {command.hint ? <kbd className="f-kbd">{command.hint}</kbd> : null}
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
                    data-active={cursor === index}
                    onMouseEnter={() => setCursor(index)}
                    onClick={() => commit(index)}
                    className="f-palette-row"
                  >
                    {note.type === "todo" ? (
                      <ChecklistIcon size={15} className="f-palette-icon" />
                    ) : (
                      <NoteIcon size={15} className="f-palette-icon" />
                    )}
                    <span className="f-palette-main">
                      <span className="f-palette-title">
                        <Highlight text={note.title} query={query} />
                      </span>
                      <span className="f-palette-sub">{preview.slice(0, 110)}</span>
                    </span>
                  </button>
                );
              })}

          {!inCommands && canCreate ? (
            <button
              type="button"
              data-index={results.length}
              data-active={cursor === results.length}
              onMouseEnter={() => setCursor(results.length)}
              onClick={() => commit(results.length)}
              className="f-palette-row"
            >
              <PlusIcon size={15} className="f-palette-icon" />
              <span className="f-palette-main">
                <span className="f-palette-title">
                  Create <span className="f-highlight">{query.trim()}</span>
                </span>
                <span className="f-palette-sub">New note</span>
              </span>
            </button>
          ) : null}

          {inCommands && filteredCommands.length === 0 ? (
            <p className="f-palette-empty">No command matches.</p>
          ) : null}

          {!inCommands && results.length === 0 && !canCreate ? (
            <p className="f-palette-empty">Nothing matches.</p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
