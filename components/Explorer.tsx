"use client";

import { useEffect, useMemo, useState } from "react";
import { allTags } from "@/lib/tags";
import type { Note, SortMode } from "@/lib/types";
import {
  ChecklistIcon,
  ChevronDownIcon,
  NoteIcon,
  PinIcon,
  PlusIcon,
} from "./icons";

type Props = {
  notes: Note[];
  activeNoteId?: string;
  activeTag: string | null;
  onTag: (tag: string | null) => void;
  onOpen: (id: string) => void;
  onCreateNote: () => void;
  onCreateTodo: () => void;
};

const SORT_KEY = "folio.sort.v1";
const SORT_LABEL: Record<SortMode, string> = {
  updated: "Updated",
  created: "Created",
  title: "Title",
};
const SORT_ORDER: SortMode[] = ["updated", "created", "title"];

function timeValue(value: string): number {
  const time = Date.parse(value);
  return Number.isNaN(time) ? 0 : time;
}

function NoteRow({
  note,
  active,
  onOpen,
}: {
  note: Note;
  active: boolean;
  onOpen: (id: string) => void;
}) {
  const openTasks = note.tasks.filter((task) => !task.done).length;

  return (
    <button
      type="button"
      onClick={() => onOpen(note.id)}
      title={note.title}
      aria-current={active ? "page" : undefined}
      className={`folio-note-row group flex h-[27px] w-full items-center gap-2 rounded-[3px] px-2 text-left text-[13px] transition-colors ${
        active
          ? "bg-ink-800 text-ink-100"
          : "text-ink-300 hover:bg-folio-hover2 hover:text-ink-100"
      }`}
    >
      {note.type === "todo" ? (
        <ChecklistIcon
          size={14}
          className={`transition-colors ${active ? "text-ink-400" : "text-ink-600 group-hover:text-ink-500"}`}
        />
      ) : (
        <NoteIcon
          size={14}
          className={`transition-colors ${active ? "text-ink-400" : "text-ink-600 group-hover:text-ink-500"}`}
        />
      )}
      <span className="truncate">{note.title}</span>
      <span className="ml-auto flex shrink-0 items-center gap-1.5">
        {note.pinned ? (
          <PinIcon size={11} className="text-ink-500" />
        ) : null}
        {note.type === "todo" && openTasks > 0 ? (
          <span className="text-[11px] tabular-nums text-ink-600">{openTasks}</span>
        ) : null}
      </span>
    </button>
  );
}

export default function Explorer({
  notes,
  activeNoteId,
  activeTag,
  onTag,
  onOpen,
  onCreateNote,
  onCreateTodo,
}: Props) {
  const [sort, setSort] = useState<SortMode>("updated");

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(SORT_KEY);
      if (stored === "updated" || stored === "created" || stored === "title") {
        setSort(stored);
      }
    } catch {
      // Sorting still works for this session.
    }
  }, []);

  const cycleSort = () => {
    const next = SORT_ORDER[(SORT_ORDER.indexOf(sort) + 1) % SORT_ORDER.length];
    setSort(next);
    try {
      window.localStorage.setItem(SORT_KEY, next);
    } catch {
      // ignore
    }
  };

  const tags = useMemo(() => allTags(notes), [notes]);

  useEffect(() => {
    if (activeTag && !tags.some((entry) => entry.tag === activeTag)) {
      onTag(null);
    }
  }, [activeTag, tags, onTag]);

  const visible = useMemo(() => {
    const filtered = activeTag
      ? notes.filter((note) => note.tags.includes(activeTag))
      : notes;
    return [...filtered].sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      if (sort === "title") {
        return a.title.localeCompare(b.title, undefined, { sensitivity: "base" });
      }
      const diff =
        sort === "created"
          ? timeValue(b.created) - timeValue(a.created)
          : timeValue(b.updated) - timeValue(a.updated);
      return (
        diff ||
        a.title.localeCompare(b.title, undefined, { sensitivity: "base" })
      );
    });
  }, [notes, activeTag, sort]);

  const pages = visible.filter((note) => note.type === "note");
  const todos = visible.filter((note) => note.type === "todo");
  const isEmptyFiltered = Boolean(activeTag) && visible.length === 0;

  return (
    <aside
      aria-label="File explorer"
      className="folio-explorer folio-glass flex w-[240px] shrink-0 flex-col bg-ink-900"
    >
      <div className="flex h-9 shrink-0 items-center justify-between border-b border-folio-line pl-2.5 pr-1.5">
        <div className="flex items-center gap-1.5 text-[11.5px] font-medium tracking-[0.06em] text-ink-400">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/folio/folio-mark.svg"
            alt=""
            width={15}
            height={15}
            draggable={false}
            className="folio-logo-tile h-[15px] w-[15px] select-none"
          />
          <span className="uppercase">Folio</span>
        </div>
        <button
          type="button"
          onClick={cycleSort}
          title={`Sort by ${SORT_LABEL[sort].toLowerCase()} · click to change`}
          aria-label={`Sort notes by ${SORT_LABEL[sort]}. Click to change.`}
          className="folio-pill-btn folio-press flex items-center gap-1 rounded-[3px] px-1.5 py-[3px] text-[10.5px] text-ink-600 transition-colors hover:bg-folio-hover2 hover:text-ink-300"
        >
          {SORT_LABEL[sort]}
          <ChevronDownIcon size={10} />
        </button>
      </div>

      <div className="flex shrink-0 flex-col gap-[1px] px-1.5 py-1.5">
        <button
          type="button"
          onClick={onCreateNote}
          className="folio-pill-btn folio-press flex items-center gap-1.5 rounded-[3px] px-2 py-[4px] text-left text-[12px] text-ink-400 transition-colors hover:bg-folio-hover2 hover:text-ink-100"
        >
          <PlusIcon size={13} className="text-ink-500" />
          New Note
        </button>
        <button
          type="button"
          onClick={onCreateTodo}
          className="folio-pill-btn folio-press flex items-center gap-1.5 rounded-[3px] px-2 py-[4px] text-left text-[12px] text-ink-400 transition-colors hover:bg-folio-hover2 hover:text-ink-100"
        >
          <PlusIcon size={13} className="text-ink-500" />
          New Todo List
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-1.5 pb-4">
        {notes.length === 0 ? (
          <div className="px-2 py-6">
            <p className="text-[12px] text-ink-400">Your vault is empty.</p>
            <p className="mt-1 text-[11px] leading-relaxed text-ink-600">
              Start with a note, or press Ctrl+K and type a name.
            </p>
          </div>
        ) : (
          <>
            {tags.length > 0 ? (
              <>
                <div className="px-2 pb-1 pt-3 text-[10px] font-medium uppercase tracking-[0.12em] text-ink-600">
                  Tags
                </div>
                <div className="flex flex-wrap gap-1 px-2 pb-1">
                  {tags.map(({ tag, count }) => {
                    const active = activeTag === tag;
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => onTag(active ? null : tag)}
                        aria-pressed={active}
                        title={active ? `Clear filter #${tag}` : `Filter by #${tag}`}
                        className={`folio-press inline-flex h-[21px] items-center gap-1 rounded-[3px] px-1.5 text-[11px] transition-colors ${
                          active
                            ? "bg-ink-800 text-[#a78bfa]"
                            : "bg-folio-soft text-ink-400 hover:bg-ink-800 hover:text-ink-200"
                        }`}
                      >
                        #{tag}
                        <span
                          className={`tabular-nums ${active ? "text-[#a78bfa]/70" : "text-ink-600"}`}
                        >
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </>
            ) : null}

            {isEmptyFiltered ? (
              <p className="px-2 py-3 text-[12px] text-ink-600">
                No files with #{activeTag}.
              </p>
            ) : null}

            <div className="px-2 pb-1 pt-3 text-[10px] font-medium uppercase tracking-[0.12em] text-ink-600">
              Notes
            </div>
            <div className="flex flex-col gap-[1px]">
              {pages.map((note) => (
                <NoteRow
                  key={note.id}
                  note={note}
                  active={note.id === activeNoteId}
                  onOpen={onOpen}
                />
              ))}
              {pages.length === 0 && !isEmptyFiltered ? (
                <p className="px-2 py-1 text-[12px] text-ink-600">
                  {activeTag ? "No notes with this tag." : "No notes yet."}
                </p>
              ) : null}
            </div>

            <div className="px-2 pb-1 pt-5 text-[10px] font-medium uppercase tracking-[0.12em] text-ink-600">
              Todo lists
            </div>
            <div className="flex flex-col gap-[1px]">
              {todos.map((note) => (
                <NoteRow
                  key={note.id}
                  note={note}
                  active={note.id === activeNoteId}
                  onOpen={onOpen}
                />
              ))}
              {todos.length === 0 && !isEmptyFiltered ? (
                <p className="px-2 py-1 text-[12px] text-ink-600">
                  {activeTag ? "No lists with this tag." : "No lists yet."}
                </p>
              ) : null}
            </div>
          </>
        )}
      </div>

      <div className="shrink-0 border-t border-folio-line px-3 py-[7px] text-[10.5px] text-ink-600">
        {activeTag
          ? `${visible.length} of ${notes.length} ${notes.length === 1 ? "file" : "files"} · local vault`
          : `${notes.length} ${notes.length === 1 ? "file" : "files"} · local vault`}
      </div>
    </aside>
  );
}
