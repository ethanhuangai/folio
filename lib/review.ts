import { localDateString, splitDue } from "./due";
import type { Task } from "./types";

export type TaskLogAction = "done" | "reopened" | "tomorrow";

export type TaskLogEntry = {
  noteId: string;
  taskId: string;
  /** Task text at the time of the change. */
  text: string;
  action: TaskLogAction;
  /** ISO timestamp. */
  at: string;
};

export type TaskChange = {
  taskId: string;
  text: string;
  action: TaskLogAction;
};

/** Find task actions worth logging between two versions of a note's tasks. */
export function diffTaskChanges(before: Task[], after: Task[]): TaskChange[] {
  const oldById = new Map(before.map((task) => [task.id, task]));
  const changes: TaskChange[] = [];
  for (const task of after) {
    const prev = oldById.get(task.id);
    if (!prev) continue;
    const text = task.text.slice(0, 500);
    if (!prev.done && task.done) {
      changes.push({ taskId: task.id, text, action: "done" });
      continue;
    }
    if (prev.done && !task.done) {
      changes.push({ taskId: task.id, text, action: "reopened" });
      continue;
    }
    const oldDue = splitDue(prev.text).due;
    const newDue = splitDue(task.text).due;
    if (newDue && newDue !== oldDue) {
      changes.push({ taskId: task.id, text, action: "tomorrow" });
    }
  }
  return changes;
}

/** True when an ISO timestamp falls on the same local calendar day as now. */
export function isSameLocalDay(iso: string, now = new Date()): boolean {
  const at = new Date(iso);
  if (Number.isNaN(at.getTime())) return false;
  return localDateString(at) === localDateString(now);
}
