"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { attachmentMarkdown, uploadAttachment } from "@/lib/attachments";
import { copyText, downloadMarkdown, exportFileName, noteToMarkdown } from "@/lib/export";
import { backlinksFor, wordCount } from "@/lib/links";
import { toggleCheckboxLine } from "@/lib/markdown";
import { cleanTag, MAX_TAGS } from "@/lib/tags";
import type { Attachment, Note, SaveState } from "@/lib/types";
import Markdown from "./Markdown";
import TaskList from "./TaskList";
import {
  ArchiveIcon,
  BookIcon,
  CheckIcon,
  CloseIcon,
  CopyIcon,
  DownloadIcon,
  FocusIcon,
  LinkIcon,
  LockIcon,
  MoreIcon,
  PencilIcon,
  PinIcon,
  PrinterIcon,
  TrashIcon,
} from "./icons";

export const DOC_SIZES = [14, 15.5, 17, 18.5] as const;

type Props = {
  note: Note;
  notes: Note[];
  mode: "reading" | "editing";
  onMode: (mode: "reading" | "editing") => void;
  onPatch: (patch: Partial<Note>) => void;
  onOpenNote: (id: string) => void;
  onOpenTitle: (title: string) => void;
  onFilterTag: (tag: string) => void;
  saveState: SaveState;
  onRetrySave: () => void;
  onNotify: (message: string) => void;
  onToggleFocus: () => void;
  docSize: number;
  onDocSize: (size: number) => void;
  typewriter: boolean;
  focus: boolean;
  locked: boolean;
  onUnlock: () => void;
  onRemoveLock: () => void;
  onToggleArchive: () => void;
  onTrash: () => void;
  onPrint: () => void;
};

/** Remove every markdown reference to one local attachment from the note body. */
function stripAttachment(content: string, file: string): string {
  const escaped = file.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(`^[ \\t]*!?\\[[^\\]\\n]*\\]\\(attachments/${escaped}\\)[ \\t]*(?:\\r?\\n)?`, "gm");
  return content.replace(pattern, "").replace(/\n{3,}/g, "\n\n").replace(/\s+$/, "");
}

/** Add a block at the caret, or at the end when there is no caret. */
function insertBlockAt(
  content: string,
  caret: number | null,
  block: string,
): { content: string; caret: number } {
  if (caret === null) {
    const base = content.replace(/\s+$/, "");
    const next = base ? `${base}\n\n${block}` : block;
    return { content: next, caret: next.length };
  }
  const before = content.slice(0, caret);
  const after = content.slice(caret);
  const prefix = before.length === 0
    ? ""
    : before.endsWith("\n\n")
      ? ""
      : before.endsWith("\n")
        ? "\n"
        : "\n\n";
  const suffix = after.length === 0
    ? ""
    : after.startsWith("\n\n")
      ? ""
      : after.startsWith("\n")
        ? "\n"
        : "\n\n";
  const next = `${before}${prefix}${block}${suffix}${after}`;
  return { content: next, caret: before.length + prefix.length + block.length };
}

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function SaveIndicator({
  state,
  onRetry,
}: {
  state: SaveState;
  onRetry: () => void;
}) {
  return (
    <span aria-live="polite" className="f-save">
      {state === "saving" ? (
        <>
          <span className="f-save-dot f-dot" aria-hidden="true" />
          <span className="sr-only">Saving…</span>
        </>
      ) : null}
      {state === "saved" ? (
        <>
          <CheckIcon size={12} className="f-save-icon" />
          <span className="sr-only">Saved</span>
        </>
      ) : null}
      {state === "error" ? (
        <>
          <span className="folio-error-text">Not saved</span>
          <button type="button" onClick={onRetry} className="f-save-retry">
            Retry
          </button>
        </>
      ) : null}
    </span>
  );
}

function MenuItem({
  icon,
  label,
  hint,
  onClick,
  danger = false,
  disabled = false,
}: {
  icon: React.ReactNode;
  label: string;
  hint?: string;
  onClick: () => void;
  danger?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      disabled={disabled}
      className={`f-menu-item${danger ? " f-danger" : ""}`}
    >
      <span className="f-menu-icon">{icon}</span>
      <span className="flex-1 truncate">{label}</span>
      {hint ? <span className="f-menu-hint">{hint}</span> : null}
    </button>
  );
}

export default function Editor({
  note,
  notes,
  mode,
  onMode,
  onPatch,
  onOpenNote,
  onOpenTitle,
  onFilterTag,
  saveState,
  onRetrySave,
  onNotify,
  onToggleFocus,
  docSize,
  onDocSize,
  typewriter,
  focus,
  locked,
  onUnlock,
  onRemoveLock,
  onToggleArchive,
  onTrash,
  onPrint,
}: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [tagDraft, setTagDraft] = useState("");
  const [tagOpen, setTagOpen] = useState(false);
  const [attaching, setAttaching] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const dragDepth = useRef(0);

  const isNote = note.type === "note";
  const backlinks = useMemo(() => backlinksFor(notes, note), [notes, note]);
  const done = note.tasks.filter((task) => task.done).length;
  const total = note.tasks.length;
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);
  const sizeIndex = DOC_SIZES.reduce(
    (best, size, index) =>
      Math.abs(size - docSize) < Math.abs(DOC_SIZES[best] - docSize) ? index : best,
    0,
  );

  // Auto-grow the markdown textarea to fit its content.
  useEffect(() => {
    const element = textareaRef.current;
    if (!element) return;
    element.style.height = "auto";
    element.style.height = `${element.scrollHeight}px`;
    // `note` covers a workspace reload, which swaps in fresh note objects
    // with the same id and content while the editor stays mounted.
  }, [note, mode, docSize]);

  // Typewriter scrolling: keep the caret line near the middle of the view.
  const centerCaret = useCallback(() => {
    if (!typewriter || mode !== "editing") return;
    const textarea = textareaRef.current;
    const scroller = scrollRef.current;
    if (!textarea || !scroller) return;

    const start = textarea.selectionStart ?? 0;
    const style = window.getComputedStyle(textarea);
    const mirror = document.createElement("div");
    mirror.style.position = "absolute";
    mirror.style.top = "0";
    mirror.style.left = "0";
    mirror.style.visibility = "hidden";
    mirror.style.pointerEvents = "none";
    mirror.style.whiteSpace = "pre-wrap";
    mirror.style.overflowWrap = "break-word";
    mirror.style.width = `${textarea.clientWidth}px`;
    mirror.style.fontFamily = style.fontFamily;
    mirror.style.fontSize = style.fontSize;
    mirror.style.fontWeight = style.fontWeight;
    mirror.style.lineHeight = style.lineHeight;
    mirror.style.letterSpacing = style.letterSpacing;
    mirror.style.tabSize = style.tabSize;
    mirror.textContent = textarea.value.slice(0, start);
    const marker = document.createElement("span");
    marker.textContent = "\u200b";
    mirror.appendChild(marker);
    document.body.appendChild(mirror);
    const caretTop = marker.offsetTop;
    document.body.removeChild(mirror);

    const lineHeight = parseFloat(style.lineHeight) || 24;
    const textareaTop =
      textarea.getBoundingClientRect().top -
      scroller.getBoundingClientRect().top +
      scroller.scrollTop;
    const target =
      textareaTop + caretTop - scroller.clientHeight / 2 + lineHeight / 2;
    const max = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
    scroller.scrollTop = Math.max(0, Math.min(max, target));
  }, [typewriter, mode]);

  useEffect(() => {
    if (!typewriter || mode !== "editing") return;
    const frame = requestAnimationFrame(centerCaret);
    return () => cancelAnimationFrame(frame);
  }, [note.content, typewriter, mode, docSize, centerCaret]);

  // Close the action menu on an outside click or Escape.
  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (focus) setMenuOpen(false);
  }, [focus]);

  const commitTitle = () => {
    const base = note.title.trim() || "Untitled";
    const taken = new Set(
      notes
        .filter((candidate) => candidate.id !== note.id)
        .map((candidate) => candidate.title.trim().toLowerCase()),
    );
    let candidate = base;
    let suffix = 2;
    while (taken.has(candidate.toLowerCase())) {
      candidate = `${base} ${suffix}`;
      suffix += 1;
    }
    candidate = candidate.slice(0, 120);
    if (candidate !== note.title) onPatch({ title: candidate });
  };

  const addTag = () => {
    const tag = cleanTag(tagDraft);
    setTagDraft("");
    if (!tag) return;
    if (note.tags.includes(tag)) return;
    if (note.tags.length >= MAX_TAGS) {
      onNotify(`A note can hold up to ${MAX_TAGS} tags.`);
      return;
    }
    onPatch({ tags: [...note.tags, tag] });
  };

  const removeTag = (tag: string) => {
    onPatch({ tags: note.tags.filter((item) => item !== tag) });
  };

  const attachFiles = useCallback(
    async (files: File[]) => {
      const valid = files.filter((file) => file.size > 0);
      if (valid.length === 0) return;
      setAttaching(true);
      const textarea = mode === "editing" ? textareaRef.current : null;
      const selection = textarea ? textarea.selectionStart : null;
      const baseContent = textarea ? textarea.value : note.content;
      try {
        const results = await Promise.allSettled(
          valid.map((file) => uploadAttachment(file)),
        );
        const uploaded: Attachment[] = [];
        for (const result of results) {
          if (result.status === "fulfilled") uploaded.push(result.value);
        }
        const failed = results.length - uploaded.length;
        if (uploaded.length > 0) {
          const block = uploaded.map(attachmentMarkdown).join("\n\n");
          const inserted = insertBlockAt(baseContent, selection, block);
          onPatch({
            content: inserted.content,
            attachments: [...note.attachments, ...uploaded],
          });
          if (textarea) {
            requestAnimationFrame(() => {
              const element = textareaRef.current;
              if (element) {
                element.focus();
                element.setSelectionRange(inserted.caret, inserted.caret);
              }
            });
          }
          onNotify(
            uploaded.length === 1
              ? `Attached ${uploaded[0].name}.`
              : `Attached ${uploaded.length} files.`,
          );
        }
        if (failed > 0) {
          onNotify(
            failed === 1 ? "One file could not be attached." : `${failed} files could not be attached.`,
          );
        }
      } finally {
        setAttaching(false);
      }
    },
    [mode, note.attachments, note.content, onNotify, onPatch],
  );

  const removeAttachment = useCallback(
    (file: string) => {
      onPatch({
        content: stripAttachment(note.content, file),
        attachments: note.attachments.filter((item) => item.file !== file),
      });
      void fetch(`/api/attachments/${encodeURIComponent(file)}`, { method: "DELETE" }).catch(
        () => undefined,
      );
      onNotify("Attachment removed.");
    },
    [note.attachments, note.content, onNotify, onPatch],
  );

  const copyMarkdown = async () => {
    const ok = await copyText(noteToMarkdown(note));
    onNotify(ok ? "Markdown copied." : "Could not copy. Use Export instead.");
  };

  const exportMarkdown = () => {
    const name = downloadMarkdown(note);
    onNotify(`Exported ${name}.`);
  };

  const hasFiles = (event: React.DragEvent) =>
    Array.from(event.dataTransfer.types ?? []).includes("Files");

  if (locked) {
    return (
      <div className="f-editor f-view f-editor-locked">
        <div className="flex max-w-[340px] flex-col items-center text-center">
          <span className="f-lock-glyph">
            <LockIcon size={19} />
          </span>
          <p className="f-empty-title mt-5">This note is locked</p>
          <p className="f-empty-copy">
            Enter the passcode to read or edit it. Its content stays hidden in the explorer,
            search and AI Buddy until then.
          </p>
          <div className="mt-5 flex items-center gap-2">
            <button type="button" onClick={onUnlock} className="f-btn f-btn-sm">
              Unlock
            </button>
            <button type="button" onClick={onRemoveLock} className="f-btn f-btn-sm f-btn-quiet">
              Remove lock…
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={scrollRef}
      onPaste={(event) => {
        const files: File[] = [];
        if (event.clipboardData.files?.length) {
          files.push(...Array.from(event.clipboardData.files));
        } else if (event.clipboardData.items) {
          for (const item of Array.from(event.clipboardData.items)) {
            if (item.kind !== "file") continue;
            const file = item.getAsFile();
            if (file) files.push(file);
          }
        }
        if (files.length > 0) {
          event.preventDefault();
          void attachFiles(files);
        }
      }}
      onDragEnter={(event) => {
        if (!hasFiles(event)) return;
        event.preventDefault();
        dragDepth.current += 1;
        setDragActive(true);
      }}
      onDragOver={(event) => {
        if (!hasFiles(event)) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = "copy";
      }}
      onDragLeave={() => {
        if (dragDepth.current === 0) return;
        dragDepth.current = Math.max(0, dragDepth.current - 1);
        if (dragDepth.current === 0) setDragActive(false);
      }}
      onDrop={(event) => {
        if (!hasFiles(event)) return;
        event.preventDefault();
        dragDepth.current = 0;
        setDragActive(false);
        const files = Array.from(event.dataTransfer.files);
        if (files.length > 0) void attachFiles(files);
      }}
      className="f-editor f-view"
      data-focus={focus ? "true" : undefined}
    >
      {dragActive ? (
        <div className="f-drop">Drop to attach</div>
      ) : null}
      <div className="f-editor-inner">
        {!focus ? (
          <div className="f-editor-bar">
            <div className="f-editor-bar-tools">
              {isNote ? (
                <div role="group" aria-label="Editor mode" className="f-seg">
                  <button
                    type="button"
                    aria-pressed={mode === "reading"}
                    onClick={() => onMode("reading")}
                    className="f-seg-btn"
                  >
                    <BookIcon size={13} />
                    Reading
                  </button>
                  <button
                    type="button"
                    aria-pressed={mode === "editing"}
                    onClick={() => onMode("editing")}
                    className="f-seg-btn"
                  >
                    <PencilIcon size={13} />
                    Editing
                  </button>
                </div>
              ) : null}

              <div ref={menuRef} className="relative">
                <button
                  type="button"
                  aria-label="Note actions"
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                  title="Note actions"
                  onClick={() => setMenuOpen((value) => !value)}
                  className="f-icon-btn"
                >
                  <MoreIcon size={16} />
                </button>
                {menuOpen ? (
                  <div
                    role="menu"
                    aria-label="Note actions"
                    className="f-menu absolute right-0 top-[34px] z-30 w-[224px]"
                  >
                    <MenuItem
                      icon={<PinIcon size={14} />}
                      label={note.pinned ? "Unpin note" : "Pin note"}
                      onClick={() => {
                        setMenuOpen(false);
                        onPatch({ pinned: !note.pinned });
                      }}
                    />
                    <MenuItem
                      icon={<CopyIcon size={14} />}
                      label="Copy as Markdown"
                      onClick={() => {
                        setMenuOpen(false);
                        void copyMarkdown();
                      }}
                    />
                    <MenuItem
                      icon={<DownloadIcon size={14} />}
                      label="Export .md"
                      onClick={() => {
                        setMenuOpen(false);
                        exportMarkdown();
                      }}
                    />
                    <MenuItem
                      icon={<PrinterIcon size={14} />}
                      label="Print or save PDF"
                      onClick={() => {
                        setMenuOpen(false);
                        onPrint();
                      }}
                    />
                    {isNote ? (
                      <>
                        <div className="f-menu-sep" />
                        <MenuItem
                          icon={<span className="f-menu-glyph">A−</span>}
                          label="Smaller text"
                          disabled={sizeIndex === 0}
                          onClick={() => {
                            setMenuOpen(false);
                            onDocSize(DOC_SIZES[sizeIndex - 1]);
                          }}
                        />
                        <MenuItem
                          icon={<span className="f-menu-glyph">A+</span>}
                          label="Larger text"
                          disabled={sizeIndex === DOC_SIZES.length - 1}
                          onClick={() => {
                            setMenuOpen(false);
                            onDocSize(DOC_SIZES[sizeIndex + 1]);
                          }}
                        />
                      </>
                    ) : null}
                    <div className="f-menu-sep" />
                    <MenuItem
                      icon={<ArchiveIcon size={14} />}
                      label={note.archived ? "Unarchive note" : "Archive note"}
                      onClick={() => {
                        setMenuOpen(false);
                        onToggleArchive();
                      }}
                    />
                    <MenuItem
                      icon={<TrashIcon size={14} />}
                      label="Delete note"
                      danger
                      onClick={() => {
                        setMenuOpen(false);
                        onTrash();
                      }}
                    />
                    <div className="f-menu-sep" />
                    <MenuItem
                      icon={<FocusIcon size={14} />}
                      label="Focus mode"
                      hint="Ctrl+Shift+F"
                      onClick={() => {
                        setMenuOpen(false);
                        onToggleFocus();
                      }}
                    />
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        ) : null}

        <input
          ref={titleRef}
          id="folio-title-input"
          value={note.title}
          onChange={(event) => onPatch({ title: event.target.value })}
          onBlur={commitTitle}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.currentTarget.blur();
          }}
          spellCheck={false}
          aria-label="Note title"
          placeholder="Untitled"
          maxLength={120}
          className="f-title"
        />

        {!focus ? (
          <>
            <div className="f-editor-meta">
              <div className="f-meta">
                <span>{formatDate(note.updated)}</span>
                <span className="f-meta-dot">·</span>
                {isNote ? (
                  <span>{wordCount(note.content)} words</span>
                ) : (
                  <span>
                    {done} of {total} done
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3">
                {attaching ? <span className="f-save">Attaching…</span> : null}
                <SaveIndicator state={saveState} onRetry={onRetrySave} />
              </div>
            </div>

            <div className="f-tags">
              {note.tags.map((tag) => (
                <span key={tag} className="f-tag">
                  <button
                    type="button"
                    onClick={() => onFilterTag(tag)}
                    title={`Filter files by #${tag}`}
                    className="f-tag-link"
                  >
                    #{tag}
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove tag ${tag}`}
                    title="Remove tag"
                    onClick={() => removeTag(tag)}
                    className="f-tag-remove"
                  >
                    <CloseIcon size={10} />
                  </button>
                </span>
              ))}
              {tagOpen ? (
                <input
                  autoFocus
                  value={tagDraft}
                  onChange={(event) => setTagDraft(event.target.value)}
                  onBlur={() => {
                    if (tagDraft.trim()) addTag();
                    setTagOpen(false);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === ",") {
                      event.preventDefault();
                      addTag();
                    } else if (event.key === "Escape") {
                      setTagDraft("");
                      setTagOpen(false);
                    }
                  }}
                  placeholder="Add tag…"
                  aria-label="Add tag"
                  maxLength={24}
                  spellCheck={false}
                  className="f-tag-input"
                />
              ) : (
                <button type="button" onClick={() => setTagOpen(true)} className="f-tag-add-btn">
                  + Tag
                </button>
              )}
            </div>
          </>
        ) : null}

        {!isNote ? (
          <div className="mt-8">
            <div className="f-progress-row">
              <div className="f-progress">
                <div className="f-progress-fill" style={{ width: `${percent}%` }} />
              </div>
              <span className="f-progress-count">{percent}%</span>
            </div>
            <TaskList tasks={note.tasks} onChange={(tasks) => onPatch({ tasks })} />
          </div>
        ) : null}

        {isNote ? (
          <div key={mode} className="f-editor-doc f-view-soft">
            {mode === "editing" ? (
              <textarea
                ref={textareaRef}
                value={note.content}
                onChange={(event) => onPatch({ content: event.target.value })}
                onSelect={typewriter ? centerCaret : undefined}
                onKeyUp={typewriter ? centerCaret : undefined}
                onClick={typewriter ? centerCaret : undefined}
                spellCheck={false}
                aria-label="Note body"
                placeholder="Start writing. Type [[Page Title]] to link another note."
                style={{ fontSize: `${Math.max(13, docSize - 0.5)}px`, lineHeight: 1.68 }}
                className="f-writing"
              />
            ) : note.content.trim() ? (
              <div
                style={{ fontSize: `${docSize}px`, lineHeight: 1.7 }}
                className="f-reading"
              >
                <Markdown
                  content={note.content}
                  notes={notes}
                  attachments={note.attachments}
                  onOpenTitle={onOpenTitle}
                  onRemoveAttachment={removeAttachment}
                  onToggleLine={(line, checked) =>
                    onPatch({ content: toggleCheckboxLine(note.content, line, checked) })
                  }
                />
              </div>
            ) : (
              <div className="f-empty">
                <p className="f-empty-title">This note is empty.</p>
                <p className="f-empty-copy">
                  Write a sentence, or link another note with [[double brackets]].
                </p>
                {!focus ? (
                  <button
                    type="button"
                    onClick={() => onMode("editing")}
                    className="f-btn f-btn-sm mt-5"
                  >
                    Start writing
                  </button>
                ) : null}
              </div>
            )}
          </div>
        ) : null}

        {isNote && !focus ? (
          <section className="f-doc-section">
            <div className="mb-2 flex items-baseline justify-between">
              <h2 className="f-eyebrow">Tasks</h2>
              <span className="f-progress-count">
                {done} / {total}
              </span>
            </div>
            <TaskList tasks={note.tasks} onChange={(tasks) => onPatch({ tasks })} />
          </section>
        ) : null}

        {backlinks.length > 0 && !focus ? (
          <section className="f-doc-section">
            <h2 className="f-eyebrow mb-2">Backlinks</h2>
            <ul className="flex flex-col">
              {backlinks.map((link) => (
                <li key={link.id}>
                  <button type="button" onClick={() => onOpenNote(link.id)} className="f-backlink">
                    <LinkIcon size={14} className="shrink-0 opacity-70" />
                    <span className="truncate">{link.title}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <div
          className={
            typewriter && mode === "editing" && isNote ? "h-[45vh]" : "h-24"
          }
        />
      </div>
    </div>
  );
}
