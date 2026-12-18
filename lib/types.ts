export type NoteType = "note" | "todo";

export type Task = {
  id: string;
  text: string;
  done: boolean;
};

export type Note = {
  id: string;
  title: string;
  type: NoteType;
  content: string;
  tasks: Task[];
  tags: string[];
  pinned: boolean;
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

export type FolioStyle = "default" | "glass";

export type FolioMode = "dark" | "light";
