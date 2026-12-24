"use client";

import { useEffect, useRef } from "react";
import { CloseIcon, CommandIcon } from "./icons";

type Control = {
  label: string;
  /** Keyboard shortcut, shown as a key cap. */
  keys?: string;
  /** Quiet tag for controls that are a command or a gesture instead of a key. */
  tag?: string;
};

type ControlGroup = {
  title: string;
  controls: Control[];
};

const COMMAND = "Command";

const GROUPS: ControlGroup[] = [
  {
    title: "General",
    controls: [
      { label: "Command palette", keys: "Ctrl+Shift+P" },
      { label: "Open Settings", keys: "Ctrl+," },
      { label: "Save now", keys: "Ctrl+S" },
      { label: "Focus mode", keys: "Ctrl+Shift+F" },
      { label: "End of day review", keys: "Ctrl+Shift+E" },
      { label: "Sticky notes", keys: "Alt+S" },
      { label: "Leave focus mode", keys: "Esc" },
      { label: "Close a dialog or menu", keys: "Esc" },
      { label: "Increase text size", tag: COMMAND },
      { label: "Decrease text size", tag: COMMAND },
      { label: "Back up now", tag: COMMAND },
      { label: "Restore a backup", tag: "Command or Settings" },
    ],
  },
  {
    title: "Search and navigation",
    controls: [
      { label: "Search notes", keys: "Ctrl+K / Ctrl+P" },
      { label: "Run a command from search", keys: ">" },
      { label: "Move through the list", keys: "↑ / ↓" },
      { label: "Open the selected result", keys: "Enter" },
      { label: "Show or hide the file explorer", keys: "Ctrl+\\" },
      { label: "Switch tabs in the tab bar", keys: "← / →" },
      { label: "Close the focused tab", keys: "Delete" },
      { label: "Open graph view", tag: COMMAND },
      { label: "Open Archive", tag: COMMAND },
      { label: "Open Trash", tag: COMMAND },
    ],
  },
  {
    title: "Notes",
    controls: [
      { label: "New note", keys: "Alt+N" },
      { label: "New todo list", tag: COMMAND },
      { label: "New from template", tag: COMMAND },
      { label: "Quick capture to Inbox", keys: "Alt+C" },
      { label: "Save the captured thought", keys: "Enter" },
      { label: "Rename the current note", keys: "F2" },
      { label: "Pin or unpin the current note", tag: COMMAND },
      { label: "Lock a note with a passcode", tag: "Note menu or Command" },
      { label: "Unlock a locked note", tag: "Note menu or Command" },
      { label: "Remove a note lock (local reset)", tag: "Note menu or Command" },
      { label: "Archive or unarchive the current note", tag: COMMAND },
      { label: "Delete the current note (move to Trash)", tag: COMMAND },
      { label: "Restore a note", tag: "Archive and Trash" },
      { label: "Delete forever", tag: "In Trash" },
    ],
  },
  {
    title: "Editing",
    controls: [
      { label: "Switch between Reading and Editing", keys: "Ctrl+E" },
      { label: "Typewriter scrolling on or off", tag: COMMAND },
      { label: "Copy the current note as Markdown", tag: COMMAND },
      { label: "Export the current note as a Markdown file", tag: COMMAND },
      { label: "Print or save the current note as PDF", tag: COMMAND },
      { label: "Attach a file", tag: "Paste or drop" },
      { label: "Remove an attachment", tag: "Remove button" },
      { label: "Add a task", keys: "Enter" },
      { label: "Add a tag", keys: "Enter / ," },
    ],
  },
  {
    title: "AI helper",
    controls: [
      { label: "Show or hide AI helper", tag: COMMAND },
      { label: "Send a message", keys: "Enter" },
    ],
  },
];

type Props = {
  onClose: () => void;
};

/** Read-only list of every shortcut and command. Opens from Settings only. */
export default function CommandsDialog({ onClose }: Props) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    return () => {
      if (previous && previous.isConnected) previous.focus();
    };
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const keepFocusInside = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Tab") return;
    const root = dialogRef.current;
    if (!root) return;
    const nodes = Array.from(root.querySelectorAll<HTMLElement>("button:not([disabled])"));
    if (nodes.length === 0) return;
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <div
      data-state="open"
      className="f-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="folio-controls-title"
        onKeyDown={keepFocusInside}
        className="f-dialog f-commands flex max-h-[82vh] flex-col"
      >
        <header className="f-dialog-head">
          <h2 id="folio-controls-title" className="f-dialog-title">
            <CommandIcon size={16} />
            Commands and controls
          </h2>
          <button
            ref={closeRef}
            type="button"
            aria-label="Close commands and controls"
            title="Close (Esc)"
            onClick={onClose}
            className="f-icon-btn"
          >
            <CloseIcon size={15} />
          </button>
        </header>

        <p className="f-dialog-copy">
          Every shortcut and command in Folio. Commands run from the command palette.
        </p>

        <div className="f-commands-body">
          {GROUPS.map((group) => (
            <section key={group.title} className="f-command-group">
              <h3 className="f-eyebrow">{group.title}</h3>
              <ul>
                {group.controls.map((control) => (
                  <li key={control.label} className="f-command-row">
                    <span className="f-command-label">{control.label}</span>
                    {control.keys ? (
                      <kbd className="f-kbd">{control.keys}</kbd>
                    ) : control.tag ? (
                      <span className="f-command-tag">{control.tag}</span>
                    ) : null}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <footer className="f-dialog-foot">
          <span>Use Cmd instead of Ctrl on macOS</span>
          <span>Esc closes</span>
        </footer>
      </div>
    </div>
  );
}
