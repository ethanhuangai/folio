import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import type { Note, Task } from "@/lib/types";

export const revalidate = 0;

const PRIMARY_MODEL = "gemini-3.5-flash-lite";
const FALLBACK_MODEL = "gemini-flash-lite-latest";
const MAX_NOTES = 150;
const MAX_CONTEXT = 60000;

type Mode = "summarize" | "day" | "chat";

function todayLabel(): string {
  return new Date().toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

/** The browser sends the workspace, so read only the fields the prompt needs. */
function safeNotes(raw: unknown): Note[] {
  if (!Array.isArray(raw)) return [];
  const notes: Note[] = [];

  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const value = item as Record<string, unknown>;
    if (typeof value.title !== "string" || !value.title.trim()) continue;

    // A locked note never sends its body. Strip it again here as a safeguard.
    const locked = value.locked === true;
    const tasks: Task[] = [];
    if (!locked && Array.isArray(value.tasks)) {
      for (const entry of value.tasks.slice(0, 200)) {
        if (!entry || typeof entry !== "object") continue;
        const task = entry as Record<string, unknown>;
        if (typeof task.text !== "string") continue;
        tasks.push({
          id: typeof task.id === "string" ? task.id : `t-${tasks.length}`,
          text: task.text.slice(0, 500),
          done: Boolean(task.done),
        });
      }
    }

    notes.push({
      id: typeof value.id === "string" ? value.id : `note-${notes.length}`,
      title: value.title.slice(0, 120),
      type: value.type === "todo" ? "todo" : "note",
      content: !locked && typeof value.content === "string" ? value.content.slice(0, 12000) : "",
      tasks,
      tags: !locked && Array.isArray(value.tags)
        ? value.tags
            .filter((tag): tag is string => typeof tag === "string")
            .slice(0, 12)
            .map((tag) => `#${tag.slice(0, 24)}`)
        : [],
      pinned: value.pinned === true,
      attachments: [],
      archived: false,
      trashedAt: null,
      created: "",
      updated: typeof value.updated === "string" ? value.updated : "",
    });

    if (notes.length >= MAX_NOTES) break;
  }

  return notes;
}

function brief(note: Note): string {
  const open = note.tasks.filter((task) => !task.done).map((task) => `[ ] ${task.text}`);
  const done = note.tasks.filter((task) => task.done).map((task) => `[x] ${task.text}`);
  const checklist = [...open, ...done];
  return [
    `## ${note.title} (${note.type === "todo" ? "todo list" : "note"})`,
    note.tags.length > 0 ? `Tags: ${note.tags.join(" ")}` : "",
    note.content.trim() || "(empty)",
    checklist.length ? `Tasks:\n${checklist.join("\n")}` : "Tasks: none",
  ]
    .filter(Boolean)
    .join("\n");
}

function workspaceContext(notes: Note[]): string {
  if (notes.length === 0) return "The workspace is empty.";
  return notes.map(brief).join("\n\n").slice(0, MAX_CONTEXT);
}

function systemPrompt(): string {
  return [
    "You are the AI Buddy inside Folio, a quiet local-first desktop writing app.",
    `Today is ${todayLabel()}.`,
    "Write plain text only. No headings, no bold markers, no tables, no code blocks.",
    "Every list item must start with '- ' on its own line. No blank lines between items.",
    "Be calm, concrete and brief. Use at most 120 words unless the user asks for more.",
    "Use only the workspace content given to you. Never invent notes or tasks.",
    "If the information is not there, say so in one short sentence.",
  ].join("\n");
}

function userPrompt(mode: Mode, notes: Note[], noteId?: string, question?: string): string {
  const context = workspaceContext(notes);

  if (mode === "summarize") {
    const note = notes.find((candidate) => candidate.id === noteId);
    return [
      "Summarize the active note into 3 or 4 crisp bullet points.",
      "Each bullet must be one short sentence about what the note says.",
      "Reply with the bullets only, every line starting with '- '.",
      "",
      note ? brief(note) : "No note is open right now.",
    ].join("\n");
  }

  if (mode === "day") {
    const open = notes.flatMap((note) =>
      note.tasks.filter((task) => !task.done).map((task) => `${note.title}: ${task.text}`),
    );
    return [
      "Give a calm overview of my day.",
      "Start with one short line that names the day and date.",
      "Then list the unchecked tasks as bullets in the form '- Note name: task', most important first, at most 6 bullets.",
      "Then one short closing line about where to start.",
      "Every bullet line starts with '- '. Do not number the lines.",
      `Unchecked tasks in total: ${open.length}.`,
      "",
      "Workspace:",
      context,
    ].join("\n");
  }

  return [
    "Workspace:",
    context,
    "",
    noteId ? `The note I am reading right now: ${notes.find((n) => n.id === noteId)?.title ?? "none"}.` : "",
    "",
    `My question: ${question?.trim() || "What should I work on next?"}`,
  ].join("\n");
}

function isModelError(message: string): boolean {
  if (
    /model/i.test(message) &&
    /(not found|not supported|invalid|does not exist|unsupported|unknown)/i.test(message)
  ) {
    return true;
  }
  return /(404|not_found)/i.test(message) && /model|gemini/i.test(message);
}

export async function POST(request: Request) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "GEMINI_API_KEY is missing. Add it to .env.local and restart the app." },
      { status: 500 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Expected a JSON body." }, { status: 400 });
  }

  const raw = (body ?? {}) as Record<string, unknown>;
  const mode: Mode =
    raw.mode === "summarize" || raw.mode === "day" || raw.mode === "chat" ? raw.mode : "chat";
  const notes = safeNotes(raw.workspace);
  const noteId = typeof raw.noteId === "string" ? raw.noteId : undefined;
  const question = typeof raw.question === "string" ? raw.question.slice(0, 2000) : undefined;

  if (mode === "chat" && !question?.trim()) {
    return NextResponse.json({ error: "Ask a question first." }, { status: 400 });
  }

  const ai = new GoogleGenAI({ apiKey });
  const prompt = userPrompt(mode, notes, noteId, question);

  const run = async (model: string) => {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        systemInstruction: systemPrompt(),
      },
    });
    return (response.text ?? "").trim();
  };

  try {
    let text = "";
    try {
      text = await run(PRIMARY_MODEL);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (!isModelError(message)) throw error;
      text = await run(FALLBACK_MODEL);
    }

    if (!text) {
      return NextResponse.json(
        { error: "The model returned an empty answer. Try again." },
        { status: 502 },
      );
    }

    return NextResponse.json({ text });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
