"use client";

import { useState } from "react";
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
    <div>
      <ul className="flex flex-col">
        {tasks.map((task) => (
          <li key={task.id} className="folio-task-row group flex items-start gap-2.5 rounded-[3px] py-[5px]">
            <button
              type="button"
              role="checkbox"
              aria-checked={task.done}
              aria-label={task.text}
              onClick={() => toggle(task.id)}
              className={`folio-press mt-[1px] grid h-[15px] w-[15px] shrink-0 place-items-center rounded-[3px] border transition-colors ${
                task.done
                  ? "border-accent bg-accent text-white"
                  : "border-ink-600 text-transparent hover:border-ink-500 hover:bg-folio-hover2"
              }`}
            >
              <CheckIcon size={11} />
            </button>
            <button
              type="button"
              onClick={() => toggle(task.id)}
              className={`flex-1 text-left text-[13.5px] leading-[1.5] transition-colors ${
                task.done
                  ? "text-ink-600 line-through decoration-ink-600"
                  : "text-ink-300"
              }`}
            >
              {task.text}
            </button>
            <button
              type="button"
              aria-label={`Delete ${task.text}`}
              title="Delete task"
              onClick={() => remove(task.id)}
              className="folio-press mt-[2px] grid h-[15px] w-[15px] shrink-0 place-items-center rounded-[3px] text-ink-600 opacity-0 transition-[opacity,background-color,color,transform] duration-150 ease-folio hover:bg-folio-hover2 hover:text-ink-300 focus-visible:opacity-100 group-hover:opacity-100 group-focus-within:opacity-100"
            >
              <CloseIcon size={11} />
            </button>
          </li>
        ))}
      </ul>

      <div className="mt-1 flex items-center gap-2.5 rounded-[3px] py-[3px]">
        <span className="grid h-[15px] w-[15px] shrink-0 place-items-center text-ink-600">
          <PlusIcon size={13} />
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
          className="w-full bg-transparent text-[13.5px] text-ink-200 outline-none"
        />
      </div>
    </div>
  );
}
