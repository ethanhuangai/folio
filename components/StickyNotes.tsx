"use client";

import { useEffect, useRef, useState } from "react";
import { emptyStickyTask, STICKY_TEXT_MAX, stickyPreview } from "@/lib/sticky";
import type { StickyNote, Task } from "@/lib/types";
import { CheckIcon, CloseIcon, PlusIcon, StickyIcon, TrashIcon } from "./icons";

type Props = {
  closing?: boolean;
  notes: StickyNote[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onAdd: () => void;
  onDelete: (id: string) => void;
  onChange: (id: string, patch: Partial<StickyNote>) => void;
  onClose: () => void;
};

/** The sticky note stack: one small paper slip at a time, over the app. */
export default function StickyNotes({
  closing = false,
  notes,
  activeId,
  onSelect,
  onAdd,
  onDelete,
  onChange,
  onClose,
}: Props) {
  const textRef = useRef<HTMLTextAreaElement>(null);
  const taskInputs = useRef<Map<string, HTMLInputElement>>(new Map());
  const [pendingFocus, setPendingFocus] = useState<string | null>(null);
  const active = notes.find((note) => note.id === activeId) ?? notes[0] ?? null;

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const activeIdValue = active?.id ?? null;
  const activeMode = active?.mode ?? "text";
  useEffect(() => {
    if (closing || !activeIdValue) return;
    const timer = setTimeout(() => {
      if (activeMode === "text") {
        textRef.current?.focus();
        return;
      }
      const first = taskInputs.current.values().next().value as HTMLInputElement | undefined;
      first?.focus();
    }, 30);
    return () => clearTimeout(timer);
  }, [activeIdValue, activeMode, closing]);

  useEffect(() => {
    if (!pendingFocus) return;
    const input = taskInputs.current.get(pendingFocus);
    if (!input) return;
    input.focus();
    setPendingFocus(null);
  }, [pendingFocus, active?.tasks]);

  if (!active) return null;

  const note = active;

  const setMode = (next: StickyNote["mode"]) => {
    if (next === note.mode) return;
    const patch: Partial<StickyNote> = { mode: next };
    if (next === "tasks" && note.tasks.length === 0) patch.tasks = [emptyStickyTask()];
    onChange(note.id, patch);
  };

  const updateTask = (taskId: string, patch: Partial<Task>) => {
    onChange(note.id, {
      tasks: note.tasks.map((task) => (task.id === taskId ? { ...task, ...patch } : task)),
    });
  };

  const addTaskAfter = (index: number) => {
    const task = emptyStickyTask();
    const next = [...note.tasks];
    next.splice(index + 1, 0, task);
    onChange(note.id, { tasks: next });
    setPendingFocus(task.id);
  };

  const removeTask = (index: number) => {
    if (note.tasks.length <= 1) return;
    const previous = note.tasks[index - 1];
    onChange(note.id, { tasks: note.tasks.filter((_, i) => i !== index) });
    if (previous) setPendingFocus(previous.id);
  };

  return (
    <div
      data-state={closing ? "closing" : "open"}
      className="f-overlay f-sticky-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Sticky notes"
        className="f-dialog f-sticky"
      >
        <header className="f-sticky-head">
          <span className="f-sticky-brand">
            <StickyIcon size={14} />
            Sticky notes
          </span>
          <div className="f-sticky-tools">
            <button
              type="button"
              aria-label="Delete this sticky note"
              title="Delete this sticky note"
              onClick={() => onDelete(note.id)}
              className="f-icon-btn"
            >
              <TrashIcon size={14} />
            </button>
            <button
              type="button"
              aria-label="Close sticky notes"
              title="Close (Esc)"
              onClick={onClose}
              className="f-icon-btn"
            >
              <CloseIcon size={15} />
            </button>
          </div>
        </header>

        <div className="f-sticky-tabs" role="tablist" aria-label="Sticky notes">
          {notes.map((item, index) => {
            const preview = stickyPreview(item);
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={item.id === note.id}
                title={preview || `Sticky note ${index + 1}`}
                onClick={() => onSelect(item.id)}
                className="f-sticky-tab"
              >
                {preview || `Note ${index + 1}`}
              </button>
            );
          })}
          <button
            type="button"
            aria-label="New sticky note"
            title="New sticky note"
            onClick={onAdd}
            className="f-sticky-tab f-sticky-tab-add"
          >
            <PlusIcon size={13} />
          </button>
        </div>

        <div className="f-sticky-switch" role="group" aria-label="Sticky note type">
          <button
            type="button"
            aria-pressed={note.mode === "text"}
            onClick={() => setMode("text")}
          >
            Text
          </button>
          <button
            type="button"
            aria-pressed={note.mode === "tasks"}
            onClick={() => setMode("tasks")}
          >
            Tasks
          </button>
        </div>

        {note.mode === "text" ? (
          <textarea
            ref={textRef}
            value={note.text}
            maxLength={STICKY_TEXT_MAX}
            onChange={(event) => onChange(note.id, { text: event.target.value })}
            placeholder="Write a quick note…"
            aria-label="Sticky note text"
            spellCheck={false}
            className="f-sticky-text"
          />
        ) : (
          <div className="f-sticky-tasks" role="group" aria-label="Sticky note tasks">
            {note.tasks.map((task, index) => (
              <div
                key={task.id}
                className={`f-sticky-task${task.done ? " is-done" : ""}`}
              >
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={task.done}
                  aria-label={task.text.trim() || "Task"}
                  onClick={() => updateTask(task.id, { done: !task.done })}
                  className="f-check"
                >
                  <CheckIcon size={11} />
                </button>
                <input
                  ref={(element) => {
                    if (element) taskInputs.current.set(task.id, element);
                    else taskInputs.current.delete(task.id);
                  }}
                  value={task.text}
                  maxLength={500}
                  placeholder={index === note.tasks.length - 1 ? "Add a task, press Enter" : ""}
                  aria-label={`Sticky task ${index + 1}`}
                  onChange={(event) => updateTask(task.id, { text: event.target.value })}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      addTaskAfter(index);
                    } else if (
                      event.key === "Backspace" &&
                      task.text === "" &&
                      note.tasks.length > 1
                    ) {
                      event.preventDefault();
                      removeTask(index);
                    }
                  }}
                  spellCheck={false}
                  className="f-sticky-task-input"
                />
              </div>
            ))}
          </div>
        )}

        <footer className="f-sticky-foot">
          <span>Saves as you type</span>
          <kbd className="f-kbd">esc</kbd>
        </footer>
      </div>
    </div>
  );
}
