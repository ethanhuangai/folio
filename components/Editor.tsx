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
    <span
      aria-live="polite"
      className="inline-flex items-center gap-1 text-[11px] text-ink-600"
    >
      {state === "saving" ? <span>Saving…</span> : null}
      {state === "saved" ? (
        <>
          <CheckIcon size={11} className="text-ink-500" />
          <span>Saved</span>
        </>
      ) : null}
      {state === "error" ? (
        <>
          <span className="folio-error-text text-[#d9a0a0]">Not saved</span>
          <button
            type="button"
            onClick={onRetry}
            className="text-ink-400 underline decoration-ink-600 underline-offset-2 transition-colors hover:text-ink-200"
          >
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
}: {
  icon: React.ReactNode;
  label: string;
  hint?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className="folio-menu-item flex w-full items-center gap-2 px-2.5 py-[6px] text-left text-[12px] text-ink-300 transition-colors hover:bg-folio-hover2 hover:text-ink-100"
    >
      <span className="grid h-4 w-4 shrink-0 place-items-center text-ink-600">
        {icon}
      </span>
      <span className="flex-1 truncate">{label}</span>
      {hint ? <span className="text-[10px] text-ink-600">{hint}</span> : null}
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
  }, [note.content, mode, note.id, docSize]);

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
      <div className="folio-editor folio-view folio-glass grid h-full place-items-center overflow-y-auto bg-ink-900 px-6">
        <div className="flex max-w-[320px] flex-col items-center text-center">
          <span className="grid h-10 w-10 place-items-center rounded-full border border-ink-800 bg-folio-soft text-ink-500">
            <LockIcon size={18} />
          </span>
          <p className="mt-4 text-[13.5px] font-medium text-ink-200">This note is locked</p>
          <p className="mt-1.5 text-[11.5px] leading-relaxed text-ink-600">
            Enter the passcode to read or edit it. Its content stays hidden in the explorer,
            search and AI Buddy until then.
          </p>
          <div className="mt-4 flex items-center gap-2">
            <button
              type="button"
              onClick={onUnlock}
              className="folio-pill-btn folio-press rounded-[3px] border border-ink-800 px-2.5 py-[5px] text-[11.5px] text-ink-200 transition-colors hover:bg-ink-800"
            >
              Unlock
            </button>
            <button
              type="button"
              onClick={onRemoveLock}
              className="folio-press rounded-[3px] px-2 py-[5px] text-[11px] text-ink-600 transition-colors hover:bg-folio-hover hover:text-ink-300"
            >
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
      className="folio-editor folio-view folio-glass relative h-full overflow-y-auto bg-ink-900"
    >
      {dragActive ? (
        <div className="pointer-events-none absolute inset-3 z-20 grid place-items-center rounded-[6px] border border-dashed border-[#a78bfa] bg-folio-menu">
          <span className="text-[12px] text-ink-300">Drop to attach</span>
        </div>
      ) : null}
      <div
        className={`mx-auto w-full max-w-[720px] px-10 ${focus ? "py-16" : "py-10"}`}
      >
        {!focus ? (
          <div className="folio-editor-bar flex h-6 items-center justify-between">
            <span className="text-[10.5px] font-medium uppercase tracking-[0.12em] text-ink-600">
              {note.type === "todo" ? "Todo list" : "Note"}
              {note.pinned ? " · Pinned" : ""}
            </span>
            <div className="flex items-center gap-1">
              {isNote ? (
                <div
                  role="group"
                  aria-label="Editor mode"
                  className="folio-segmented flex items-center gap-[2px]"
                >
                  <button
                    type="button"
                    aria-pressed={mode === "reading"}
                    onClick={() => onMode("reading")}
                    className={`folio-seg-btn folio-press flex items-center gap-[5px] rounded-[3px] px-1.5 py-[3px] text-[11px] transition-colors ${
                      mode === "reading"
                        ? "bg-ink-800 text-ink-200"
                        : "text-ink-600 hover:bg-folio-hover hover:text-ink-400"
                    }`}
                  >
                    <BookIcon size={12} />
                    Reading
                  </button>
                  <button
                    type="button"
                    aria-pressed={mode === "editing"}
                    onClick={() => onMode("editing")}
                    className={`folio-seg-btn folio-press flex items-center gap-[5px] rounded-[3px] px-1.5 py-[3px] text-[11px] transition-colors ${
                      mode === "editing"
                        ? "bg-ink-800 text-ink-200"
                        : "text-ink-600 hover:bg-folio-hover hover:text-ink-400"
                    }`}
                  >
                    <PencilIcon size={12} />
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
                  className="folio-icon-btn folio-press grid h-6 w-6 place-items-center rounded-[3px] text-ink-600 transition-colors hover:bg-folio-hover hover:text-ink-200"
                >
                  <MoreIcon size={14} />
                </button>
                {menuOpen ? (
                  <div
                    role="menu"
                    aria-label="Note actions"
                    className="folio-menu absolute right-0 top-[28px] z-30 w-[204px] rounded-[4px] border border-ink-800 bg-folio-menu py-1 shadow-[0_12px_32px_rgba(0,0,0,0.45)]"
                  >
                    <MenuItem
                      icon={<PinIcon size={12} />}
                      label={note.pinned ? "Unpin note" : "Pin note"}
                      onClick={() => {
                        setMenuOpen(false);
                        onPatch({ pinned: !note.pinned });
                      }}
                    />
                    <MenuItem
                      icon={<CopyIcon size={12} />}
                      label="Copy as Markdown"
                      onClick={() => {
                        setMenuOpen(false);
                        void copyMarkdown();
                      }}
                    />
                    <MenuItem
                      icon={<DownloadIcon size={12} />}
                      label="Export .md"
                      onClick={() => {
                        setMenuOpen(false);
                        exportMarkdown();
                      }}
                    />
                    <MenuItem
                      icon={<PrinterIcon size={12} />}
                      label="Print or save PDF"
                      onClick={() => {
                        setMenuOpen(false);
                        onPrint();
                      }}
                    />
                    <div className="my-1 border-t border-folio-divide" />
                    <MenuItem
                      icon={<ArchiveIcon size={12} />}
                      label={note.archived ? "Unarchive note" : "Archive note"}
                      onClick={() => {
                        setMenuOpen(false);
                        onToggleArchive();
                      }}
                    />
                    <MenuItem
                      icon={<TrashIcon size={12} />}
                      label="Delete note"
                      onClick={() => {
                        setMenuOpen(false);
                        onTrash();
                      }}
                    />
                    <div className="my-1 border-t border-folio-divide" />
                    <MenuItem
                      icon={<FocusIcon size={12} />}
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
          className={`w-full bg-transparent text-[27px] font-semibold leading-[1.2] tracking-[-0.015em] text-ink-100 outline-none ${
            focus ? "mt-0" : "mt-7"
          }`}
        />

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[11.5px] text-ink-600">
          <div className="flex items-center gap-2">
            <span>{formatDate(note.updated)}</span>
            <span className="text-ink-700">·</span>
            {isNote ? (
              <span>{wordCount(note.content)} words</span>
            ) : (
              <span className="tabular-nums">
                {done} of {total} done
              </span>
            )}
          </div>
          <div className="flex items-center gap-3">
            {attaching ? <span className="text-ink-500">Attaching…</span> : null}
            <SaveIndicator state={saveState} onRetry={onRetrySave} />
            {isNote && !focus ? (
              <div
                role="group"
                aria-label="Text size"
                className="flex items-center gap-[2px]"
              >
                <button
                  type="button"
                  aria-label="Smaller text"
                  title="Smaller text"
                  disabled={sizeIndex === 0}
                  onClick={() => onDocSize(DOC_SIZES[sizeIndex - 1])}
                  className="folio-icon-btn folio-press grid h-5 w-5 place-items-center rounded-[3px] text-[11px] text-ink-600 transition-colors hover:bg-folio-hover hover:text-ink-200 disabled:opacity-30 disabled:hover:bg-transparent"
                >
                  A−
                </button>
                <button
                  type="button"
                  aria-label="Larger text"
                  title="Larger text"
                  disabled={sizeIndex === DOC_SIZES.length - 1}
                  onClick={() => onDocSize(DOC_SIZES[sizeIndex + 1])}
                  className="folio-icon-btn folio-press grid h-5 w-5 place-items-center rounded-[3px] text-[11px] text-ink-600 transition-colors hover:bg-folio-hover hover:text-ink-200 disabled:opacity-30 disabled:hover:bg-transparent"
                >
                  A+
                </button>
              </div>
            ) : null}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-1.5">
          {note.tags.map((tag) => (
            <span
              key={tag}
              className="folio-tag-chip inline-flex h-[22px] items-center gap-1 rounded-[3px] bg-folio-hover pl-1.5 pr-1 text-[11px] text-ink-400"
            >
              <button
                type="button"
                onClick={() => onFilterTag(tag)}
                title={`Filter files by #${tag}`}
                className="transition-colors hover:text-[#a78bfa]"
              >
                #{tag}
              </button>
              <button
                type="button"
                aria-label={`Remove tag ${tag}`}
                title="Remove tag"
                onClick={() => removeTag(tag)}
                className="folio-press grid h-[14px] w-[14px] place-items-center rounded-[2px] text-ink-600 transition-colors hover:bg-folio-stronger hover:text-ink-200"
              >
                <CloseIcon size={9} />
              </button>
            </span>
          ))}
          <input
            value={tagDraft}
            onChange={(event) => setTagDraft(event.target.value)}
            onBlur={() => {
              if (tagDraft.trim()) addTag();
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === ",") {
                event.preventDefault();
                addTag();
              } else if (event.key === "Escape") {
                setTagDraft("");
              }
            }}
            placeholder={note.tags.length > 0 ? "Tag…" : "Add tag…"}
            aria-label="Add tag"
            maxLength={24}
            spellCheck={false}
            className="folio-tag-input folio-width-anim h-[22px] w-[76px] bg-transparent text-[11px] text-ink-300 outline-none transition-[width] duration-150 placeholder:text-ink-600 focus:w-[116px]"
          />
        </div>

        {!isNote ? (
          <div className="mt-8">
            <div className="mb-4 flex items-center gap-3">
              <div className="h-[3px] flex-1 overflow-hidden rounded-full bg-ink-800">
                <div
                  className="folio-width-anim h-full bg-accent-soft transition-[width] duration-200"
                  style={{ width: `${percent}%` }}
                />
              </div>
              <span className="text-[11px] tabular-nums text-ink-600">
                {percent}%
              </span>
            </div>
            <TaskList tasks={note.tasks} onChange={(tasks) => onPatch({ tasks })} />
          </div>
        ) : null}

        {isNote ? (
          <div key={mode} className="folio-view-soft mt-8">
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
                style={{ fontSize: `${docSize}px`, lineHeight: 1.75 }}
                className="block w-full resize-none overflow-hidden bg-transparent text-ink-300 outline-none placeholder:text-ink-600"
              />
            ) : note.content.trim() ? (
              <div
                style={{ fontSize: `${docSize}px`, lineHeight: 1.75 }}
                className="text-ink-300"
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
              <div className="folio-empty-card rounded-[4px] border border-dashed border-ink-800 px-5 py-8 text-center">
                <p className="text-[12.5px] text-ink-400">This note is empty.</p>
                <p className="mx-auto mt-1 max-w-[340px] text-[11.5px] leading-relaxed text-ink-600">
                  Write a sentence, or link another note with [[double brackets]].
                </p>
                <button
                  type="button"
                  onClick={() => onMode("editing")}
                  className="folio-pill-btn folio-press mt-4 rounded-[3px] border border-ink-800 px-2.5 py-[5px] text-[11.5px] text-ink-300 transition-colors hover:bg-ink-800 hover:text-ink-100"
                >
                  Start writing
                </button>
              </div>
            )}
          </div>
        ) : null}

        {isNote && !focus ? (
          <section className="mt-12 border-t border-ink-800 pt-5">
            <div className="mb-2 flex items-baseline justify-between">
              <h2 className="text-[10.5px] font-medium uppercase tracking-[0.12em] text-ink-500">
                Tasks
              </h2>
              <span className="text-[11px] tabular-nums text-ink-600">
                {done} / {total}
              </span>
            </div>
            <TaskList tasks={note.tasks} onChange={(tasks) => onPatch({ tasks })} />
          </section>
        ) : null}

        {backlinks.length > 0 && !focus ? (
          <section className="mt-10 border-t border-ink-800 pt-5">
            <h2 className="mb-1.5 text-[10.5px] font-medium uppercase tracking-[0.12em] text-ink-500">
              Backlinks
            </h2>
            <ul className="flex flex-col gap-[1px]">
              {backlinks.map((link) => (
                <li key={link.id}>
                  <button
                    type="button"
                    onClick={() => onOpenNote(link.id)}
                    className="folio-backlink group flex w-full items-center gap-2 rounded-[3px] px-1 py-[5px] text-left text-[12.5px] text-[#a78bfa] transition-colors hover:bg-folio-hover"
                  >
                    <LinkIcon
                      size={13}
                      className="shrink-0 text-ink-600 group-hover:text-[#a78bfa]"
                    />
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
