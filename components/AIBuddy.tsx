"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { AiMessage, Note } from "@/lib/types";
import { BookIcon, ChecklistIcon, CloseIcon, SendIcon, TrashIcon } from "./icons";

const STORAGE_KEY = "folio.ai.v1";

type Props = {
  notes: Note[];
  activeNote: Note | null;
  lockedIds: Set<string>;
  activeLocked: boolean;
  open: boolean;
  onClose: () => void;
};

function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function parseStoredMessages(raw: string | null): AiMessage[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const messages: AiMessage[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== "object") continue;
      const value = item as Record<string, unknown>;
      if (typeof value.id !== "string" || typeof value.text !== "string") continue;
      if (value.role !== "user" && value.role !== "assistant" && value.role !== "error") {
        continue;
      }
      messages.push({ id: value.id, role: value.role, text: value.text.slice(0, 20000) });
    }
    return messages;
  } catch {
    return [];
  }
}

function stripLine(line: string): string {
  return line
    .replace(/^\s*[-*•]\s+/, "")
    .replace(/\*\*/g, "")
    .replace(/`/g, "");
}

function AiText({ text }: { text: string }) {
  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const bullets = lines.filter((line) => /^[-*•]\s+/.test(line));

  if (bullets.length >= 2) {
    return (
      <ul className="f-ai-bullets">
        {lines.map((line, index) => {
          const isBullet = /^[-*•]\s+/.test(line);
          return (
            <li key={index} className={isBullet ? undefined : "pl-3"}>
              {isBullet ? <span className="f-list-dot" /> : null}
              <span>{stripLine(line)}</span>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <div className="space-y-2">
      {lines.map((line, index) => (
        <p key={index}>{stripLine(line)}</p>
      ))}
    </div>
  );
}

export default function AIBuddy({ notes, activeNote, lockedIds, activeLocked, open, onClose }: Props) {
  const [messages, setMessages] = useState<AiMessage[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const notesRef = useRef(notes);
  notesRef.current = notes;
  const activeRef = useRef(activeNote);
  activeRef.current = activeNote;
  const lockedRef = useRef(lockedIds);
  lockedRef.current = lockedIds;
  const activeLockedRef = useRef(activeLocked);
  activeLockedRef.current = activeLocked;
  const seqRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    setMessages(parseStoredMessages(window.localStorage.getItem(STORAGE_KEY)));
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-80)));
    } catch {
      // Storage can be full. The pane still works for this session.
    }
  }, [messages, loaded]);

  useEffect(() => {
    const element = scrollRef.current;
    if (!element) return;
    element.scrollTop = element.scrollHeight;
  }, [messages, busy]);

  useEffect(
    () => () => {
      seqRef.current += 1;
      abortRef.current?.abort();
    },
    [],
  );

  // Closing the pane cancels an answer that is still loading, as before.
  useEffect(() => {
    if (open) return;
    seqRef.current += 1;
    abortRef.current?.abort();
    abortRef.current = null;
    setBusy(false);
  }, [open]);

  const ask = useCallback(
    async (mode: "summarize" | "day" | "chat", question?: string) => {
      if (busy) return;
      const note = activeRef.current;
      if (mode === "summarize" && (!note || activeLockedRef.current)) return;
      if (mode === "chat" && !question?.trim()) return;

      const seq = seqRef.current + 1;
      seqRef.current = seq;
      const controller = new AbortController();
      abortRef.current = controller;

      const label =
        mode === "summarize"
          ? `Summarize “${note?.title ?? "note"}”`
          : mode === "day"
            ? "View my day"
            : (question ?? "").trim();

      setMessages((current) => [...current, { id: newId(), role: "user", text: label }]);
      setBusy(true);

      // Never send a locked note's body, tasks, tags or attachments. The lock
      // flag is passed as well so the server can drop the body a second time.
      const workspace = notesRef.current.map((item) => {
        const { lock: _lock, ...rest } = item;
        if (!lockedRef.current.has(item.id)) return rest;
        return { ...rest, locked: true, content: "", tasks: [], tags: [], attachments: [] };
      });

      try {
        const response = await fetch("/api/ai", {
          method: "POST",
          headers: { "content-type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            mode,
            noteId: note?.id,
            question,
            workspace,
          }),
        });
        let data: { text?: string; error?: string } = {};
        try {
          data = (await response.json()) as { text?: string; error?: string };
        } catch {
          // The error below covers a non-JSON reply.
        }
        if (!response.ok || !data.text) {
          throw new Error(data.error ?? `The assistant did not answer (status ${response.status}).`);
        }
        if (seqRef.current !== seq) return;
        setMessages((current) => [
          ...current,
          { id: newId(), role: "assistant", text: data.text as string },
        ]);
      } catch (error) {
        if (seqRef.current !== seq) return;
        if (error instanceof DOMException && error.name === "AbortError") return;
        setMessages((current) => [
          ...current,
          {
            id: newId(),
            role: "error",
            text: error instanceof Error ? error.message : "Something went wrong.",
          },
        ]);
      } finally {
        if (seqRef.current === seq) {
          abortRef.current = null;
          setBusy(false);
        }
      }
    },
    [busy],
  );

  const clear = () => {
    seqRef.current += 1;
    abortRef.current?.abort();
    abortRef.current = null;
    setBusy(false);
    setMessages([]);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const submitInput = () => {
    if (busy) return;
    const question = input.trim();
    if (!question) return;
    setInput("");
    void ask("chat", question);
  };

  return (
    <aside aria-label="AI Buddy" className="f-ai f-pane">
      <header className="f-ai-head">
        <div className="f-ai-title">
          <span className="f-ai-glyph" aria-hidden="true">
            AI
          </span>
          <span>AI Buddy</span>
        </div>
        <div className="f-ai-head-actions">
          <button
            type="button"
            aria-label="Clear AI messages"
            title="Clear messages"
            onClick={clear}
            disabled={messages.length === 0 && !busy}
            className="f-icon-btn"
          >
            <TrashIcon size={14} />
          </button>
          <button
            type="button"
            aria-label="Close AI Buddy"
            title="Close"
            onClick={onClose}
            className="f-icon-btn"
          >
            <CloseIcon size={14} />
          </button>
        </div>
      </header>

      <div className="f-ai-actions">
        <button
          type="button"
          onClick={() => ask("summarize")}
          aria-disabled={busy || !activeNote || activeLocked}
          disabled={busy || !activeNote || activeLocked}
          title={activeLocked ? "Unlock the note first" : undefined}
          className="f-ai-action"
        >
          <BookIcon size={14} />
          Summarize current note
        </button>
        <button
          type="button"
          onClick={() => ask("day")}
          disabled={busy}
          className="f-ai-action"
        >
          <ChecklistIcon size={14} />
          View my day
        </button>
      </div>

      <div
        ref={scrollRef}
        role="log"
        aria-live="polite"
        aria-label="AI Buddy conversation"
        className="f-ai-log"
      >
        {messages.length === 0 ? (
          <div className="f-ai-empty">
            <span className="f-ai-glyph is-large" aria-hidden="true">
              AI
            </span>
            <p className="f-ai-empty-title">A calm view of your vault.</p>
            <p className="f-ai-empty-copy">
              Summarize the note you are reading, or ask for a clear view of your day.
            </p>
          </div>
        ) : null}

        <div className="f-ai-thread">
          {messages.map((message) => (
            <div key={message.id} className="f-enter">
              <div className="f-ai-role">
                {message.role === "user" ? "You" : message.role === "error" ? "Error" : "AI Buddy"}
              </div>
              {message.role === "error" ? (
                <p className="f-ai-error">{message.text}</p>
              ) : message.role === "user" ? (
                <div className="f-ai-user">{message.text}</div>
              ) : (
                <div className="f-ai-text">
                  <AiText text={message.text} />
                </div>
              )}
            </div>
          ))}

          {busy ? (
            <div>
              <div className="f-ai-role">AI Buddy</div>
              <div className="f-ai-reading">
                <span className="f-dot h-1 w-1 rounded-full bg-[var(--text-3)]" />
                <span
                  className="f-dot h-1 w-1 rounded-full bg-[var(--text-3)]"
                  style={{ animationDelay: "160ms" }}
                />
                <span
                  className="f-dot h-1 w-1 rounded-full bg-[var(--text-3)]"
                  style={{ animationDelay: "320ms" }}
                />
                <span className="ml-1">Reading your notes…</span>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      <div className="f-ai-composer">
        <div className="f-ai-input">
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                submitInput();
              }
            }}
            placeholder="Ask about your notes…"
            aria-label="Ask AI Buddy"
          />
          <button
            type="button"
            aria-label="Send"
            disabled={busy || !input.trim()}
            onClick={submitInput}
            className="f-ai-send"
          >
            <SendIcon size={14} />
          </button>
        </div>
      </div>
    </aside>
  );
}
