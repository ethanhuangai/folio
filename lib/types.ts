export type NoteType = "note" | "todo";

export type Task = {
  id: string;
  text: string;
  done: boolean;
};

export type Attachment = {
  /** Stored file name inside data/attachments. */
  file: string;
  /** Original file name. */
  name: string;
  mime: string;
  size: number;
  created: string;
};

export type NoteLock = {
  /** Hex salt for the passcode hash. */
  salt: string;
  /** Hex PBKDF2-SHA256 hash of the passcode. */
  hash: string;
  iterations: number;
};

export type Note = {
  id: string;
  title: string;
  type: NoteType;
  content: string;
  tasks: Task[];
  tags: string[];
  pinned: boolean;
  attachments: Attachment[];
  archived: boolean;
  /** Set when the note is in Trash. Empty for every other note. */
  trashedAt: string | null;
  /** Present when the note has a local passcode lock. */
  lock?: NoteLock | null;
  created: string;
  updated: string;
};

export type Workspace = {
  notes: Note[];
};

export type AiRole = "user" | "assistant" | "error";

export type AiMessage = {
  id: string;
  role: AiRole;
  text: string;
};

export type SaveState = "idle" | "saving" | "saved" | "error";

export type SortMode = "updated" | "created" | "title";

export type StickyMode = "text" | "tasks";

export type StickyNote = {
  id: string;
  mode: StickyMode;
  text: string;
  tasks: Task[];
  created: string;
  updated: string;
};

export type FolioStyle = "default" | "glass";

export type FolioMode = "dark" | "light";

export type FolioTone = "default" | "green" | "amber" | "rose" | "neutral";
