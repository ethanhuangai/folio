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
      <div className="f-pane-head-row">
        <p className="f-pane-desc mt-0">
          Saved on this computer in <span className="text-[var(--text-2)]">data/backups</span>. A
          daily backup runs on first open. The last 10 are kept, and a safety backup is saved
          before each restore.
        </p>
        <button
          type="button"
          disabled={busy !== null}
          onClick={() => void backUpNow()}
          className="f-btn f-btn-sm shrink-0"
        >
          {busy === "backup" ? "Backing up…" : "Back up now"}
        </button>
      </div>

      {error ? (
        <p role="alert" className="f-lock-error mt-4">
          {error}
        </p>
      ) : null}

      {backups === null ? (
        <p className="f-count-note">Reading backups…</p>
      ) : backups.length === 0 ? (
        <p className="f-count-note">
          No backups yet. One is made the next time you open Folio, or use Back up now.
        </p>
      ) : (
        <ul className="f-rows">
          {backups.map((backup) => {
            const confirming = confirmId === backup.id;
            return (
              <li key={backup.id} data-open={confirming}>
                <div className="f-list-row">
                  <span className="f-list-main">
                    <span className="f-list-title">
                      {formatWhen(backup.createdAt)}
                      <span className="f-badge">{KIND_LABEL[backup.kind]}</span>
                    </span>
                    <span className="f-list-sub">
                      {formatBytes(backup.size)}
                      {" · "}
                      {backup.counts.notes} {backup.counts.notes === 1 ? "note" : "notes"}
                      {backup.counts.attachments > 0
                        ? ` · ${backup.counts.attachments} ${backup.counts.attachments === 1 ? "file" : "files"}`
                        : ""}
                      {backup.note ? ` · ${backup.note}` : ""}
                    </span>
                  </span>
                  <span className="f-row-actions">
                    <button
                      type="button"
                      disabled={busy !== null}
                      onClick={() => {
                        setError(null);
                        setConfirmId(confirming ? null : backup.id);
                      }}
                      className="f-link-btn"
                    >
                      <RestoreIcon size={13} />
                      Restore
                    </button>
                  </span>
                </div>

                {confirming ? (
                  <div className="f-confirm">
                    <p>
                      Restore this backup? It replaces your notes, tasks, templates and
                      attachments. The current data is saved as a safety backup first.
                    </p>
                    <div className="f-confirm-actions">
                      <button
                        type="button"
                        disabled={busy !== null}
                        onClick={() => setConfirmId(null)}
                        className="f-btn f-btn-sm f-btn-quiet"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={busy !== null}
                        onClick={() => void restore(backup.id)}
                        className="f-btn f-btn-sm f-btn-primary"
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
