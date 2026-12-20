"use client";

import { useCallback, useEffect, useState } from "react";
import { formatBytes } from "@/lib/attachments";
import type { BackupInfo } from "@/lib/backup";
import { RestoreIcon } from "./icons";

type Props = {
  /** Saved browser settings to keep inside the backup. */
  snapshot: Record<string, string>;
  onNotice: (message: string) => void;
  onRestored: (settings: Record<string, string> | null) => void;
};

const KIND_LABEL: Record<BackupInfo["kind"], string> = {
  auto: "Daily",
  manual: "Manual",
  safety: "Safety",
};

function formatWhen(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function BackupsPanel({ snapshot, onNotice, onRestored }: Props) {
  const [backups, setBackups] = useState<BackupInfo[] | null>(null);
  const [busy, setBusy] = useState<"backup" | "restore" | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/backups", { cache: "no-store" });
      const data = (await response.json()) as { backups?: BackupInfo[]; error?: string };
      if (!response.ok) throw new Error(data.error || "Backups could not be read.");
      setBackups(Array.isArray(data.backups) ? data.backups : []);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Backups could not be read.");
      setBackups([]);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const backUpNow = async () => {
    if (busy) return;
    setBusy("backup");
    setError(null);
    try {
      const response = await fetch("/api/backups", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ kind: "manual", note: "Manual backup", settings: snapshot }),
      });
      const data = (await response.json()) as {
        backups?: BackupInfo[];
        error?: string;
      };
      if (!response.ok) throw new Error(data.error || "The backup could not be saved.");
      if (Array.isArray(data.backups)) setBackups(data.backups);
      onNotice("Backup saved.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The backup could not be saved.");
    } finally {
      setBusy(null);
    }
  };

  const restore = async (id: string) => {
    if (busy) return;
    setBusy("restore");
    setError(null);
    try {
      const response = await fetch("/api/backups/restore", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const data = (await response.json()) as {
        settings?: Record<string, string> | null;
        backups?: BackupInfo[];
        error?: string;
      };
      if (!response.ok) throw new Error(data.error || "The backup could not be restored.");
      if (Array.isArray(data.backups)) setBackups(data.backups);
      setConfirmId(null);
      onRestored(data.settings ?? null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The backup could not be restored.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-2">
        <h3 className="text-[10.5px] font-medium uppercase tracking-[0.12em] text-ink-500">
          Backups
        </h3>
        <button
          type="button"
          disabled={busy !== null}
          onClick={() => void backUpNow()}
          className="folio-press rounded-[3px] px-1.5 py-[2px] text-[10.5px] text-ink-400 transition-colors hover:bg-folio-hover hover:text-ink-100 disabled:opacity-40"
        >
          {busy === "backup" ? "Backing up…" : "Back up now"}
        </button>
      </div>
      <p className="mb-2.5 text-[11.5px] leading-relaxed text-ink-500">
        Saved on this computer in <span className="text-ink-400">data/backups</span>. A daily
        backup runs on first open. The last 10 are kept, and a safety backup is saved before
        each restore.
      </p>

      {error ? (
        <p role="alert" className="folio-error-text mb-2 text-[11.5px] leading-relaxed text-[#e08b8b]">
          {error}
        </p>
      ) : null}

      {backups === null ? (
        <p className="px-1.5 py-1 text-[11.5px] text-ink-600">Reading backups…</p>
      ) : backups.length === 0 ? (
        <p className="px-1.5 py-1 text-[11.5px] text-ink-600">
          No backups yet. One is made the next time you open Folio, or use Back up now.
        </p>
      ) : (
        <ul className="flex flex-col gap-[1px]">
          {backups.map((backup) => {
            const confirming = confirmId === backup.id;
            return (
              <li
                key={backup.id}
                className="rounded-[3px] px-1.5 py-[6px] transition-colors hover:bg-folio-hover"
              >
                <div className="flex items-center gap-2">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12px] text-ink-300">
                      {formatWhen(backup.createdAt)}
                      <span className="ml-2 rounded-[3px] border border-ink-800 px-1 py-[1px] text-[9.5px] uppercase tracking-[0.08em] text-ink-600">
                        {KIND_LABEL[backup.kind]}
                      </span>
                    </span>
                    <span className="block truncate text-[10.5px] text-ink-600">
                      {formatBytes(backup.size)}
                      {" · "}
                      {backup.counts.notes} {backup.counts.notes === 1 ? "note" : "notes"}
                      {backup.counts.attachments > 0
                        ? ` · ${backup.counts.attachments} ${backup.counts.attachments === 1 ? "file" : "files"}`
                        : ""}
                      {backup.note ? ` · ${backup.note}` : ""}
                    </span>
                  </span>
                  <button
                    type="button"
                    disabled={busy !== null}
                    onClick={() => {
                      setError(null);
                      setConfirmId(confirming ? null : backup.id);
                    }}
                    className="folio-press inline-flex shrink-0 items-center gap-1 rounded-[3px] px-1.5 py-[3px] text-[11px] text-ink-400 transition-colors hover:bg-folio-hover2 hover:text-ink-100 disabled:opacity-40"
                  >
                    <RestoreIcon size={11} />
                    Restore
                  </button>
                </div>

                {confirming ? (
                  <div className="mt-2 rounded-[4px] border border-ink-800 bg-folio-sunken px-2.5 py-2">
                    <p className="text-[11.5px] leading-relaxed text-ink-400">
                      Restore this backup? It replaces your notes, tasks, templates and
                      attachments. The current data is saved as a safety backup first.
                    </p>
                    <div className="mt-2 flex items-center justify-end gap-2">
                      <button
                        type="button"
                        disabled={busy !== null}
                        onClick={() => setConfirmId(null)}
                        className="folio-press rounded-[3px] px-2 py-[3px] text-[11px] text-ink-500 transition-colors hover:bg-folio-hover hover:text-ink-200"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={busy !== null}
                        onClick={() => void restore(backup.id)}
                        className="folio-primary-pill folio-press rounded-[3px] bg-folio-raise px-2.5 py-[4px] text-[11px] text-ink-200 hover:bg-ink-800 disabled:opacity-40"
                      >
                        {busy === "restore" ? "Restoring…" : "Restore backup"}
                      </button>
                    </div>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
