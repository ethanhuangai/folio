"use client";

import { useState } from "react";
import { splitDue } from "@/lib/due";
import type { Task } from "@/lib/types";
import { CheckIcon, CloseIcon, PlusIcon } from "./icons";

type Props = {
  tasks: Task[];
  onChange: (tasks: Task[]) => void;
};

export default function TaskList({ tasks, onChange }: Props) {
  const [draft, setDraft] = useState("");

  const toggle = (id: string) => {
    onChange(tasks.map((task) => (task.id === id ? { ...task, done: !task.done } : task)));
  };

  const remove = (id: string) => {
    onChange(tasks.filter((task) => task.id !== id));
  };

  const add = () => {
    const text = draft.trim().slice(0, 500);
    if (!text) return;
    onChange([
      ...tasks,
      { id: `t-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`, text, done: false },
    ]);
    setDraft("");
  };

  return (
    <div className="f-task-list">
      <ul className="flex flex-col">
        {tasks.map((task) => {
          const parts = splitDue(task.text);
          return (
          <li key={task.id} className={`f-task-row${task.done ? " is-done" : ""}`}>
            <button
              type="button"
              role="checkbox"
              aria-checked={task.done}
              aria-label={task.text}
              onClick={() => toggle(task.id)}
              className="f-check"
            >
              <CheckIcon size={11} />
            </button>
            <button type="button" onClick={() => toggle(task.id)} className="f-task-text">
              {parts.text}
              {parts.due ? <span className="f-task-due">@{parts.due}</span> : null}
            </button>
            <button
              type="button"
              aria-label={`Delete ${task.text}`}
              title="Delete task"
              onClick={() => remove(task.id)}
              className="f-task-del"
            >
              <CloseIcon size={12} />
            </button>
          </li>
          );
        })}
      </ul>

      <div className="f-task-add">
        <span aria-hidden="true">
          <PlusIcon size={14} />
        </span>
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              add();
            }
            if (event.key === "Escape") setDraft("");
          }}
          maxLength={500}
          placeholder="Add a task, press Enter"
          aria-label="Add a task"
        />
      </div>
    </div>
  );
}
