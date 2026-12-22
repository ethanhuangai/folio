/**
 * Minimal due dates for tasks.
 *
 * A due date is a plain marker at the end of the task text: " @YYYY-MM-DD".
 * Example: "Send the draft @2026-12-23". No other date system exists.
 */

const DUE_RE = /\s+@(\d{4}-\d{2}-\d{2})\s*$/;

export function splitDue(text: string): { text: string; due: string | null } {
  const match = DUE_RE.exec(text);
  if (!match) return { text, due: null };
  return { text: text.slice(0, match.index).trimEnd(), due: match[1] };
}

/** Local calendar date as YYYY-MM-DD. */
export function localDateString(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** Tomorrow, in the local calendar, as YYYY-MM-DD. */
export function tomorrowDateString(now = new Date()): string {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return localDateString(next);
}

/** Set or replace the trailing due marker, keeping the task text within 500 chars. */
export function setDue(text: string, due: string): string {
  const base = splitDue(text).text.trimEnd();
  const suffix = ` @${due}`;
  return `${base.slice(0, Math.max(0, 500 - suffix.length)).trimEnd()}${suffix}`;
}
