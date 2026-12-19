"use client";

import { useEffect, useRef, useState } from "react";
import type { NoteTemplate } from "@/lib/templates";
import { ChecklistIcon, NoteIcon, PencilIcon } from "./icons";

type Props = {
  closing?: boolean;
  templates?: NoteTemplate[];
  onClose: () => void;
  onCapture: (text: string) => Promise<string | null>;
  onUseTemplate?: (template: NoteTemplate) => void;
};

export default function QuickCapture({
  closing = false,
  templates = [],
  onClose,
  onCapture,
  onUseTemplate,
}: Props) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showTemplates, setShowTemplates] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    inputRef.current?.focus();
    return () => {
      if (previous && previous.isConnected) previous.focus();
    };
  }, []);

  useEffect(() => {
    if (showTemplates) dialogRef.current?.focus();
  }, [showTemplates]);

  const submit = async () => {
    const clean = text.trim();
    if (!clean || busy) return;
    setBusy(true);
    setError(null);
    const failure = await onCapture(clean);
    setBusy(false);
    if (failure) {
      setError(failure);
      return;
    }
    onClose();
  };

  return (
    <div
      data-state={closing ? "closing" : "open"}
      className="folio-overlay fixed inset-0 z-50 flex items-start justify-center bg-black/45 px-4 pt-[18vh]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Quick capture"
        tabIndex={-1}
        onKeyDown={(event) => {
          if (event.key === "Escape" && !busy) {
            event.preventDefault();
            onClose();
          }
        }}
        className="folio-capture folio-dialog folio-glass w-full max-w-[460px] overflow-hidden rounded-[6px] border border-ink-800 bg-ink-900 shadow-[0_20px_60px_rgba(0,0,0,0.55)] outline-none"
      >
        <div className="flex items-center gap-2 border-b border-ink-800 px-3 py-2">
          <PencilIcon size={13} className="text-ink-600" />
          <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-ink-500">
            Quick capture
          </span>
          <span className="ml-auto text-[10.5px] text-ink-600">
            {showTemplates ? "new note" : "to Inbox"}
          </span>
        </div>

        {showTemplates ? (
          <div className="max-h-[280px] overflow-y-auto py-1.5">
            {templates.length === 0 ? (
              <p className="px-3 py-3 text-[12px] text-ink-600">
                No templates yet. Add one in Settings.
              </p>
            ) : (
              templates.map((template) => (
                <button
                  key={template.id}
                  type="button"
                  onClick={() => {
                    onUseTemplate?.(template);
                    onClose();
                  }}
                  className="flex w-full items-center gap-2.5 px-3 py-[7px] text-left text-[12.5px] text-ink-300 transition-colors duration-fast ease-folio hover:bg-folio-hover hover:text-ink-100"
                >
                  {template.type === "todo" ? (
                    <ChecklistIcon size={14} className="shrink-0 text-ink-600" />
                  ) : (
                    <NoteIcon size={14} className="shrink-0 text-ink-600" />
                  )}
                  <span className="min-w-0 flex-1 truncate">{template.name}</span>
                </button>
              ))
            )}
          </div>
        ) : (
          <textarea
            ref={inputRef}
            value={text}
            rows={3}
            maxLength={500}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                event.preventDefault();
                if (!busy) onClose();
              } else if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                void submit();
              }
            }}
            placeholder="One thought, saved as a task in Inbox…"
            aria-label="Thought to capture"
            className="block w-full resize-none bg-transparent px-3 py-3 text-[13.5px] leading-relaxed text-ink-200 outline-none placeholder:text-ink-600"
          />
        )}

        {error ? (
          <p role="alert" className="folio-error-text px-3 pb-2 text-[11.5px] text-[#e08b8b]">
            {error}
          </p>
        ) : null}

        {showTemplates ? (
          <div className="flex items-center justify-between gap-3 border-t border-folio-line px-3 py-2">
            <span className="text-[10.5px] text-ink-600">Pick a template to start a note</span>
            <button
              type="button"
              onClick={() => setShowTemplates(false)}
              className="folio-press rounded-[3px] px-1.5 py-[3px] text-[11px] text-ink-400 transition-colors hover:bg-folio-hover hover:text-ink-100"
            >
              Back
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-3 border-t border-folio-line px-3 py-2">
            <button
              type="button"
              disabled={busy || templates.length === 0}
              onClick={() => setShowTemplates(true)}
              title="Start a new note from a template"
              className="folio-press rounded-[3px] px-1 py-[3px] text-[10.5px] text-ink-500 transition-colors hover:text-ink-200 disabled:opacity-40"
            >
              Start from a template
            </button>
            <button
              type="button"
              onClick={() => void submit()}
              disabled={busy || !text.trim()}
              className="folio-primary-pill folio-press shrink-0 rounded-[3px] bg-folio-raise px-2.5 py-[4px] text-[11.5px] text-ink-200 hover:bg-ink-800 disabled:opacity-40 disabled:hover:bg-folio-raise"
            >
              {busy ? "Saving…" : "Capture"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
