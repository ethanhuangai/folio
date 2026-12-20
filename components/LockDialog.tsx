"use client";

import { useEffect, useRef, useState } from "react";
import { MAX_PASSCODE, MIN_PASSCODE } from "@/lib/lock";
import { LockIcon } from "./icons";

export type LockIntent = "set" | "unlock" | "remove";

type Props = {
  intent: LockIntent;
  noteTitle: string;
  onClose: () => void;
  onSet: (passcode: string) => Promise<string | null>;
  onUnlock: (passcode: string) => Promise<string | null>;
  /** null removes the lock as a local reset without a passcode. */
  onRemove: (passcode: string | null) => Promise<string | null>;
};

const TITLES: Record<LockIntent, string> = {
  set: "Lock note",
  unlock: "Unlock note",
  remove: "Remove lock",
};

export default function LockDialog({
  intent,
  noteTitle,
  onClose,
  onSet,
  onUnlock,
  onRemove,
}: Props) {
  const [passcode, setPasscode] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [resetMode, setResetMode] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, [resetMode]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || busy) return;
      event.preventDefault();
      event.stopPropagation();
      onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onClose]);

  const submit = async () => {
    if (busy) return;
    setError(null);
    if (intent === "set") {
      if (passcode.length < MIN_PASSCODE) {
        setError(`Use at least ${MIN_PASSCODE} characters.`);
        return;
      }
      if (passcode.length > MAX_PASSCODE) {
        setError(`Use at most ${MAX_PASSCODE} characters.`);
        return;
      }
      if (passcode !== confirm) {
        setError("The passcodes do not match.");
        return;
      }
      setBusy(true);
      const failure = await onSet(passcode);
      setBusy(false);
      if (failure) setError(failure);
      else onClose();
      return;
    }
    if (!passcode) {
      setError("Enter the passcode.");
      return;
    }
    setBusy(true);
    const failure = intent === "unlock" ? await onUnlock(passcode) : await onRemove(passcode);
    setBusy(false);
    if (failure) setError(failure);
    else onClose();
  };

  const confirmReset = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    const failure = await onRemove(null);
    setBusy(false);
    if (failure) setError(failure);
    else onClose();
  };

  const inputClass =
    "mt-1 block w-full rounded-[3px] border border-ink-800 bg-folio-sunken px-2.5 py-1.5 text-[12.5px] text-ink-200 outline-none placeholder:text-ink-600 focus:border-[#a78bfa]";

  return (
    <div
      data-state="open"
      className="folio-overlay fixed inset-0 z-[70] flex items-start justify-center bg-black/45 px-4 pt-[16vh]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="folio-lock-title"
        className="folio-dialog folio-glass w-full max-w-[400px] overflow-hidden rounded-[6px] border border-ink-800 bg-ink-900 shadow-[0_20px_60px_rgba(0,0,0,0.55)]"
      >
        <header className="flex h-11 items-center gap-2 border-b border-folio-line px-4">
          <LockIcon size={14} className="text-ink-500" />
          <h2 id="folio-lock-title" className="text-[12.5px] font-medium text-ink-100">
            {TITLES[intent]}
          </h2>
        </header>

        {resetMode ? (
          <div className="p-4">
            <p className="text-[12px] leading-relaxed text-ink-300">
              Remove the lock from “{noteTitle}” without the passcode?
            </p>
            <p className="mt-2 text-[11.5px] leading-relaxed text-ink-500">
              The note becomes visible in Folio again. The lock is a privacy lock inside Folio;
              it does not encrypt the note on disk.
            </p>
            {error ? (
              <p role="alert" className="folio-error-text mt-2 text-[11.5px] text-[#e08b8b]">
                {error}
              </p>
            ) : null}
            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setResetMode(false);
                  setError(null);
                }}
                className="folio-press rounded-[3px] px-2 py-[4px] text-[11.5px] text-ink-500 transition-colors hover:bg-folio-hover hover:text-ink-200"
              >
                Back
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void confirmReset()}
                className="folio-press rounded-[3px] border border-[#6b3030] px-2.5 py-[4px] text-[11.5px] text-[#e0a0a0] transition-colors hover:bg-folio-danger disabled:opacity-40"
              >
                {busy ? "Removing…" : "Remove lock"}
              </button>
            </div>
          </div>
        ) : (
          <form
            className="p-4"
            onSubmit={(event) => {
              event.preventDefault();
              void submit();
            }}
          >
            <p className="text-[12px] leading-relaxed text-ink-400">
              {intent === "set"
                ? `Choose a passcode for “${noteTitle}”. The note stays hidden in the explorer, search and AI Buddy until you unlock it.`
                : intent === "unlock"
                  ? `Enter the passcode to open “${noteTitle}” for this session.`
                  : `Enter the passcode to remove the lock from “${noteTitle}”.`}
            </p>

            <label className="mt-3 block text-[10.5px] font-medium uppercase tracking-[0.1em] text-ink-500">
              {intent === "set" ? "Passcode" : "Passcode"}
              <input
                ref={inputRef}
                type="password"
                value={passcode}
                onChange={(event) => setPasscode(event.target.value)}
                autoComplete="off"
                spellCheck={false}
                maxLength={MAX_PASSCODE}
                aria-label="Passcode"
                className={inputClass}
              />
            </label>

            {intent === "set" ? (
              <label className="mt-3 block text-[10.5px] font-medium uppercase tracking-[0.1em] text-ink-500">
                Confirm passcode
                <input
                  type="password"
                  value={confirm}
                  onChange={(event) => setConfirm(event.target.value)}
                  autoComplete="off"
                  spellCheck={false}
                  maxLength={MAX_PASSCODE}
                  aria-label="Confirm passcode"
                  className={inputClass}
                />
              </label>
            ) : null}

            {intent === "set" ? (
              <p className="mt-3 text-[11px] leading-relaxed text-ink-600">
                Use at least {MIN_PASSCODE} characters. This is a privacy lock inside Folio. Note
                content stays in your local files and is not encrypted on disk.
              </p>
            ) : null}

            {error ? (
              <p role="alert" className="folio-error-text mt-2 text-[11.5px] text-[#e08b8b]">
                {error}
              </p>
            ) : null}

            <div className="mt-4 flex items-center justify-between gap-2">
              {intent !== "set" ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setResetMode(true);
                    setError(null);
                  }}
                  className="folio-press rounded-[3px] px-1.5 py-[4px] text-[10.5px] text-ink-600 transition-colors hover:text-ink-300"
                >
                  Forgot passcode?
                </button>
              ) : (
                <span />
              )}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={onClose}
                  className="folio-press rounded-[3px] px-2 py-[4px] text-[11.5px] text-ink-500 transition-colors hover:bg-folio-hover hover:text-ink-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="folio-primary-pill folio-press rounded-[3px] bg-folio-raise px-2.5 py-[4px] text-[11.5px] text-ink-200 hover:bg-ink-800 disabled:opacity-40 disabled:hover:bg-folio-raise"
                >
                  {busy
                    ? "Please wait…"
                    : intent === "set"
                      ? "Lock note"
                      : intent === "unlock"
                        ? "Unlock"
                        : "Remove lock"}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
