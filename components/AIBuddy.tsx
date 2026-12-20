"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { AiMessage, Note } from "@/lib/types";
import { CloseIcon, SendIcon, SparkIcon, TrashIcon, BookIcon, ChecklistIcon } from "./icons";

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
      <ul className="space-y-[7px]">
        {lines.map((line, index) => {
          const isBullet = /^[-*•]\s+/.test(line);
          return (
            <li key={index} className={isBullet ? "flex gap-2" : "pl-[11px]"}>
              {isBullet ? (
                <span className="mt-[7px] h-[3px] w-[3px] shrink-0 rounded-full bg-ink-600" />
              ) : null}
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
    <aside
      aria-label="AI Buddy"
      className="folio-ai folio-glass flex h-full w-[300px] shrink-0 flex-col bg-ink-900"
    >
      <header className="flex h-9 shrink-0 items-center justify-between border-b border-folio-line px-2.5">
        <div className="flex items-center gap-1.5 text-[12px] text-ink-300">
          <SparkIcon size={13} className="text-accent-soft" />
          AI Buddy
        </div>
        <div className="flex items-center gap-[2px]">
          <button
            type="button"
            aria-label="Clear AI messages"
            title="Clear messages"
            onClick={clear}
            disabled={messages.length === 0 && !busy}
            className="folio-icon-btn folio-press grid h-6 w-6 place-items-center rounded-[3px] text-ink-600 transition-colors hover:bg-ink-800 hover:text-ink-300 disabled:opacity-30 disabled:hover:bg-transparent"
          >
            <TrashIcon size={13} />
          </button>
          <button
            type="button"
            aria-label="Close AI Buddy"
            title="Close"
            onClick={onClose}
            className="folio-icon-btn folio-press grid h-6 w-6 place-items-center rounded-[3px] text-ink-600 transition-colors hover:bg-ink-800 hover:text-ink-300"
          >
            <CloseIcon size={13} />
          </button>
        </div>
      </header>

      <div className="folio-ai-actions flex shrink-0 flex-col gap-[3px] border-b border-folio-line p-1.5">
        <button
          type="button"
          onClick={() => ask("summarize")}
          aria-disabled={busy || !activeNote || activeLocked}
          disabled={busy || !activeNote || activeLocked}
          title={activeLocked ? "Unlock the note first" : undefined}
          className="folio-pill-action folio-press flex items-center gap-2 rounded-[3px] px-2 py-[6px] text-left text-[12px] text-ink-400 transition-colors hover:bg-folio-hover3 hover:text-ink-100 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
        >
          <BookIcon size={13} className="shrink-0 text-ink-600" />
          Summarize Current Note
        </button>
        <button
          type="button"
          onClick={() => ask("day")}
          disabled={busy}
          className="folio-pill-action folio-press flex items-center gap-2 rounded-[3px] px-2 py-[6px] text-left text-[12px] text-ink-400 transition-colors hover:bg-folio-hover3 hover:text-ink-100 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
        >
          <ChecklistIcon size={13} className="shrink-0 text-ink-600" />
          View My Day
        </button>
      </div>

      <div
        ref={scrollRef}
        role="log"
        aria-live="polite"
        aria-label="AI Buddy conversation"
        className="flex-1 overflow-y-auto px-3 py-3"
      >
        {messages.length === 0 ? (
          <div className="mt-6 px-1">
            <SparkIcon size={20} className="text-ink-700" />
            <p className="mt-3 text-[12.5px] leading-relaxed text-ink-500">
              I can read every note and task in this vault.
            </p>
            <p className="mt-1.5 text-[11.5px] leading-relaxed text-ink-600">
              Summarize the note you are reading, or ask for a calm view of your
              day.
            </p>
          </div>
        ) : null}

        <div className="flex flex-col gap-4">
          {messages.map((message) => (
            <div key={message.id} className="folio-enter">
              <div className="mb-[5px] text-[9.5px] font-medium uppercase tracking-[0.14em] text-ink-600">
                {message.role === "user"
                  ? "You"
                  : message.role === "error"
                    ? "Error"
                    : "AI Buddy"}
              </div>
              {message.role === "error" ? (
                <p className="folio-error-text text-[12px] leading-relaxed text-[#e08b8b]">{message.text}</p>
              ) : message.role === "user" ? (
                <div className="folio-ai-bubble rounded-[4px] bg-folio-raise px-2.5 py-2 text-[12.5px] leading-relaxed text-ink-300">
                  {message.text}
                </div>
              ) : (
                <div className="text-[12.5px] leading-[1.65] text-ink-300">
                  <AiText text={message.text} />
                </div>
              )}
            </div>
          ))}

          {busy ? (
            <div>
              <div className="mb-[5px] text-[9.5px] font-medium uppercase tracking-[0.14em] text-ink-600">
                AI Buddy
              </div>
              <div className="flex items-center gap-1 text-[11.5px] text-ink-600">
                <span className="folio-dot h-[4px] w-[4px] rounded-full bg-ink-500" />
                <span
                  className="folio-dot h-[4px] w-[4px] rounded-full bg-ink-500"
                  style={{ animationDelay: "160ms" }}
                />
                <span
                  className="folio-dot h-[4px] w-[4px] rounded-full bg-ink-500"
                  style={{ animationDelay: "320ms" }}
                />
                <span className="ml-1">Reading your notes…</span>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      <div className="shrink-0 border-t border-folio-line p-2">
        <div className="folio-ai-input flex items-center gap-1 rounded-[4px] bg-folio-raise pl-2.5 pr-1">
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
            className="h-9 w-full bg-transparent text-[12.5px] text-ink-200 outline-none placeholder:text-ink-600"
          />
          <button
            type="button"
            aria-label="Send"
            disabled={busy || !input.trim()}
            onClick={submitInput}
            className="folio-ai-send folio-press grid h-7 w-7 shrink-0 place-items-center rounded-[3px] text-ink-500 transition-colors hover:bg-folio-strong hover:text-ink-200 disabled:opacity-30 disabled:hover:bg-transparent"
          >
            <SendIcon size={14} />
          </button>
        </div>
      </div>
    </aside>
  );
}
