"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { allTags } from "@/lib/tags";
import type { Note, SortMode } from "@/lib/types";
import {
  ArchiveIcon,
  CheckIcon,
  ChecklistIcon,
  ChevronDownIcon,
  LockIcon,
  MoreIcon,
  NoteIcon,
  PinIcon,
  PlusIcon,
  TrashIcon,
} from "./icons";

type Props = {
  notes: Note[];
  activeNoteId?: string;
  activeTag: string | null;
  archivedCount: number;
  trashCount: number;
  onTag: (tag: string | null) => void;
  onOpen: (id: string) => void;
  onCreateNote: () => void;
  onCreateTodo: () => void;
  onOpenArchive: () => void;
  onOpenTrash: () => void;
  onTogglePin: (id: string, pinned: boolean) => void;
  onArchive: (id: string) => void;
  onTrash: (id: string) => void;
  lockedIds: Set<string>;
  onLockNote: (id: string) => void;
  onUnlockNote: (id: string) => void;
  onLockNow: (id: string) => void;
  onRemoveLock: (id: string) => void;
};

function ContextItem({
  icon,
  label,
  onClick,
  danger = false,
}: {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className={`f-menu-item${danger ? " f-danger" : ""}`}
    >
      <span className="f-menu-icon">{icon}</span>
      <span className="flex-1 truncate">{label}</span>
    </button>
  );
}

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
  locked,
  onOpen,
  onContextMenu,
  onMore,
}: {
  note: Note;
  active: boolean;
  locked: boolean;
  onOpen: (id: string) => void;
  onContextMenu: (event: React.MouseEvent, note: Note) => void;
  onMore: (anchor: HTMLElement, note: Note) => void;
}) {
  const openTasks = locked ? 0 : note.tasks.filter((task) => !task.done).length;
  const Icon = locked ? LockIcon : note.type === "todo" ? ChecklistIcon : NoteIcon;

  return (
    <div className="f-row">
      <button
        type="button"
        onClick={() => onOpen(note.id)}
        onContextMenu={(event) => onContextMenu(event, note)}
        title={note.title}
        aria-current={active ? "page" : undefined}
        className="f-note-row"
      >
        <Icon size={15} className="f-note-row-icon" />
        <span className="f-note-row-title">{note.title}</span>
        <span className="f-note-badges">
          {note.pinned ? <PinIcon size={12} /> : null}
          {note.type === "todo" && openTasks > 0 ? <span>{openTasks}</span> : null}
        </span>
      </button>
      <button
        type="button"
        aria-label={`Actions for ${note.title}`}
        title="Note actions"
        onClick={(event) => onMore(event.currentTarget, note)}
        className="f-row-more"
      >
        <MoreIcon size={14} />
      </button>
    </div>
  );
}

export default function Explorer({
  notes,
  activeNoteId,
  activeTag,
  archivedCount,
  trashCount,
  onTag,
  onOpen,
  onCreateNote,
  onCreateTodo,
  onOpenArchive,
  onOpenTrash,
  onTogglePin,
  onArchive,
  onTrash,
  lockedIds,
  onLockNote,
  onUnlockNote,
  onLockNow,
  onRemoveLock,
}: Props) {
  const [sort, setSort] = useState<SortMode>("updated");
  const [sortOpen, setSortOpen] = useState(false);
  const [menu, setMenu] = useState<{
    note: Note;
    x: number;
    y: number;
    originX: number;
    originY: number;
  } | null>(null);
  const sortRef = useRef<HTMLDivElement>(null);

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

  const chooseSort = (next: SortMode) => {
    setSort(next);
    setSortOpen(false);
    try {
      window.localStorage.setItem(SORT_KEY, next);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (!sortOpen) return;
    const onDown = (event: MouseEvent) => {
      if (sortRef.current && !sortRef.current.contains(event.target as Node)) {
        setSortOpen(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSortOpen(false);
    };
    const onBlur = () => setSortOpen(false);
    document.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    window.addEventListener("blur", onBlur);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("blur", onBlur);
    };
  }, [sortOpen]);

  useEffect(() => {
    if (!menu) return;
    const close = () => setMenu(null);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenu(null);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    window.addEventListener("blur", close);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
      window.removeEventListener("blur", close);
      window.removeEventListener("keydown", onKey);
    };
  }, [menu]);

  const openMenuAt = (
    x: number,
    y: number,
    note: Note,
    originX: number = x,
    originY: number = y,
  ) => {
    const left = Math.max(8, Math.min(x, window.innerWidth - 216));
    const top = Math.max(8, Math.min(y, window.innerHeight - 300));
    setMenu({
      note,
      x: left,
      y: top,
      originX: Math.max(0, Math.min(208, originX - left)),
      originY: Math.max(0, Math.min(300, originY - top)),
    });
  };

  const openContextMenu = (event: React.MouseEvent, note: Note) => {
    event.preventDefault();
    openMenuAt(event.clientX, event.clientY, note, event.clientX, event.clientY);
  };

  const openMoreMenu = (anchor: HTMLElement, note: Note) => {
    const rect = anchor.getBoundingClientRect();
    openMenuAt(rect.right - 208, rect.bottom + 4, note, rect.right, rect.bottom);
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
      return diff || a.title.localeCompare(b.title, undefined, { sensitivity: "base" });
    });
  }, [notes, activeTag, sort]);

  const pages = visible.filter((note) => note.type === "note");
  const todos = visible.filter((note) => note.type === "todo");
  const isEmptyFiltered = Boolean(activeTag) && visible.length === 0;

  return (
    <aside aria-label="File explorer" className="f-explorer f-pane">
      <div className="f-explorer-head">
        <div className="f-explorer-brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/folio/folio-mark.svg"
            alt=""
            width={18}
            height={18}
            draggable={false}
          />
          <span className="f-wordmark">Folio</span>
        </div>

        <div className="f-explorer-tools">
          <button
            type="button"
            onClick={onCreateNote}
            aria-label="New note"
            title="New note (Alt+N)"
            className="f-icon-btn"
          >
            <PlusIcon size={17} />
          </button>

          <div ref={sortRef} className="f-sort">
            <button
              type="button"
              onClick={() => setSortOpen((value) => !value)}
              aria-haspopup="menu"
              aria-expanded={sortOpen}
              title={`Sort by ${SORT_LABEL[sort].toLowerCase()}`}
              className="f-sort-btn"
            >
              {SORT_LABEL[sort]}
              <ChevronDownIcon size={12} />
            </button>
            {sortOpen ? (
              <div role="menu" aria-label="Sort notes" className="f-menu f-sort-menu">
                <div className="f-palette-label">Sort by</div>
                {SORT_ORDER.map((option) => (
                  <button
                    key={option}
                    type="button"
                    role="menuitemradio"
                    aria-checked={sort === option}
                    onClick={() => chooseSort(option)}
                    className="f-menu-item"
                  >
                    <span className="flex-1">{SORT_LABEL[option]}</span>
                    {sort === option ? (
                      <CheckIcon size={12} className="f-sort-check" />
                    ) : null}
                  </button>
                ))}
                <div className="f-menu-sep" />
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setSortOpen(false);
                    onCreateTodo();
                  }}
                  className="f-menu-item"
                >
                  <span className="f-menu-icon">
                    <ChecklistIcon size={14} />
                  </span>
                  <span className="flex-1">New todo list</span>
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <div className="f-explorer-scroll">
        {notes.length === 0 ? (
          <div className="px-2 py-4">
            <p className="f-empty-title">Your vault is empty.</p>
            <p className="f-empty-copy mx-0">
              Start with a note, or press Ctrl+K and type a name.
            </p>
          </div>
        ) : (
          <>
            {tags.length > 0 ? (
              <>
                <div className="f-explorer-section f-eyebrow">Tags</div>
                <div className="f-explorer-tags">
                  {tags.map(({ tag, count }) => {
                    const active = activeTag === tag;
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => onTag(active ? null : tag)}
                        aria-pressed={active}
                        title={active ? `Clear filter #${tag}` : `Filter by #${tag}`}
                        className="f-tag-filter"
                      >
                        <span className="f-hash">#</span>
                        {tag}
                        <span className="f-count">{count}</span>
                      </button>
                    );
                  })}
                </div>
              </>
            ) : null}

            {isEmptyFiltered ? (
              <p className="f-explorer-note">No files with #{activeTag}.</p>
            ) : null}

            <div className="f-explorer-section f-eyebrow">Notes</div>
            <div className="flex flex-col gap-px">
              {pages.map((note) => (
                <NoteRow
                  key={note.id}
                  note={note}
                  active={note.id === activeNoteId}
                  locked={lockedIds.has(note.id)}
                  onOpen={onOpen}
                  onContextMenu={openContextMenu}
                  onMore={openMoreMenu}
                />
              ))}
              {pages.length === 0 && !isEmptyFiltered ? (
                <p className="f-explorer-note">{activeTag ? "No notes with this tag." : "No notes yet."}</p>
              ) : null}
            </div>

            <div className="f-explorer-section f-eyebrow">Todo lists</div>
            <div className="flex flex-col gap-px">
              {todos.map((note) => (
                <NoteRow
                  key={note.id}
                  note={note}
                  active={note.id === activeNoteId}
                  locked={lockedIds.has(note.id)}
                  onOpen={onOpen}
                  onContextMenu={openContextMenu}
                  onMore={openMoreMenu}
                />
              ))}
              {todos.length === 0 && !isEmptyFiltered ? (
                <p className="f-explorer-note">{activeTag ? "No lists with this tag." : "No lists yet."}</p>
              ) : null}
            </div>
          </>
        )}
      </div>

      <div className="f-explorer-foot">
        <span>
          {activeTag
            ? `${visible.length} of ${notes.length} ${notes.length === 1 ? "file" : "files"}`
            : `${notes.length} ${notes.length === 1 ? "file" : "files"}`}
        </span>
        <span className="f-explorer-foot-actions">
          <button type="button" onClick={onOpenArchive} title="Open Archive" className="f-link-btn">
            Archive{archivedCount > 0 ? ` ${archivedCount}` : ""}
          </button>
          <button type="button" onClick={onOpenTrash} title="Open Trash" className="f-link-btn">
            Trash{trashCount > 0 ? ` ${trashCount}` : ""}
          </button>
        </span>
      </div>

      {menu
        ? createPortal(
            <div
              role="menu"
              aria-label="Note actions"
              style={{
                left: menu.x,
                top: menu.y,
                transformOrigin: `${menu.originX}px ${menu.originY}px`,
              }}
              onMouseDown={(event) => event.stopPropagation()}
              className="f-menu f-context-menu"
            >
              <ContextItem
                icon={<NoteIcon size={14} />}
                label="Open"
                onClick={() => {
                  setMenu(null);
                  onOpen(menu.note.id);
                }}
              />
              <ContextItem
                icon={<PinIcon size={14} />}
                label={menu.note.pinned ? "Unpin note" : "Pin note"}
                onClick={() => {
                  setMenu(null);
                  onTogglePin(menu.note.id, !menu.note.pinned);
                }}
              />
              {!menu.note.lock ? (
                <ContextItem
                  icon={<LockIcon size={14} />}
                  label="Lock note…"
                  onClick={() => {
                    setMenu(null);
                    onLockNote(menu.note.id);
                  }}
                />
              ) : lockedIds.has(menu.note.id) ? (
                <>
                  <ContextItem
                    icon={<LockIcon size={14} />}
                    label="Unlock note"
                    onClick={() => {
                      setMenu(null);
                      onUnlockNote(menu.note.id);
                    }}
                  />
                  <ContextItem
                    icon={<LockIcon size={14} />}
                    label="Remove lock…"
                    onClick={() => {
                      setMenu(null);
                      onRemoveLock(menu.note.id);
                    }}
                  />
                </>
              ) : (
                <>
                  <ContextItem
                    icon={<LockIcon size={14} />}
                    label="Lock now"
                    onClick={() => {
                      setMenu(null);
                      onLockNow(menu.note.id);
                    }}
                  />
                  <ContextItem
                    icon={<LockIcon size={14} />}
                    label="Remove lock"
                    onClick={() => {
                      setMenu(null);
                      onRemoveLock(menu.note.id);
                    }}
                  />
                </>
              )}
              <div className="f-menu-sep" />
              <ContextItem
                icon={<ArchiveIcon size={14} />}
                label="Archive"
                onClick={() => {
                  setMenu(null);
                  onArchive(menu.note.id);
                }}
              />
              <ContextItem
                icon={<TrashIcon size={14} />}
                label="Move to Trash"
                danger
                onClick={() => {
                  setMenu(null);
                  onTrash(menu.note.id);
                }}
              />
            </div>,
            document.body,
          )
        : null}
    </aside>
  );
}
