"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { copyText, downloadMarkdown, noteToMarkdown } from "@/lib/export";
import { findNoteByTitle } from "@/lib/links";
import { setDue, tomorrowDateString } from "@/lib/due";
import { createLock, verifyPasscode } from "@/lib/lock";
import { emptyStickyTask, newStickyNote, normalizeStickyNotes } from "@/lib/sticky";
import { diffTaskChanges, type TaskLogEntry } from "@/lib/review";
import { DEFAULT_TEMPLATES, type NoteTemplate } from "@/lib/templates";
import type {
  FolioMode,
  FolioStyle,
  FolioTone,
  Note,
  SaveState,
  StickyNote,
  Task,
} from "@/lib/types";
import { isActive, isArchived, isTrashed } from "@/lib/vault";
import AIBuddy from "./AIBuddy";
import Editor, { DOC_SIZES } from "./Editor";
import Explorer from "./Explorer";
import GraphView from "./GraphView";
import LoadingScreen from "./LoadingScreen";
import LockDialog, { type LockIntent } from "./LockDialog";
import PrintSheet from "./PrintSheet";
import ReviewDialog from "./ReviewDialog";
import QuickCapture from "./QuickCapture";
import QuickSearch, { type CommandItem } from "./QuickSearch";
import Ribbon from "./Ribbon";
import Settings from "./Settings";
import StickyNotes from "./StickyNotes";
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
const TONE_KEY = "folio.tone.v1";
const REVIEW_LOG_KEY = "folio.reviewlog.v1";
const LEGACY_THEME_KEY = "folio.theme.v1";

type Appearance = { style: FolioStyle; mode: FolioMode; tone: FolioTone };

// New keys win. Old single values map: dark -> Default + Dark,
// glass -> Glass + Dark, light -> Default + Light.
function readAppearance(): Appearance {
  try {
    const savedStyle = window.localStorage.getItem(STYLE_KEY);
    const savedMode = window.localStorage.getItem(MODE_KEY);
    const savedTone = window.localStorage.getItem(TONE_KEY);
    const legacy = window.localStorage.getItem(LEGACY_THEME_KEY);
    let style: FolioStyle = "default";
    let mode: FolioMode = "dark";
    let tone: FolioTone = "default";
    if (savedStyle === "glass" || savedStyle === "default") style = savedStyle;
    if (savedMode === "light" || savedMode === "dark") mode = savedMode;
    if (savedTone === "green" || savedTone === "amber" || savedTone === "rose" || savedTone === "neutral") {
      tone = savedTone;
    }
    if (savedStyle === null && savedMode === null) {
      if (legacy === "glass") style = "glass";
      else if (legacy === "light") mode = "light";
    }
    return { style, mode, tone };
  } catch {
    return { style: "default", mode: "dark", tone: "default" };
  }
}
/** Browser settings saved inside a backup so they can come back on restore. */
function readSavedSettings(): Record<string, string> {
  if (typeof window === "undefined") return {};
  const keys = [
    STYLE_KEY,
    MODE_KEY,
    TONE_KEY,
    REVIEW_LOG_KEY,
    TYPE_KEY,
    TYPEWRITER_KEY,
    "folio.sort.v1",
  ];
  const out: Record<string, string> = {};
  try {
    for (const key of keys) {
      const value = window.localStorage.getItem(key);
      if (value !== null) out[key] = value;
    }
  } catch {
    // Settings still save on the next change.
  }
  return out;
}

const SPLASH_FADE_MS = 240;
const MODAL_EXIT_MS = 180;
const TOAST_EXIT_MS = 180;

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
  const [stickyOpen, setStickyOpen] = useState(false);
  const [stickyNotes, setStickyNotes] = useState<StickyNote[]>([]);
  const [stickyActiveId, setStickyActiveId] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsSection, setSettingsSection] = useState<"backups" | null>(null);
  const [lockDialog, setLockDialog] = useState<{ id: string; intent: LockIntent } | null>(null);
  const [unlockedIds, setUnlockedIds] = useState<Set<string>>(new Set());
  const [vaultOpen, setVaultOpen] = useState(false);
  const [vaultKind, setVaultKind] = useState<"archive" | "trash">("archive");
  const searchMounted = usePresence(searchOpen, MODAL_EXIT_MS);
  const captureMounted = usePresence(captureOpen, MODAL_EXIT_MS);
  const stickyMounted = usePresence(stickyOpen, MODAL_EXIT_MS);
  const settingsMounted = usePresence(settingsOpen, MODAL_EXIT_MS);
  const vaultMounted = usePresence(vaultOpen, MODAL_EXIT_MS);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewEntries, setReviewEntries] = useState<TaskLogEntry[]>([]);
  const [reviewLogOn, setReviewLogOn] = useState<boolean>(() => {
    if (typeof window === "undefined") return true;
    try {
      return window.localStorage.getItem(REVIEW_LOG_KEY) !== "0";
    } catch {
      return true;
    }
  });
  const reviewMounted = usePresence(reviewOpen, MODAL_EXIT_MS);
  const [style, setStyle] = useState<FolioStyle>(() =>
    typeof window === "undefined" ? "default" : readAppearance().style,
  );
  const [themeMode, setThemeMode] = useState<FolioMode>(() =>
    typeof window === "undefined" ? "dark" : readAppearance().mode,
  );
  const [tone, setTone] = useState<FolioTone>(() =>
    typeof window === "undefined" ? "default" : readAppearance().tone,
  );
  const [focusMode, setFocusMode] = useState(false);
  const [mode, setMode] = useState<"reading" | "editing">("reading");
  const [typewriter, setTypewriter] = useState(false);
  const [docSize, setDocSize] = useState<number>(15);
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [toastClosing, setToastClosing] = useState(false);
  const [saveStates, setSaveStates] = useState<Record<string, SaveState>>({});

  const notesRef = useRef(notes);
  notesRef.current = notes;
  const reviewLogRef = useRef(reviewLogOn);
  reviewLogRef.current = reviewLogOn;
  const tabsRef = useRef(tabs);
  tabsRef.current = tabs;
  const activeKeyRef = useRef(activeKey);
  activeKeyRef.current = activeKey;
  const stickyNotesRef = useRef(stickyNotes);
  stickyNotesRef.current = stickyNotes;
  const stickyActiveRef = useRef(stickyActiveId);
  stickyActiveRef.current = stickyActiveId;
  const stickyOpenRef = useRef(stickyOpen);
  stickyOpenRef.current = stickyOpen;
  const saveTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const saveSeq = useRef<Record<string, number>>({});
  const dirtyRef = useRef<Set<string>>(new Set());
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastHideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const themeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stickySaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stickyDirtyRef = useRef(false);
  const stickyPendingRef = useRef<StickyNote[] | null>(null);
  const stickySaveChain = useRef<Promise<void>>(Promise.resolve());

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

  // One quiet daily backup on first open. The server skips it if a backup is under a day old.
  const autoBackupTried = useRef(false);
  useEffect(() => {
    if (phase !== "ready" || autoBackupTried.current) return;
    autoBackupTried.current = true;
    void fetch("/api/backups", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        kind: "auto",
        note: "Daily backup",
        settings: readSavedSettings(),
      }),
    }).catch(() => undefined);
  }, [phase]);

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

  // Sticky notes are optional and stay separate from the note vault.
  useEffect(() => {
    let alive = true;
    fetch("/api/sticky", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { notes?: unknown } | null) => {
        if (!alive || !data || !Array.isArray(data.notes)) return;
        const loaded = normalizeStickyNotes(data.notes);
        stickyNotesRef.current = loaded;
        setStickyNotes(loaded);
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

  // Keep the chosen style, mode and tone on <html> so every surface follows them.
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.style = style;
    root.dataset.mode = themeMode;
    root.dataset.tone = tone;
    try {
      window.localStorage.setItem(STYLE_KEY, style);
      window.localStorage.setItem(MODE_KEY, themeMode);
      window.localStorage.setItem(TONE_KEY, tone);
      window.localStorage.removeItem(LEGACY_THEME_KEY);
    } catch {
      // The look still applies for this session.
    }
  }, [style, themeMode, tone]);

  useEffect(
    () => () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
      if (toastHideTimer.current) clearTimeout(toastHideTimer.current);
      if (themeTimer.current) clearTimeout(themeTimer.current);
      if (stickySaveTimer.current) clearTimeout(stickySaveTimer.current);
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

  const persistSticky = useCallback((notes: StickyNote[], keepalive = false) => {
    stickyPendingRef.current = notes;
    stickySaveChain.current = stickySaveChain.current.then(async () => {
      const snapshot = stickyPendingRef.current;
      if (!snapshot) return;
      stickyPendingRef.current = null;
      try {
        const response = await fetch("/api/sticky", {
          method: "PUT",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ notes: snapshot }),
          keepalive,
        });
        if (!response.ok) throw new Error("save failed");
      } catch {
        setNotice("Could not save sticky notes. Check that data/sticky-notes.json is writable.");
      }
    });
  }, []);

  const saveStickySoon = useCallback(
    (next: StickyNote[]) => {
      stickyNotesRef.current = next;
      setStickyNotes(next);
      stickyDirtyRef.current = true;
      if (stickySaveTimer.current) clearTimeout(stickySaveTimer.current);
      stickySaveTimer.current = setTimeout(() => {
        stickySaveTimer.current = null;
        stickyDirtyRef.current = false;
        persistSticky(stickyNotesRef.current);
      }, 300);
    },
    [persistSticky],
  );

  const flushSticky = useCallback(
    (keepalive = false) => {
      if (stickySaveTimer.current) {
        clearTimeout(stickySaveTimer.current);
        stickySaveTimer.current = null;
      }
      if (!stickyDirtyRef.current) return;
      stickyDirtyRef.current = false;
      persistSticky(stickyNotesRef.current, keepalive);
    },
    [persistSticky],
  );

  const openSticky = useCallback(() => {
    setStickyOpen(true);
    const current = stickyNotesRef.current;
    if (current.length === 0) {
      const created = newStickyNote();
      const next = [created];
      stickyNotesRef.current = next;
      stickyActiveRef.current = created.id;
      setStickyNotes(next);
      setStickyActiveId(created.id);
      stickyDirtyRef.current = false;
      persistSticky(next);
      return;
    }
    const activeId = stickyActiveRef.current;
    if (!activeId || !current.some((note) => note.id === activeId)) {
      stickyActiveRef.current = current[0].id;
      setStickyActiveId(current[0].id);
    }
  }, [persistSticky]);

  const closeSticky = useCallback(() => {
    setStickyOpen(false);
    flushSticky(false);
  }, [flushSticky]);

  const toggleSticky = useCallback(() => {
    if (stickyOpenRef.current) closeSticky();
    else openSticky();
  }, [closeSticky, openSticky]);

  const selectSticky = useCallback((id: string) => {
    stickyActiveRef.current = id;
    setStickyActiveId(id);
  }, []);

  const addSticky = useCallback(() => {
    const created = newStickyNote();
    const next = [...stickyNotesRef.current, created];
    stickyActiveRef.current = created.id;
    setStickyActiveId(created.id);
    setStickyOpen(true);
    saveStickySoon(next);
  }, [saveStickySoon]);

  const deleteSticky = useCallback(
    (id: string) => {
      const current = stickyNotesRef.current;
      const index = current.findIndex((note) => note.id === id);
      if (index < 0) return;
      const next = current.filter((note) => note.id !== id);
      stickyNotesRef.current = next;
      setStickyNotes(next);
      if (next.length === 0) {
        stickyActiveRef.current = null;
        setStickyActiveId(null);
        setStickyOpen(false);
        if (stickySaveTimer.current) {
          clearTimeout(stickySaveTimer.current);
          stickySaveTimer.current = null;
        }
        stickyDirtyRef.current = false;
        persistSticky(next);
        return;
      }
      const neighbour = next[index] ?? next[index - 1] ?? next[0];
      stickyActiveRef.current = neighbour.id;
      setStickyActiveId(neighbour.id);
      saveStickySoon(next);
    },
    [persistSticky, saveStickySoon],
  );

  const changeSticky = useCallback(
    (id: string, patch: Partial<StickyNote>) => {
      let changed = false;
      const next = stickyNotesRef.current.map((note) => {
        if (note.id !== id) return note;
        changed = true;
        const merged: StickyNote = {
          ...note,
          ...patch,
          updated: new Date().toISOString(),
        };
        if (merged.mode === "tasks" && merged.tasks.length === 0) {
          merged.tasks = [emptyStickyTask()];
        }
        return merged;
      });
      if (changed) saveStickySoon(next);
    },
    [saveStickySoon],
  );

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
            lock: note.lock ?? null,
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
      const beforeTasks = patch.tasks
        ? (notesRef.current.find((note) => note.id === id)?.tasks ?? [])
        : null;
      const touchesContent = Object.keys(patch).some(
        (key) => key !== "pinned" && key !== "archived" && key !== "trashedAt" && key !== "lock",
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

      if (patch.tasks && beforeTasks && reviewLogRef.current) {
        const changes = diffTaskChanges(beforeTasks, patch.tasks);
        if (changes.length > 0) {
          void fetch("/api/review", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ noteId: id, changes }),
          })
            .then((response) => (response.ok ? response.json() : null))
            .then((data: { entries?: TaskLogEntry[] } | null) => {
              if (data && Array.isArray(data.entries) && data.entries.length > 0) {
                setReviewEntries((current) => [...current, ...(data.entries ?? [])]);
              }
            })
            .catch(() => undefined);
        }
      }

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
    const onPageHide = () => {
      flushDirty(true);
      flushSticky(true);
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        flushDirty(true);
        flushSticky(true);
      }
    };
    window.addEventListener("pagehide", onPageHide);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("pagehide", onPageHide);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [flushDirty, flushSticky]);

  const openNote = useCallback((id: string) => {
    const key = `note:${id}`;
    setTabs((current) =>
      current.some((tab) => tab.key === key)
        ? current
        : [...current, { key, kind: "note", noteId: id }],
    );
    setActiveKey(key);
    setReviewOpen(false);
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

  // Locked notes lose their body in the explorer, search, graph and backlinks
  // until the passcode unlocks them for this session.
  const lockedIdSet = useMemo(
    () =>
      new Set(
        notes.filter((note) => note.lock && !unlockedIds.has(note.id)).map((note) => note.id),
      ),
    [notes, unlockedIds],
  );
  const uiNotes = useMemo(
    () =>
      activeNotes.map((note) =>
        lockedIdSet.has(note.id)
          ? { ...note, content: "", tasks: [], tags: [], attachments: [] }
          : note,
      ),
    [activeNotes, lockedIdSet],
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

  const openSettings = useCallback((section: "backups" | null = null) => {
    setSettingsSection(section);
    setSettingsOpen(true);
  }, []);

  const printNote = useCallback(() => {
    if (activeKeyRef.current.startsWith("note:")) {
      const id = activeKeyRef.current.slice(5);
      if (lockedIdSet.has(id)) {
        showToast("Unlock the note first.");
        return;
      }
    }
    window.print();
  }, [lockedIdSet, showToast]);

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
    (next: { style?: FolioStyle; mode?: FolioMode; tone?: FolioTone }) => {
      const nextStyle = next.style ?? style;
      const nextMode = next.mode ?? themeMode;
      const nextTone = next.tone ?? tone;
      if (nextStyle === style && nextMode === themeMode && nextTone === tone) return;
      const root = document.documentElement;
      if (nextStyle !== style || nextMode !== themeMode || nextTone !== tone) {
        root.classList.add("folio-theme-switching");
        if (themeTimer.current) clearTimeout(themeTimer.current);
        themeTimer.current = setTimeout(() => {
          root.classList.remove("folio-theme-switching");
        }, 260);
      }
      root.dataset.style = nextStyle;
      root.dataset.mode = nextMode;
      root.dataset.tone = nextTone;
      try {
        window.localStorage.setItem(STYLE_KEY, nextStyle);
        window.localStorage.setItem(MODE_KEY, nextMode);
        window.localStorage.setItem(TONE_KEY, nextTone);
        window.localStorage.removeItem(LEGACY_THEME_KEY);
      } catch {
        // The look still applies for this session.
      }
      setStyle(nextStyle);
      setThemeMode(nextMode);
      setTone(nextTone);
    },
    [style, themeMode, tone],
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

  const changeReviewLog = useCallback((on: boolean) => {
    setReviewLogOn(on);
    try {
      window.localStorage.setItem(REVIEW_LOG_KEY, on ? "1" : "0");
    } catch {
      // The switch still works for this session.
    }
  }, []);

  const openReview = useCallback(() => {
    setReviewOpen(true);
    void fetch("/api/review", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { entries?: TaskLogEntry[] } | null) => {
        if (data && Array.isArray(data.entries)) setReviewEntries(data.entries);
      })
      .catch(() => undefined);
  }, []);

  const toggleReviewTask = useCallback(
    (noteId: string, taskId: string) => {
      const note = notesRef.current.find((candidate) => candidate.id === noteId);
      if (!note) return;
      patchNote(noteId, {
        tasks: note.tasks.map((task) =>
          task.id === taskId ? { ...task, done: !task.done } : task,
        ),
      });
    },
    [patchNote],
  );

  const moveReviewTaskTomorrow = useCallback(
    (noteId: string, taskId: string) => {
      const note = notesRef.current.find((candidate) => candidate.id === noteId);
      if (!note) return;
      const due = tomorrowDateString();
      patchNote(noteId, {
        tasks: note.tasks.map((task) =>
          task.id === taskId ? { ...task, text: setDue(task.text, due) } : task,
        ),
      });
      showToast("Moved to tomorrow.");
    },
    [patchNote, showToast],
  );

  const runBackup = useCallback(async () => {
    try {
      const response = await fetch("/api/backups", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          kind: "manual",
          note: "Manual backup",
          settings: readSavedSettings(),
        }),
      });
      if (!response.ok) throw new Error("backup failed");
      showToast("Backup saved.");
    } catch {
      showToast("Could not save the backup. Check that data/ is writable.");
    }
  }, [showToast]);

  const reloadWorkspaceData = useCallback(async (): Promise<boolean> => {
    try {
      const [wsResponse, templateResponse] = await Promise.all([
        fetch("/api/workspace", { cache: "no-store" }),
        fetch("/api/templates", { cache: "no-store" }),
      ]);
      if (!wsResponse.ok) throw new Error("reload failed");
      const wsData = (await wsResponse.json()) as { notes?: Note[] };
      const loaded = Array.isArray(wsData.notes) ? wsData.notes : [];
      setNotes(loaded);
      if (templateResponse.ok) {
        const tplData = (await templateResponse.json()) as { templates?: NoteTemplate[] };
        if (Array.isArray(tplData.templates)) setTemplates(tplData.templates);
      }
      setUnlockedIds(new Set());
      setLockDialog(null);
      setActiveTag(null);
      setFocusMode(false);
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
      return true;
    } catch {
      return false;
    }
  }, []);

  const handleRestored = useCallback(
    async (restored: Record<string, string> | null) => {
      if (restored) {
        const nextStyle =
          restored[STYLE_KEY] === "glass" || restored[STYLE_KEY] === "default"
            ? (restored[STYLE_KEY] as FolioStyle)
            : undefined;
        const nextMode =
          restored[MODE_KEY] === "light" || restored[MODE_KEY] === "dark"
            ? (restored[MODE_KEY] as FolioMode)
            : undefined;
        const nextTone =
          restored[TONE_KEY] === "green" ||
          restored[TONE_KEY] === "amber" ||
          restored[TONE_KEY] === "rose" ||
          restored[TONE_KEY] === "neutral" ||
          restored[TONE_KEY] === "default"
            ? (restored[TONE_KEY] as FolioTone)
            : undefined;
        if (nextStyle || nextMode || nextTone) {
          changeAppearance({ style: nextStyle, mode: nextMode, tone: nextTone });
        }
        const storedSize = Number(restored[TYPE_KEY]);
        if (Number.isFinite(storedSize) && restored[TYPE_KEY]) changeDocSize(storedSize);
        if (restored[TYPEWRITER_KEY] === "1" || restored[TYPEWRITER_KEY] === "0") {
          const on = restored[TYPEWRITER_KEY] === "1";
          setTypewriter(on);
          try {
            window.localStorage.setItem(TYPEWRITER_KEY, on ? "1" : "0");
          } catch {
            // ignore
          }
        }
        if (restored[REVIEW_LOG_KEY] === "1" || restored[REVIEW_LOG_KEY] === "0") {
          changeReviewLog(restored[REVIEW_LOG_KEY] === "1");
        }
        if (restored["folio.sort.v1"]) {
          try {
            window.localStorage.setItem("folio.sort.v1", restored["folio.sort.v1"]);
          } catch {
            // ignore
          }
        }
      }
      const ok = await reloadWorkspaceData();
      setSettingsOpen(false);
      setSettingsSection(null);
      showToast(
        ok
          ? "Backup restored. A safety backup of the old data was saved first."
          : "Backup restored, but Folio could not reload the notes. Reload the page.",
      );
    },
    [changeAppearance, changeDocSize, changeReviewLog, reloadWorkspaceData, showToast],
  );

  const openLockDialog = useCallback((id: string, intent: LockIntent) => {
    setSearchOpen(false);
    setLockDialog({ id, intent });
  }, []);

  const setNoteLock = useCallback(
    async (id: string, passcode: string): Promise<string | null> => {
      try {
        const lock = await createLock(passcode);
        patchNote(id, { lock });
        setUnlockedIds((prev) => {
          if (!prev.has(id)) return prev;
          const next = new Set(prev);
          next.delete(id);
          return next;
        });
        showToast("Note locked.");
        return null;
      } catch (error) {
        return error instanceof Error ? error.message : "Could not lock the note.";
      }
    },
    [patchNote, showToast],
  );

  const unlockNote = useCallback(
    async (id: string, passcode: string): Promise<string | null> => {
      const note = notesRef.current.find((candidate) => candidate.id === id);
      if (!note?.lock) return "This note is not locked.";
      try {
        const ok = await verifyPasscode(passcode, note.lock);
        if (!ok) return "Wrong passcode. Try again.";
        setUnlockedIds((prev) => new Set(prev).add(id));
        showToast("Note unlocked for this session.");
        return null;
      } catch (error) {
        return error instanceof Error ? error.message : "Could not check the passcode.";
      }
    },
    [showToast],
  );

  const lockNoteNow = useCallback(
    (id: string) => {
      setUnlockedIds((prev) => {
        if (!prev.has(id)) return prev;
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      showToast("Note locked.");
    },
    [showToast],
  );

  const removeNoteLock = useCallback(
    async (id: string, passcode: string | null): Promise<string | null> => {
      const note = notesRef.current.find((candidate) => candidate.id === id);
      if (!note?.lock) return null;
      if (passcode !== null) {
        try {
          const ok = await verifyPasscode(passcode, note.lock);
          if (!ok) return "Wrong passcode. Try again.";
        } catch (error) {
          return error instanceof Error ? error.message : "Could not check the passcode.";
        }
      }
      patchNote(id, { lock: null });
      setUnlockedIds((prev) => {
        if (!prev.has(id)) return prev;
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      showToast("Lock removed.");
      return null;
    },
    [patchNote, showToast],
  );

  const requestRemoveLock = useCallback(
    (id: string) => {
      if (lockedIdSet.has(id)) openLockDialog(id, "remove");
      else void removeNoteLock(id, null);
    },
    [lockedIdSet, openLockDialog, removeNoteLock],
  );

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
      const mod = event.metaKey || event.ctrlKey;
      const key = event.key.toLowerCase();
      // Sticky notes open from anywhere, even over another surface.
      if (event.altKey && !mod && key === "s") {
        event.preventDefault();
        toggleSticky();
        return;
      }
      if (searchOpen || captureOpen || settingsOpen || vaultOpen || reviewOpen || stickyOpen) return;

      if (mod && !event.shiftKey && (key === "," || event.code === "Comma")) {
        event.preventDefault();
        openSettings();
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
      if (mod && event.shiftKey && key === "e") {
        event.preventDefault();
        openReview();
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
  }, [
    searchOpen,
    captureOpen,
    settingsOpen,
    vaultOpen,
    reviewOpen,
    activeNote,
    focusMode,
    saveNow,
    toggleFocus,
    openSettings,
    createNote,
    openReview,
    stickyOpen,
    toggleSticky,
  ]);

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
      id: "sticky",
      label: "Sticky notes",
      hint: "Alt+S",
      dot: stickyNotes.length > 0,
      run: openSticky,
    },
    {
      id: "focus",
      label: focusMode ? "Exit focus mode" : "Focus mode (distraction-free)",
      hint: "Ctrl+Shift+F",
      run: toggleFocus,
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
      label: aiOpen ? "Hide AI helper" : "Show AI helper",
      run: () => setAiOpen((value) => !value),
    },
    { id: "graph", label: "Open graph view", run: openGraph },
    {
      id: "review",
      label: "End of day review",
      hint: "Ctrl+Shift+E",
      run: openReview,
    },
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
    if (!activeNote.lock) {
      commands.push({
        id: "lock",
        label: "Lock current note…",
        run: () => openLockDialog(activeNote.id, "set"),
      });
    } else if (lockedIdSet.has(activeNote.id)) {
      commands.push(
        {
          id: "unlock",
          label: "Unlock current note",
          run: () => openLockDialog(activeNote.id, "unlock"),
        },
        {
          id: "remove-lock",
          label: "Remove lock from current note…",
          run: () => openLockDialog(activeNote.id, "remove"),
        },
      );
    } else {
      commands.push(
        {
          id: "lock-now",
          label: "Lock current note now",
          run: () => lockNoteNow(activeNote.id),
        },
        {
          id: "remove-lock",
          label: "Remove lock from current note",
          run: () => void removeNoteLock(activeNote.id, null),
        },
      );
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
        run: () => {
          if (lockedIdSet.has(activeNote.id)) {
            showToast("Unlock the note first.");
            return;
          }
          requestAnimationFrame(() => {
            const element = document.getElementById("folio-title-input");
            if (element instanceof HTMLInputElement) {
              element.focus();
              element.select();
            }
          });
        },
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
          if (lockedIdSet.has(activeNote.id)) {
            showToast("Unlock the note first.");
            return;
          }
          void copyText(noteToMarkdown(activeNote)).then((ok) =>
            showToast(ok ? "Markdown copied." : "Could not copy. Use Export instead."),
          );
        },
      },
      {
        id: "export",
        label: "Export current note as Markdown file",
        run: () => {
          if (lockedIdSet.has(activeNote.id)) {
            showToast("Unlock the note first.");
            return;
          }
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
      id: "backup-now",
      label: "Back up now",
      run: () => void runBackup(),
    },
    {
      id: "restore-backup",
      label: "Restore a backup…",
      run: () => openSettings("backups"),
    },
    {
      id: "settings",
      label: "Open settings",
      hint: "Ctrl+,",
      run: () => openSettings(),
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

  const lockTarget = lockDialog ? (notes.find((note) => note.id === lockDialog.id) ?? null) : null;

  const editorNode = activeNote ? (
    <Editor
      key={activeNote.id}
      note={activeNote}
      notes={uiNotes}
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
      locked={lockedIdSet.has(activeNote.id)}
      onUnlock={() => openLockDialog(activeNote.id, "unlock")}
      onRemoveLock={() => openLockDialog(activeNote.id, "remove")}
      onToggleArchive={() => toggleArchive(activeNote.id)}
      onTrash={() => trashNote(activeNote.id)}
      onPrint={printNote}
    />
  ) : null;

  const noticeBanner = notice ? (
    <div role="alert" className="f-notice">
      <span className="truncate">{notice}</span>
      <button type="button" onClick={() => setNotice(null)}>
        Dismiss
      </button>
    </div>
  ) : null;

  return (
    <>
      {inFocus ? (
        <div className="f-focus f-focus-in">
          <div className="f-ambient" aria-hidden="true" />
          {noticeBanner}
          <div className="f-focus-main">
            {editorNode}
            <button
              type="button"
              onClick={() => setFocusMode(false)}
              title="Exit focus mode (Esc)"
              className="f-focus-exit"
            >
              Focus mode · Esc
            </button>
          </div>
        </div>
      ) : (
        <div className="f-shell">
          <div className="f-ambient" aria-hidden="true" />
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
            onSettings={() => openSettings()}
          />

          <div
            className="f-left"
            data-open={explorerOpen}
            aria-hidden={explorerHidden || undefined}
            inert={explorerHidden}
          >
            <Explorer
              notes={uiNotes}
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
              lockedIds={lockedIdSet}
              onLockNote={(id) => openLockDialog(id, "set")}
              onUnlockNote={(id) => openLockDialog(id, "unlock")}
              onLockNow={lockNoteNow}
              onRemoveLock={requestRemoveLock}
            />
          </div>

          <div className="f-main">
            <TabBar
              tabs={tabViews}
              activeKey={activeKey}
              onSelect={setActiveKey}
              onClose={closeTab}
            />

            {noticeBanner}

            <div className="f-stage">
              <main className="f-main-pane">
                {activeKey === GRAPH_KEY ? (
                  <GraphView
                    notes={uiNotes}
                    activeNoteId={activeNote?.id}
                    onOpenNote={openNote}
                    onOpenTitle={openByTitle}
                  />
                ) : activeNote ? (
                  editorNode
                ) : (
                  <div className="f-empty-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/brand/folio/folio-mark.svg"
                      alt=""
                      width={40}
                      height={40}
                      draggable={false}
                      className="f-empty-logo select-none"
                    />
                    <p className="f-empty-title !mt-1">
                      {notes.length === 0 ? "Your vault is empty." : "No note is open."}
                    </p>
                    <p className="f-empty-copy max-w-[300px]">
                      {notes.length === 0
                        ? "Create your first note to begin. Ctrl+K searches notes and creates new ones."
                        : "Pick a file from the explorer, or press Ctrl+K to search."}
                    </p>
                    <div className="f-empty-actions">
                      <button
                        type="button"
                        onClick={() => void createNote("note")}
                        className="f-btn f-btn-sm f-btn-primary"
                      >
                        New note
                      </button>
                      <button
                        type="button"
                        onClick={openGraph}
                        className="f-btn f-btn-sm"
                      >
                        Graph view
                      </button>
                    </div>
                  </div>
                )}
              </main>

              <div
                className="f-right"
                data-open={aiOpen}
                aria-hidden={aiHidden || undefined}
                inert={aiHidden}
              >
                <AIBuddy
                  notes={activeNotes}
                  activeNote={activeNote}
                  lockedIds={lockedIdSet}
                  activeLocked={Boolean(activeNote && lockedIdSet.has(activeNote.id))}
                  open={aiOpen}
                  onClose={() => setAiOpen(false)}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {toast ? (
        <div className="f-toast-wrap">
          <div
            role="status"
            aria-live="polite"
            data-state={toastClosing ? "closing" : "open"}
            className="f-toast"
          >
            {toast}
          </div>
        </div>
      ) : null}

      {searchMounted ? (
        <QuickSearch
          notes={activeNotes}
          lockedIds={lockedIdSet}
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
          tone={tone}
          reviewLog={reviewLogOn}
          onReviewLog={changeReviewLog}
          templates={templates}
          focusSection={settingsSection}
          settingsSnapshot={readSavedSettings()}
          onStyle={(next) => changeAppearance({ style: next })}
          onMode={(next) => changeAppearance({ mode: next })}
          onTone={(next) => changeAppearance({ tone: next })}
          onTemplatesChange={changeTemplates}
          onNotice={showToast}
          onRestored={(settings) => void handleRestored(settings)}
          onClose={() => {
            setSettingsOpen(false);
            setSettingsSection(null);
          }}
        />
      ) : null}

      {reviewMounted ? (
        <ReviewDialog
          closing={!reviewOpen}
          notes={activeNotes}
          lockedIds={lockedIdSet}
          entries={reviewEntries}
          onClose={() => setReviewOpen(false)}
          onOpenNote={openNote}
          onToggleTask={toggleReviewTask}
          onMoveTomorrow={moveReviewTaskTomorrow}
        />
      ) : null}

      {lockDialog && lockTarget ? (
        <LockDialog
          intent={lockDialog.intent}
          noteTitle={lockTarget.title}
          onClose={() => setLockDialog(null)}
          onSet={(passcode) => setNoteLock(lockTarget.id, passcode)}
          onUnlock={(passcode) => unlockNote(lockTarget.id, passcode)}
          onRemove={(passcode) => removeNoteLock(lockTarget.id, passcode)}
        />
      ) : null}

      {activeNote && !lockedIdSet.has(activeNote.id) ? (
        <PrintSheet note={activeNote} notes={notes} />
      ) : null}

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

      {stickyMounted && stickyActiveId ? (
        <StickyNotes
          closing={!stickyOpen}
          notes={stickyNotes}
          activeId={stickyActiveId}
          onSelect={selectSticky}
          onAdd={addSticky}
          onDelete={deleteSticky}
          onChange={changeSticky}
          onClose={closeSticky}
        />
      ) : null}

      {showSplash ? <LoadingScreen state="ready" /> : null}
    </>
  );
}
