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
      className="f-overlay"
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
        className="f-dialog f-capture outline-none"
      >
        <div className="f-capture-head">
          <PencilIcon size={15} />
          <span className="f-capture-title">Quick capture</span>
          <span className="f-capture-dest">{showTemplates ? "New from template" : "To Inbox"}</span>
        </div>

        {showTemplates ? (
          <div className="f-capture-list">
            {templates.length === 0 ? (
              <p className="f-palette-empty">No templates yet. Add one in Settings.</p>
            ) : (
              templates.map((template) => (
                <button
                  key={template.id}
                  type="button"
                  onClick={() => {
                    onUseTemplate?.(template);
                    onClose();
                  }}
                  className="f-capture-row"
                >
                  {template.type === "todo" ? (
                    <ChecklistIcon size={15} />
                  ) : (
                    <NoteIcon size={15} />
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
            rows={4}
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
            className="f-capture-input"
          />
        )}

        {error ? (
          <p role="alert" className="f-capture-error">
            {error}
          </p>
        ) : null}

        {showTemplates ? (
          <div className="f-capture-foot">
            <span className="f-capture-hint">Pick a template to start a note.</span>
            <button type="button" onClick={() => setShowTemplates(false)} className="f-btn f-btn-sm f-btn-quiet">
              Back
            </button>
          </div>
        ) : (
          <div className="f-capture-foot">
            <button
              type="button"
              disabled={busy || templates.length === 0}
              onClick={() => setShowTemplates(true)}
              title="Start a new note from a template"
              className="f-link-btn"
            >
              Start from a template
            </button>
            <button
              type="button"
              onClick={() => void submit()}
              disabled={busy || !text.trim()}
              className="f-btn f-btn-sm f-btn-primary"
            >
              {busy ? "Saving…" : "Capture"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
