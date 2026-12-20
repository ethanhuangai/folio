"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { copyText, downloadMarkdown, noteToMarkdown } from "@/lib/export";
import { findNoteByTitle } from "@/lib/links";
import { DEFAULT_TEMPLATES, type NoteTemplate } from "@/lib/templates";
import type { FolioMode, FolioStyle, Note, SaveState, Task } from "@/lib/types";
import { isActive, isArchived, isTrashed } from "@/lib/vault";
import AIBuddy from "./AIBuddy";
import Editor, { DOC_SIZES } from "./Editor";
import Explorer from "./Explorer";
import GraphView from "./GraphView";
import LoadingScreen from "./LoadingScreen";
import PrintSheet from "./PrintSheet";
import QuickCapture from "./QuickCapture";
import QuickSearch, { type CommandItem } from "./QuickSearch";
import Ribbon from "./Ribbon";
import Settings from "./Settings";
import TabBar from "./TabBar";
import VaultDialog from "./VaultDialog";

type Tab = {
  key: string;
  kind: "note" | "graph";
  noteId?: string;
};

type SearchMode = "search" | "commands";
type Phase = "loading" | "ready" | "error";

const GRAPH_KEY = "graph";
const TYPE_KEY = "folio.type.v1";
const TYPEWRITER_KEY = "folio.typewriter.v1";
const SAVE_NOTICE = "A change did not save. Check that data/workspace.json is writable.";
const STYLE_KEY = "folio.style.v1";
const MODE_KEY = "folio.mode.v1";
const LEGACY_THEME_KEY = "folio.theme.v1";
const MINIMAL_KEY = "folio.minimal.v1";

function readMinimal(): boolean {
  try {
    return window.localStorage.getItem(MINIMAL_KEY) === "1";
  } catch {
    return false;
  }
}

type Appearance = { style: FolioStyle; mode: FolioMode };

// New keys win. Old single values map: dark -> Default + Dark,
// glass -> Glass + Dark, light -> Default + Light.
function readAppearance(): Appearance {
  try {
    const savedStyle = window.localStorage.getItem(STYLE_KEY);
    const savedMode = window.localStorage.getItem(MODE_KEY);
    const legacy = window.localStorage.getItem(LEGACY_THEME_KEY);
    let style: FolioStyle = "default";
    let mode: FolioMode = "dark";
    if (savedStyle === "glass" || savedStyle === "default") style = savedStyle;
    if (savedMode === "light" || savedMode === "dark") mode = savedMode;
    if (savedStyle === null && savedMode === null) {
      if (legacy === "glass") style = "glass";
      else if (legacy === "light") mode = "light";
    }
    return { style, mode };
  } catch {
    return { style: "default", mode: "dark" };
  }
}
const SPLASH_FADE_MS = 240;
const MODAL_EXIT_MS = 170;
const TOAST_EXIT_MS = 170;

/** Keep a closing overlay mounted long enough to play its fade-out. */
function usePresence(open: boolean, exitMs: number): boolean {
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);
  useEffect(() => {
    if (open) return;
    const timer = setTimeout(() => setMounted(false), exitMs);
    return () => clearTimeout(timer);
  }, [open, exitMs]);
  return mounted || open;
}

function stepDocSize(current: number, direction: 1 | -1): number {
  const found = DOC_SIZES.findIndex((size) => size >= current - 0.01);
  const base = found < 0 ? DOC_SIZES.length - 1 : found;
  const next = Math.min(DOC_SIZES.length - 1, Math.max(0, base + direction));
  return DOC_SIZES[next];
}

export default function AppShell() {
  const [phase, setPhase] = useState<Phase>("loading");
  const [showSplash, setShowSplash] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const [notes, setNotes] = useState<Note[]>([]);
  const [templates, setTemplates] = useState<NoteTemplate[]>(DEFAULT_TEMPLATES);
  const [tabs, setTabs] = useState<Tab[]>([]);
  const [activeKey, setActiveKey] = useState("");
  const [explorerOpen, setExplorerOpen] = useState(true);
  const [aiOpen, setAiOpen] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchMode, setSearchMode] = useState<SearchMode>("search");
  const [captureOpen, setCaptureOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [vaultOpen, setVaultOpen] = useState(false);
  const [vaultKind, setVaultKind] = useState<"archive" | "trash">("archive");
  const searchMounted = usePresence(searchOpen, MODAL_EXIT_MS);
  const captureMounted = usePresence(captureOpen, MODAL_EXIT_MS);
  const settingsMounted = usePresence(settingsOpen, MODAL_EXIT_MS);
  const vaultMounted = usePresence(vaultOpen, MODAL_EXIT_MS);
  const [style, setStyle] = useState<FolioStyle>(() =>
    typeof window === "undefined" ? "default" : readAppearance().style,
  );
  const [themeMode, setThemeMode] = useState<FolioMode>(() =>
    typeof window === "undefined" ? "dark" : readAppearance().mode,
  );
  const [focusMode, setFocusMode] = useState(false);
  const [minimal, setMinimal] = useState<boolean>(() =>
    typeof window === "undefined" ? false : readMinimal(),
  );
  const [mode, setMode] = useState<"reading" | "editing">("reading");
  const [typewriter, setTypewriter] = useState(false);
  const [docSize, setDocSize] = useState<number>(15.5);
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [toastClosing, setToastClosing] = useState(false);
  const [saveStates, setSaveStates] = useState<Record<string, SaveState>>({});

  const notesRef = useRef(notes);
  notesRef.current = notes;
  const tabsRef = useRef(tabs);
  tabsRef.current = tabs;
  const activeKeyRef = useRef(activeKey);
  activeKeyRef.current = activeKey;
  const saveTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const saveSeq = useRef<Record<string, number>>({});
  const dirtyRef = useRef<Set<string>>(new Set());
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastHideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const themeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load the workspace once, with a short minimum so the loading screen can settle.
  useEffect(() => {
    let alive = true;
    let fadeTimer: ReturnType<typeof setTimeout> | null = null;
    const started = Date.now();
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const minimum = reduceMotion ? 420 : 1200;

    const load = async () => {
      try {
        const response = await fetch("/api/workspace", { cache: "no-store" });
        let data: { notes?: Note[]; error?: string } = {};
        try {
          data = (await response.json()) as { notes?: Note[]; error?: string };
        } catch {
          // The status check below reports a non-JSON reply.
        }
        if (!response.ok) {
          throw new Error(data.error || "Could not read data/workspace.json.");
        }

        const loaded = Array.isArray(data.notes) ? data.notes : [];
        const wait = Math.max(0, minimum - (Date.now() - started));
        if (wait > 0) {
          await new Promise<void>((resolve) => setTimeout(resolve, wait));
        }
        if (!alive) return;

        setNotes(loaded);
        const available = loaded.filter(isActive);
        const first =
          available.find((note) => note.id === "daily-plan") ??
          available.find((note) => note.pinned) ??
          available[0];
        if (first) {
          setTabs([{ key: `note:${first.id}`, kind: "note", noteId: first.id }]);
          setActiveKey(`note:${first.id}`);
        } else {
          setTabs([]);
          setActiveKey("");
        }
        setLoadError(null);
        setPhase("ready");
        fadeTimer = setTimeout(() => {
          if (alive) setShowSplash(false);
        }, SPLASH_FADE_MS + 20);
      } catch (error) {
        if (!alive) return;
        const message =
          error instanceof Error && !(error instanceof TypeError)
            ? error.message
            : "Could not reach the local server. Check that the app is running, then try again.";
        setLoadError(message);
        setPhase("error");
      }
    };

    void load();
    return () => {
      alive = false;
      if (fadeTimer) clearTimeout(fadeTimer);
    };
  }, [attempt]);

  // Templates are optional: the defaults in code work if the file cannot be read.
  useEffect(() => {
    let alive = true;
    fetch("/api/templates", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { templates?: NoteTemplate[] } | null) => {
        if (alive && data && Array.isArray(data.templates)) setTemplates(data.templates);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  // Restore quiet reading preferences.
  useEffect(() => {
    try {
      const storedSize = Number(window.localStorage.getItem(TYPE_KEY));
      if (
        Number.isFinite(storedSize) &&
        storedSize >= DOC_SIZES[0] &&
        storedSize <= DOC_SIZES[DOC_SIZES.length - 1]
      ) {
        setDocSize(storedSize);
      }
      if (window.localStorage.getItem(TYPEWRITER_KEY) === "1") setTypewriter(true);
    } catch {
      // Defaults are fine.
    }
  }, []);

  // Keep the chosen style and mode on <html> so every surface follows them.
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.style = style;
    root.dataset.mode = themeMode;
    try {
      window.localStorage.setItem(STYLE_KEY, style);
      window.localStorage.setItem(MODE_KEY, themeMode);
      window.localStorage.removeItem(LEGACY_THEME_KEY);
    } catch {
      // The look still applies for this session.
    }
  }, [style, themeMode]);

  // Keep Minimal mode on <html> and saved with the other appearance choices.
  useEffect(() => {
    document.documentElement.dataset.minimal = minimal ? "true" : "false";
    try {
      window.localStorage.setItem(MINIMAL_KEY, minimal ? "1" : "0");
    } catch {
      // The mode still applies for this session.
    }
  }, [minimal]);

  useEffect(
    () => () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
      if (toastHideTimer.current) clearTimeout(toastHideTimer.current);
      if (themeTimer.current) clearTimeout(themeTimer.current);
    },
    [],
  );

  const showToast = useCallback((message: string) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    if (toastHideTimer.current) clearTimeout(toastHideTimer.current);
    setToast(message);
    setToastClosing(false);
    toastTimer.current = setTimeout(() => {
      setToastClosing(true);
      toastHideTimer.current = setTimeout(() => setToast(null), TOAST_EXIT_MS);
    }, 2300);
  }, []);

  const retryLoad = useCallback(() => {
    setLoadError(null);
    setShowSplash(true);
    setPhase("loading");
    setAttempt((value) => value + 1);
  }, []);

  const sendSave = useCallback(async (id: string, seq: number, keepalive: boolean) => {
    const note = notesRef.current.find((candidate) => candidate.id === id);
    if (!note) return;
    try {
      const response = await fetch("/api/workspace", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          id,
          patch: {
            title: note.title,
            content: note.content,
            tasks: note.tasks,
            tags: note.tags,
            pinned: note.pinned,
            archived: note.archived,
            trashedAt: note.trashedAt,
          },
        }),
        keepalive,
      });
      if (!response.ok) throw new Error("save failed");
      if (saveSeq.current[id] === seq) {
        dirtyRef.current.delete(id);
        setSaveStates((current) => ({ ...current, [id]: "saved" }));
        setNotice((current) => (current === SAVE_NOTICE ? null : current));
      }
    } catch {
      if (saveSeq.current[id] === seq) {
        setSaveStates((current) => ({ ...current, [id]: "error" }));
      }
      setNotice(SAVE_NOTICE);
    }
  }, []);

  const patchNote = useCallback(
    (id: string, patch: Partial<Note>) => {
      const touchesContent = Object.keys(patch).some(
        (key) => key !== "pinned" && key !== "archived" && key !== "trashedAt",
      );
      setNotes((current) =>
        current.map((note) =>
          note.id === id
            ? {
                ...note,
                ...patch,
                updated: touchesContent ? new Date().toISOString() : note.updated,
              }
            : note,
        ),
      );

      dirtyRef.current.add(id);
      const seq = (saveSeq.current[id] ?? 0) + 1;
      saveSeq.current[id] = seq;
      setSaveStates((current) => ({ ...current, [id]: "saving" }));

      const timers = saveTimers.current;
      if (timers[id]) clearTimeout(timers[id]);
      timers[id] = setTimeout(() => {
        delete timers[id];
        void sendSave(id, seq, false);
      }, 350);
    },
    [sendSave],
  );

  const flushNote = useCallback(
    (id: string, keepalive = false) => {
      const timer = saveTimers.current[id];
      if (timer) {
        clearTimeout(timer);
        delete saveTimers.current[id];
      }
      const seq = (saveSeq.current[id] ?? 0) + 1;
      saveSeq.current[id] = seq;
      dirtyRef.current.add(id);
      setSaveStates((current) => ({ ...current, [id]: "saving" }));
      void sendSave(id, seq, keepalive);
    },
    [sendSave],
  );

  const flushDirty = useCallback(
    (keepalive: boolean) => {
      for (const id of Array.from(dirtyRef.current)) {
        const timer = saveTimers.current[id];
        if (timer) {
          clearTimeout(timer);
          delete saveTimers.current[id];
        }
        const seq = (saveSeq.current[id] ?? 0) + 1;
        saveSeq.current[id] = seq;
        void sendSave(id, seq, keepalive);
      }
    },
    [sendSave],
  );

  // Flush pending edits when the window is hidden or closed.
  useEffect(() => {
    const onPageHide = () => flushDirty(true);
    const onVisibility = () => {
      if (document.visibilityState === "hidden") flushDirty(true);
    };
    window.addEventListener("pagehide", onPageHide);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("pagehide", onPageHide);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [flushDirty]);

  const openNote = useCallback((id: string) => {
    const key = `note:${id}`;
    setTabs((current) =>
      current.some((tab) => tab.key === key)
        ? current
        : [...current, { key, kind: "note", noteId: id }],
    );
    setActiveKey(key);
    setSearchOpen(false);
  }, []);

  const openGraph = useCallback(() => {
    setTabs((current) =>
      current.some((tab) => tab.key === GRAPH_KEY)
        ? current
        : [...current, { key: GRAPH_KEY, kind: "graph" }],
    );
    setActiveKey(GRAPH_KEY);
    setFocusMode(false);
  }, []);

  const closeTab = useCallback((key: string) => {
    const current = tabsRef.current;
    const index = current.findIndex((tab) => tab.key === key);
    const next = current.filter((tab) => tab.key !== key);
    setTabs(next);
    if (activeKeyRef.current === key) {
      const neighbour = next[index] ?? next[index - 1] ?? null;
      setActiveKey(neighbour ? neighbour.key : "");
      setFocusMode(false);
    }
  }, []);

  const createNote = useCallback(
    async (type: "note" | "todo", title?: string, content?: string) => {
      const base = title?.trim() || (type === "todo" ? "Untitled Todo" : "Untitled");
      const taken = new Set(notesRef.current.map((note) => note.title.toLowerCase()));
      let candidate = base;
      let suffix = 2;
      while (taken.has(candidate.toLowerCase())) {
        candidate = `${base} ${suffix}`;
        suffix += 1;
      }

      try {
        const response = await fetch("/api/workspace", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ title: candidate, type, content: content ?? "" }),
        });
        if (!response.ok) throw new Error("create failed");
        const created = (await response.json()) as Note;
        if (typeof created?.id !== "string") throw new Error("bad note payload");
        setNotes((current) =>
          current.some((note) => note.id === created.id) ? current : [...current, created],
        );
        openNote(created.id);
      } catch {
        setNotice("Could not create the note. Check that data/workspace.json is writable.");
      }
    },
    [openNote],
  );

  const createFromTemplate = useCallback(
    (template: NoteTemplate) => {
      void createNote(template.type, template.name, template.content);
    },
    [createNote],
  );

  const changeTemplates = useCallback((next: NoteTemplate[]) => {
    setTemplates(next);
    void fetch("/api/templates", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ templates: next }),
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("save failed");
        const data = (await response.json()) as { templates?: NoteTemplate[] };
        if (Array.isArray(data.templates)) setTemplates(data.templates);
      })
      .catch(() => {
        setNotice("Could not save templates. Check that data/templates.json is writable.");
      });
  }, []);

  const openByTitle = useCallback(
    (title: string) => {
      const clean = title.trim();
      if (!clean) return;
      const existing = findNoteByTitle(notesRef.current, clean);
      if (existing) {
        openNote(existing.id);
        return;
      }
      void createNote("note", clean);
    },
    [createNote, openNote],
  );

  const filterByTag = useCallback((tag: string) => {
    setActiveTag(tag);
    setExplorerOpen(true);
  }, []);

  const capture = useCallback(
    async (text: string): Promise<string | null> => {
      const clean = text.trim().slice(0, 500);
      if (!clean) return "Write something first.";

      try {
        let inbox = findNoteByTitle(notesRef.current.filter(isActive), "Inbox");

        if (!inbox) {
          const createResponse = await fetch("/api/workspace", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ title: "Inbox", type: "todo" }),
          });
          if (!createResponse.ok) throw new Error("create failed");
          const created = (await createResponse.json()) as Note;
          if (typeof created?.id !== "string") throw new Error("bad payload");
          inbox = {
            ...created,
            content: typeof created.content === "string" ? created.content : "",
            tasks: Array.isArray(created.tasks) ? created.tasks : [],
            tags: Array.isArray(created.tags) ? created.tags : [],
            pinned: Boolean(created.pinned),
          };
        }

        const inboxId = inbox.id;
        const pending = saveTimers.current[inboxId];
        if (pending) {
          clearTimeout(pending);
          delete saveTimers.current[inboxId];
        }
        const seq = (saveSeq.current[inboxId] ?? 0) + 1;
        saveSeq.current[inboxId] = seq;

        const task: Task = {
          id: `t-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
          text: clean,
          done: false,
        };
        const tasks = [...inbox.tasks, task];

        const response = await fetch("/api/workspace", {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            id: inboxId,
            patch: {
              title: inbox.title,
              content: inbox.content,
              tasks,
              tags: inbox.tags,
              pinned: inbox.pinned,
            },
          }),
        });
        if (!response.ok) throw new Error("save failed");
        const data = (await response.json()) as { note?: Note };
        if (!data.note || typeof data.note.id !== "string") throw new Error("bad payload");

        dirtyRef.current.delete(inboxId);
        setSaveStates((current) => ({ ...current, [inboxId]: "saved" }));
        setNotice((current) => (current === SAVE_NOTICE ? null : current));
        setNotes((current) => {
          if (current.some((note) => note.id === inboxId)) {
            return current.map((note) =>
              note.id === inboxId
                ? { ...note, tasks, updated: data.note?.updated ?? note.updated }
                : note,
            );
          }
          if (!inbox) return current;
          return [...current, { ...inbox, tasks, updated: data.note?.updated ?? inbox.updated }];
        });
        showToast("Captured to Inbox.");
        return null;
      } catch {
        return "Could not save. Check that data/workspace.json is writable.";
      }
    },
    [showToast],
  );

  const activeNote = useMemo(() => {
    if (!activeKey.startsWith("note:")) return null;
    const id = activeKey.slice(5);
    return notes.find((note) => note.id === id) ?? null;
  }, [activeKey, notes]);

  const activeNotes = useMemo(() => notes.filter(isActive), [notes]);
  const archivedNotes = useMemo(
    () =>
      notes
        .filter(isArchived)
        .sort((a, b) => (Date.parse(b.updated) || 0) - (Date.parse(a.updated) || 0)),
    [notes],
  );
  const trashedNotes = useMemo(
    () =>
      notes
        .filter(isTrashed)
        .sort((a, b) => (Date.parse(b.trashedAt ?? "") || 0) - (Date.parse(a.trashedAt ?? "") || 0)),
    [notes],
  );

  const closeNoteTab = useCallback(
    (id: string) => {
      const key = `note:${id}`;
      if (tabsRef.current.some((tab) => tab.key === key)) closeTab(key);
    },
    [closeTab],
  );

  const toggleArchive = useCallback(
    (id: string) => {
      const note = notesRef.current.find((candidate) => candidate.id === id);
      if (!note) return;
      if (note.archived) {
        patchNote(id, { archived: false });
        showToast("Note restored from Archive.");
      } else {
        patchNote(id, { archived: true });
        closeNoteTab(id);
        showToast("Note archived.");
      }
    },
    [closeNoteTab, patchNote, showToast],
  );

  const trashNote = useCallback(
    (id: string) => {
      patchNote(id, { trashedAt: new Date().toISOString() });
      closeNoteTab(id);
      showToast("Note moved to Trash.");
    },
    [closeNoteTab, patchNote, showToast],
  );

  const restoreNote = useCallback(
    (id: string) => {
      patchNote(id, { trashedAt: null });
      showToast("Note restored.");
    },
    [patchNote, showToast],
  );

  const deleteForever = useCallback(
    async (id: string) => {
      const timer = saveTimers.current[id];
      if (timer) {
        clearTimeout(timer);
        delete saveTimers.current[id];
      }
      dirtyRef.current.delete(id);
      delete saveSeq.current[id];
      try {
        const response = await fetch(
          `/api/workspace?id=${encodeURIComponent(id)}&purge=1`,
          { method: "DELETE" },
        );
        if (!response.ok) throw new Error("delete failed");
        setNotes((current) => current.filter((note) => note.id !== id));
        setSaveStates((current) => {
          if (!(id in current)) return current;
          const next = { ...current };
          delete next[id];
          return next;
        });
        closeNoteTab(id);
        showToast("Note deleted forever.");
      } catch {
        setNotice("Could not delete the note. Check that data/workspace.json is writable.");
      }
    },
    [closeNoteTab, showToast],
  );

  const openVault = useCallback((kind: "archive" | "trash") => {
    setVaultKind(kind);
    setVaultOpen(true);
  }, []);

  const printNote = useCallback(() => {
    window.print();
  }, []);

  const inFocus = focusMode && Boolean(activeNote);

  useEffect(() => {
    if (focusMode && !activeNote) setFocusMode(false);
  }, [focusMode, activeNote]);

  const activeSaveState: SaveState = activeNote
    ? (saveStates[activeNote.id] ?? "idle")
    : "idle";

  const patchActive = useCallback(
    (patch: Partial<Note>) => {
      if (activeNote) patchNote(activeNote.id, patch);
    },
    [activeNote, patchNote],
  );

  const retrySave = useCallback(() => {
    const key = activeKeyRef.current;
    if (!key.startsWith("note:")) return;
    flushNote(key.slice(5));
  }, [flushNote]);

  const changeAppearance = useCallback(
    (next: { style?: FolioStyle; mode?: FolioMode }) => {
      const nextStyle = next.style ?? style;
      const nextMode = next.mode ?? themeMode;
      if (nextStyle === style && nextMode === themeMode) return;
      const root = document.documentElement;
      root.classList.add("folio-theme-switching");
      if (themeTimer.current) clearTimeout(themeTimer.current);
      themeTimer.current = setTimeout(() => {
        root.classList.remove("folio-theme-switching");
      }, 280);
      root.dataset.style = nextStyle;
      root.dataset.mode = nextMode;
      try {
        window.localStorage.setItem(STYLE_KEY, nextStyle);
        window.localStorage.setItem(MODE_KEY, nextMode);
        window.localStorage.removeItem(LEGACY_THEME_KEY);
      } catch {
        // The look still applies for this session.
      }
      setStyle(nextStyle);
      setThemeMode(nextMode);
    },
    [style, themeMode],
  );

  const changeDocSize = useCallback((next: number) => {
    const clamped = Math.min(DOC_SIZES[DOC_SIZES.length - 1], Math.max(DOC_SIZES[0], next));
    setDocSize(clamped);
    try {
      window.localStorage.setItem(TYPE_KEY, String(clamped));
    } catch {
      // ignore
    }
  }, []);

  const toggleTypewriter = useCallback(() => {
    const next = !typewriter;
    setTypewriter(next);
    try {
      window.localStorage.setItem(TYPEWRITER_KEY, next ? "1" : "0");
    } catch {
      // ignore
    }
    showToast(next ? "Typewriter scrolling on." : "Typewriter scrolling off.");
  }, [typewriter, showToast]);

  const toggleFocus = useCallback(() => {
    if (!activeKeyRef.current.startsWith("note:")) {
      showToast("Open a note first.");
      return;
    }
    setFocusMode((value) => !value);
  }, [showToast]);

  const toggleMinimal = useCallback(() => {
    const next = !minimal;
    setMinimal(next);
    showToast(next ? "Minimal mode on. Press Ctrl+Shift+M to exit." : "Minimal mode off.");
  }, [minimal, showToast]);

  const saveNow = useCallback(() => {
    const key = activeKeyRef.current;
    if (!key.startsWith("note:")) return;
    const id = key.slice(5);
    if (dirtyRef.current.has(id)) {
      flushNote(id);
    } else {
      showToast("All changes saved.");
    }
  }, [flushNote, showToast]);

  // Global shortcuts. Modals handle their own keys first.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (searchOpen || captureOpen || settingsOpen || vaultOpen) return;
      const mod = event.metaKey || event.ctrlKey;
      const key = event.key.toLowerCase();

      if (mod && !event.shiftKey && (key === "," || event.code === "Comma")) {
        event.preventDefault();
        setSettingsOpen(true);
        return;
      }
      if (mod && !event.shiftKey && (key === "k" || key === "p")) {
        event.preventDefault();
        setSearchMode("search");
        setSearchOpen(true);
        return;
      }
      if (mod && event.shiftKey && key === "p") {
        event.preventDefault();
        setSearchMode("commands");
        setSearchOpen(true);
        return;
      }
      if (mod && !event.altKey && key === "s") {
        event.preventDefault();
        saveNow();
        return;
      }
      if (mod && !event.shiftKey && key === "e" && activeNote && activeNote.type === "note") {
        event.preventDefault();
        setMode((value) => (value === "reading" ? "editing" : "reading"));
        return;
      }
      if (mod && key === "\\") {
        event.preventDefault();
        setExplorerOpen((value) => !value);
        return;
      }
      if (mod && event.shiftKey && key === "f") {
        event.preventDefault();
        toggleFocus();
        return;
      }
      if (mod && event.shiftKey && key === "m") {
        event.preventDefault();
        toggleMinimal();
        return;
      }
      if (event.altKey && !mod && key === "n") {
        event.preventDefault();
        void createNote("note");
        return;
      }
      if (event.altKey && !mod && key === "c") {
        event.preventDefault();
        setCaptureOpen(true);
        return;
      }
      if (event.key === "F2" && !mod && !event.altKey && activeNote) {
        event.preventDefault();
        requestAnimationFrame(() => {
          const element = document.getElementById("folio-title-input");
          if (element instanceof HTMLInputElement) {
            element.focus();
            element.select();
          }
        });
        return;
      }
      if (event.key === "Escape" && focusMode) {
        event.preventDefault();
        setFocusMode(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [searchOpen, captureOpen, settingsOpen, vaultOpen, activeNote, focusMode, saveNow, toggleFocus, toggleMinimal, createNote]);

  const commands: CommandItem[] = [
    { id: "new-note", label: "New note", hint: "Alt+N", run: () => void createNote("note") },
    { id: "new-todo", label: "New todo list", run: () => void createNote("todo") },
    ...templates.map((template) => ({
      id: `template-${template.id}`,
      label: `New from template: ${template.name}`,
      run: () => createFromTemplate(template),
    })),
    {
      id: "capture",
      label: "Quick capture to Inbox",
      hint: "Alt+C",
      run: () => setCaptureOpen(true),
    },
    {
      id: "focus",
      label: focusMode ? "Exit focus mode" : "Focus mode (distraction-free)",
      hint: "Ctrl+Shift+F",
      run: toggleFocus,
    },
    {
      id: "minimal",
      label: minimal ? "Exit minimal mode" : "Minimal mode (hide panels and extra controls)",
      hint: "Ctrl+Shift+M",
      run: toggleMinimal,
    },
    {
      id: "typewriter",
      label: typewriter ? "Turn typewriter scrolling off" : "Turn typewriter scrolling on",
      run: toggleTypewriter,
    },
    {
      id: "explorer",
      label: explorerOpen ? "Hide file explorer" : "Show file explorer",
      hint: "Ctrl+\\",
      run: () => setExplorerOpen((value) => !value),
    },
    {
      id: "ai",
      label: aiOpen ? "Hide AI Buddy" : "Show AI Buddy",
      run: () => setAiOpen((value) => !value),
    },
    { id: "graph", label: "Open graph view", run: openGraph },
  ];

  if (activeNote) {
    if (activeNote.type === "note") {
      commands.splice(1, 0, {
        id: "mode",
        label: mode === "reading" ? "Switch to editing" : "Switch to reading",
        hint: "Ctrl+E",
        run: () => setMode((value) => (value === "reading" ? "editing" : "reading")),
      });
    }
    commands.push(
      {
        id: "pin",
        label: activeNote.pinned ? "Unpin current note" : "Pin current note",
        run: () => patchNote(activeNote.id, { pinned: !activeNote.pinned }),
      },
      {
        id: "archive",
        label: activeNote.archived ? "Unarchive current note" : "Archive current note",
        run: () => toggleArchive(activeNote.id),
      },
      {
        id: "delete",
        label: "Delete current note (move to Trash)",
        run: () => trashNote(activeNote.id),
      },
      {
        id: "rename",
        label: "Rename current note",
        hint: "F2",
        run: () =>
          requestAnimationFrame(() => {
            const element = document.getElementById("folio-title-input");
            if (element instanceof HTMLInputElement) {
              element.focus();
              element.select();
            }
          }),
      },
      {
        id: "print",
        label: "Print or save current note as PDF",
        run: printNote,
      },
      {
        id: "copy",
        label: "Copy current note as Markdown",
        run: () => {
          void copyText(noteToMarkdown(activeNote)).then((ok) =>
            showToast(ok ? "Markdown copied." : "Could not copy. Use Export instead."),
          );
        },
      },
      {
        id: "export",
        label: "Export current note as Markdown file",
        run: () => {
          const name = downloadMarkdown(activeNote);
          showToast(`Exported ${name}.`);
        },
      },
    );
  }

  commands.push(
    {
      id: "text-up",
      label: "Increase text size",
      run: () => changeDocSize(stepDocSize(docSize, 1)),
    },
    {
      id: "text-down",
      label: "Decrease text size",
      run: () => changeDocSize(stepDocSize(docSize, -1)),
    },
    {
      id: "open-archive",
      label: "Open Archive",
      run: () => openVault("archive"),
    },
    {
      id: "open-trash",
      label: "Open Trash",
      run: () => openVault("trash"),
    },
    {
      id: "settings",
      label: "Open settings",
      hint: "Ctrl+,",
      run: () => setSettingsOpen(true),
    },
  );

  const tabViews = useMemo(
    () =>
      tabs.map((tab) => ({
        key: tab.key,
        kind: tab.kind,
        title:
          tab.kind === "graph"
            ? "Graph View"
            : notes.find((note) => note.id === tab.noteId)?.title || "Untitled",
      })),
    [tabs, notes],
  );

  if (phase === "loading" || phase === "error") {
    return <LoadingScreen state={phase} error={loadError} onRetry={retryLoad} />;
  }

  // Keep the panes mounted so the drawers can slide open and closed.
  const explorerHidden = !explorerOpen;
  const aiHidden = !aiOpen;

  const editorNode = activeNote ? (
    <Editor
      key={activeNote.id}
      note={activeNote}
      notes={notes}
      mode={mode}
      onMode={setMode}
      onPatch={patchActive}
      onOpenNote={openNote}
      onOpenTitle={openByTitle}
      onFilterTag={filterByTag}
      saveState={activeSaveState}
      onRetrySave={retrySave}
      onNotify={showToast}
      onToggleFocus={toggleFocus}
      docSize={docSize}
      onDocSize={changeDocSize}
      typewriter={typewriter}
      focus={inFocus}
      minimal={minimal}
      onToggleArchive={() => toggleArchive(activeNote.id)}
      onTrash={() => trashNote(activeNote.id)}
      onPrint={printNote}
    />
  ) : null;

  const noticeBanner = notice ? (
    <div
      role="alert"
      className="folio-notice folio-error-text folio-enter flex shrink-0 items-center justify-between gap-3 border-b border-ink-800 bg-folio-danger px-3 py-[6px] text-[11.5px] text-[#d9a0a0]"
    >
      <span className="truncate">{notice}</span>
      <button
        type="button"
        onClick={() => setNotice(null)}
        className="shrink-0 text-[11px] text-ink-500 hover:text-ink-300"
      >
        Dismiss
      </button>
    </div>
  ) : null;

  return (
    <>
      {inFocus ? (
        <div className="folio-focus-root folio-focus-in flex h-screen w-screen flex-col overflow-hidden bg-ink-900 text-ink-100">
          {noticeBanner}
          <div className="relative min-h-0 flex-1">
            {editorNode}
            {minimal ? null : (
              <button
                type="button"
                onClick={() => setFocusMode(false)}
                title="Exit focus mode (Esc)"
                className="folio-exit-focus folio-press fixed right-4 top-3 z-20 rounded-[3px] px-1.5 py-1 text-[10.5px] text-ink-600 opacity-60 transition-opacity hover:bg-folio-hover hover:text-ink-300 hover:opacity-100 focus-visible:opacity-100"
              >
                Focus mode · Esc
              </button>
            )}
          </div>
        </div>
      ) : (
        <div
          className="folio-shell flex h-screen w-screen overflow-hidden bg-ink-950 text-ink-100"
          data-minimal={minimal ? "true" : "false"}
        >
          {!minimal ? (
            <Ribbon
              explorerOpen={explorerOpen}
              graphActive={activeKey === GRAPH_KEY}
              aiOpen={aiOpen}
              onFiles={() => setExplorerOpen((value) => !value)}
              onSearch={() => {
                setSearchMode("search");
                setSearchOpen(true);
              }}
              onCapture={() => setCaptureOpen(true)}
              onGraph={openGraph}
              onAi={() => setAiOpen((value) => !value)}
              onFocus={toggleFocus}
              onSettings={() => setSettingsOpen(true)}
            />
          ) : null}

          {!minimal ? (
            <div
              className="folio-panel-left"
              data-open={explorerOpen}
              aria-hidden={explorerHidden || undefined}
              inert={explorerHidden}
            >
              <Explorer
                notes={activeNotes}
                activeNoteId={activeNote?.id}
                activeTag={activeTag}
                archivedCount={archivedNotes.length}
                trashCount={trashedNotes.length}
                onTag={setActiveTag}
                onOpen={openNote}
                onCreateNote={() => void createNote("note")}
                onCreateTodo={() => void createNote("todo")}
                onOpenArchive={() => openVault("archive")}
                onOpenTrash={() => openVault("trash")}
                onTogglePin={(id, pinned) => patchNote(id, { pinned })}
                onArchive={toggleArchive}
                onTrash={trashNote}
              />
            </div>
          ) : null}

          <div className="flex min-w-0 flex-1 flex-col">
            {!minimal ? (
              <TabBar
                tabs={tabViews}
                activeKey={activeKey}
                onSelect={setActiveKey}
                onClose={closeTab}
              />
            ) : null}

            {noticeBanner}

            <div className="flex min-h-0 flex-1">
              <main className="min-w-0 flex-1 overflow-hidden">
                {activeKey === GRAPH_KEY ? (
                  <GraphView
                    notes={activeNotes}
                    activeNoteId={activeNote?.id}
                    onOpenNote={openNote}
                    onOpenTitle={openByTitle}
                  />
                ) : activeNote ? (
                  editorNode
                ) : (
                  <div className="folio-view folio-glass flex h-full flex-col items-center justify-center gap-2 bg-ink-900 px-6 text-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/brand/folio/folio-mark.svg"
                      alt=""
                      width={36}
                      height={36}
                      draggable={false}
                      className="folio-logo-tile h-9 w-9 select-none"
                    />
                    <p className="mt-1 text-[12.5px] text-ink-400">
                      {notes.length === 0 ? "Your vault is empty." : "No note is open."}
                    </p>
                    <p className="max-w-[300px] text-[11.5px] leading-relaxed text-ink-600">
                      {notes.length === 0
                        ? "Create your first note to begin. Ctrl+K searches notes and creates new ones."
                        : "Pick a file from the explorer, or press Ctrl+K to search."}
                    </p>
                    <div className="mt-2 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void createNote("note")}
                        className="folio-pill-btn folio-press rounded-[3px] border border-ink-800 px-2.5 py-[5px] text-[11.5px] text-ink-300 transition-colors hover:bg-ink-800 hover:text-ink-100"
                      >
                        New note
                      </button>
                      <button
                        type="button"
                        onClick={openGraph}
                        className="folio-pill-btn folio-press rounded-[3px] border border-ink-800 px-2.5 py-[5px] text-[11.5px] text-ink-300 transition-colors hover:bg-ink-800 hover:text-ink-100"
                      >
                        Graph view
                      </button>
                    </div>
                  </div>
                )}
              </main>

              {!minimal ? (
                <div
                  className="folio-panel-right"
                  data-open={aiOpen}
                  aria-hidden={aiHidden || undefined}
                  inert={aiHidden}
                >
                  <AIBuddy
                    notes={activeNotes}
                    activeNote={activeNote}
                    open={aiOpen}
                    onClose={() => setAiOpen(false)}
                  />
                </div>
              ) : null}
            </div>
          </div>
        </div>
      )}

      {toast ? (
        <div className="pointer-events-none fixed inset-x-0 bottom-5 z-[60] flex justify-center px-4">
          <div
            role="status"
            aria-live="polite"
            data-state={toastClosing ? "closing" : "open"}
            className="folio-toast rounded-[4px] border border-ink-800 bg-folio-soft px-3 py-[6px] text-[11.5px] text-ink-300 shadow-[0_8px_24px_rgba(0,0,0,0.4)]"
          >
            {toast}
          </div>
        </div>
      ) : null}

      {searchMounted ? (
        <QuickSearch
          notes={activeNotes}
          commands={commands}
          initialMode={searchMode}
          closing={!searchOpen}
          onClose={() => setSearchOpen(false)}
          onOpen={openNote}
          onCreate={(title) => void createNote("note", title)}
        />
      ) : null}

      {captureMounted ? (
        <QuickCapture
          closing={!captureOpen}
          templates={templates}
          onClose={() => setCaptureOpen(false)}
          onCapture={capture}
          onUseTemplate={createFromTemplate}
        />
      ) : null}

      {settingsMounted ? (
        <Settings
          closing={!settingsOpen}
          style={style}
          mode={themeMode}
          minimal={minimal}
          templates={templates}
          onStyle={(next) => changeAppearance({ style: next })}
          onMode={(next) => changeAppearance({ mode: next })}
          onMinimal={toggleMinimal}
          onTemplatesChange={changeTemplates}
          onClose={() => setSettingsOpen(false)}
        />
      ) : null}

      {activeNote ? <PrintSheet note={activeNote} notes={notes} /> : null}

      {vaultMounted ? (
        <VaultDialog
          kind={vaultKind}
          notes={vaultKind === "archive" ? archivedNotes : trashedNotes}
          closing={!vaultOpen}
          onClose={() => setVaultOpen(false)}
          onRestore={vaultKind === "archive" ? toggleArchive : restoreNote}
          onDelete={vaultKind === "archive" ? trashNote : undefined}
          onDeleteForever={vaultKind === "trash" ? (id) => void deleteForever(id) : undefined}
        />
      ) : null}

      {showSplash ? <LoadingScreen state="ready" /> : null}
    </>
  );
}
