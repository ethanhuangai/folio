"use client";

import { useEffect, useRef, useState } from "react";
import { MAX_PASSCODE, MIN_PASSCODE } from "@/lib/lock";
import { CloseIcon, LockIcon } from "./icons";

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
  const dialogRef = useRef<HTMLDivElement>(null);

  // Exaggeration: a wrong passcode shakes the whole lock, a little more than
  // real life would. Reduced motion keeps the message and skips the shake.
  const shakeLock = () => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    dialog.animate(
      [
        { transform: "translateX(0)" },
        { transform: "translateX(-4px)" },
        { transform: "translateX(4px)" },
        { transform: "translateX(-2px)" },
        { transform: "translateX(0)" },
      ],
      { duration: 260, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" },
    );
  };

  const fail = (message: string) => {
    setError(message);
    shakeLock();
  };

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
        fail(`Use at least ${MIN_PASSCODE} characters.`);
        return;
      }
      if (passcode.length > MAX_PASSCODE) {
        fail(`Use at most ${MAX_PASSCODE} characters.`);
        return;
      }
      if (passcode !== confirm) {
        fail("The passcodes do not match.");
        return;
      }
      setBusy(true);
      const failure = await onSet(passcode);
      setBusy(false);
      if (failure) fail(failure);
      else onClose();
      return;
    }
    if (!passcode) {
      fail("Enter the passcode.");
      return;
    }
    setBusy(true);
    const failure = intent === "unlock" ? await onUnlock(passcode) : await onRemove(passcode);
    setBusy(false);
    if (failure) fail(failure);
    else onClose();
  };

  const confirmReset = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    const failure = await onRemove(null);
    setBusy(false);
    if (failure) fail(failure);
    else onClose();
  };

  return (
    <div
      data-state="open"
      className="f-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="folio-lock-title"
        className="f-dialog f-lock"
      >
        <header className="f-dialog-head">
          <h2 id="folio-lock-title" className="f-dialog-title">
            <LockIcon size={16} />
            {TITLES[intent]}
          </h2>
          <button
            type="button"
            aria-label="Close"
            title="Close (Esc)"
            disabled={busy}
            onClick={onClose}
            className="f-icon-btn"
          >
            <CloseIcon size={15} />
          </button>
        </header>

        {resetMode ? (
          <div className="f-lock-body">
            <p className="f-lock-copy">
              Remove the lock from “{noteTitle}” without the passcode?
            </p>
            <p className="f-lock-help">
              The note becomes visible in Folio again. The lock is a privacy lock inside Folio; it
              does not encrypt the note on disk.
            </p>
            {error ? (
              <p role="alert" className="f-lock-error mt-3">
                {error}
              </p>
            ) : null}
            <div className="f-lock-actions mt-5">
              <span />
              <div className="f-lock-buttons">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setResetMode(false);
                    setError(null);
                  }}
                  className="f-btn f-btn-sm f-btn-quiet"
                >
                  Back
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void confirmReset()}
                  className="f-btn f-btn-sm f-btn-danger"
                >
                  {busy ? "Removing…" : "Remove lock"}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <form
            className="f-lock-body"
            onSubmit={(event) => {
              event.preventDefault();
              void submit();
            }}
          >
            <div className="f-lock-form">
              <p className="f-lock-copy !mb-0">
                {intent === "set"
                  ? `Choose a passcode for “${noteTitle}”. The note stays hidden in the explorer, search and AI helper until you unlock it.`
                  : intent === "unlock"
                    ? `Enter the passcode to open “${noteTitle}” for this session.`
                    : `Enter the passcode to remove the lock from “${noteTitle}”.`}
              </p>

              <label className="f-field">
                <span className="f-field-label">Passcode</span>
                <input
                  ref={inputRef}
                  type="password"
                  value={passcode}
                  onChange={(event) => setPasscode(event.target.value)}
                  autoComplete="off"
                  spellCheck={false}
                  maxLength={MAX_PASSCODE}
                  aria-label="Passcode"
                  className="f-input"
                />
              </label>

              {intent === "set" ? (
                <label className="f-field">
                  <span className="f-field-label">Confirm passcode</span>
                  <input
                    type="password"
                    value={confirm}
                    onChange={(event) => setConfirm(event.target.value)}
                    autoComplete="off"
                    spellCheck={false}
                    maxLength={MAX_PASSCODE}
                    aria-label="Confirm passcode"
                    className="f-input"
                  />
                </label>
              ) : null}

              {intent === "set" ? (
                <p className="f-lock-help">
                  Use at least {MIN_PASSCODE} characters. This is a privacy lock inside Folio. Note
                  content stays in your local files and is not encrypted on disk.
                </p>
              ) : null}

              {error ? (
                <p role="alert" className="f-lock-error">
                  {error}
                </p>
              ) : null}

              <div className="f-lock-actions">
                {intent !== "set" ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setResetMode(true);
                      setError(null);
                    }}
                    className="f-link-btn -ml-2"
                  >
                    Forgot passcode?
                  </button>
                ) : (
                  <span />
                )}
                <div className="f-lock-buttons">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={onClose}
                    className="f-btn f-btn-sm f-btn-quiet"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={busy}
                    className="f-btn f-btn-sm f-btn-primary"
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
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
