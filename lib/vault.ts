import type { Note } from "./types";

export const TRASH_RETENTION_DAYS = 30;
export const TRASH_RETENTION_MS = TRASH_RETENTION_DAYS * 24 * 60 * 60 * 1000;

export function isTrashed(note: Note): boolean {
  return Boolean(note.trashedAt);
}

export function isArchived(note: Note): boolean {
  return !note.trashedAt && note.archived;
}

/** Notes that appear in the explorer, search, graph and AI helper. */
export function isActive(note: Note): boolean {
  return !note.trashedAt && !note.archived;
}

/** Whole days left before a trashed note is removed for good. */
export function trashDaysLeft(trashedAt: string): number {
  const at = Date.parse(trashedAt);
  if (Number.isNaN(at)) return TRASH_RETENTION_DAYS;
  const left = at + TRASH_RETENTION_MS - Date.now();
  return Math.max(0, Math.ceil(left / (24 * 60 * 60 * 1000)));
}
