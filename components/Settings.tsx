"use client";

import { useEffect, useRef, useState } from "react";
import type { NoteTemplate } from "@/lib/templates";
import type { FolioMode, FolioStyle, NoteType } from "@/lib/types";
import { CheckIcon, ChecklistIcon, CloseIcon, NoteIcon, SettingsIcon } from "./icons";
import CommandsDialog from "./CommandsDialog";

type Props = {
  closing?: boolean;
  style: FolioStyle;
  mode: FolioMode;
  minimal: boolean;
  templates: NoteTemplate[];
  onStyle: (style: FolioStyle) => void;
  onMode: (mode: FolioMode) => void;
  onMinimal: () => void;
  onTemplatesChange: (templates: NoteTemplate[]) => void;
  onClose: () => void;
};

const STYLES: { id: FolioStyle; name: string; description: string }[] = [
  { id: "default", name: "Default", description: "Matte and flat." },
  { id: "glass", name: "Glass", description: "Frosted with soft blur." },
];

const MODES: { id: FolioMode; name: string; description: string }[] = [
  { id: "dark", name: "Dark", description: "Deep and quiet." },
  { id: "light", name: "Light", description: "Clean and bright." },
];

const NEW_TEMPLATE = "__new__";

/** Small swatch that shows one of the four looks: Default/Glass x Dark/Light. */
function LookPreview({ style, mode }: { style: FolioStyle; mode: FolioMode }) {
  if (style === "default" && mode === "light") {
    return (
      <span
        aria-hidden="true"
        className="relative block h-[58px] overflow-hidden rounded-[3px] border border-[#e4e4e7] bg-[#fafafa]"
      >
        <span className="absolute inset-y-0 left-0 w-[26%] border-r border-[#e4e4e7] bg-[#f3f3f4]" />
        <span className="absolute inset-y-0 left-[26%] right-0 bg-[#ffffff]" />
        <span className="absolute left-[34%] top-[15px] h-[3px] w-[30%] rounded-full bg-[#7c3aed]" />
        <span className="absolute left-[34%] top-[25px] h-[2px] w-[46%] rounded-full bg-[#a1a1aa]" />
        <span className="absolute left-[34%] top-[32px] h-[2px] w-[36%] rounded-full bg-[#d4d4d8]" />
      </span>
    );
  }

  if (style === "default") {
    return (
      <span
        aria-hidden="true"
        className="relative block h-[58px] overflow-hidden rounded-[3px] border border-[#2a2a2a] bg-[#181818]"
      >
        <span className="absolute inset-y-0 left-0 w-[26%] border-r border-[#2a2a2a] bg-[#181818]" />
        <span className="absolute inset-y-0 left-[26%] right-0 bg-[#1e1e1e]" />
        <span className="absolute left-[34%] top-[15px] h-[3px] w-[30%] rounded-full bg-[#7c3aed]" />
        <span className="absolute left-[34%] top-[25px] h-[2px] w-[46%] rounded-full bg-[#4a4a52]" />
        <span className="absolute left-[34%] top-[32px] h-[2px] w-[36%] rounded-full bg-[#34343b]" />
      </span>
    );
  }

  if (mode === "light") {
    return (
      <span
        aria-hidden="true"
        className="relative block h-[58px] overflow-hidden rounded-[3px] border border-[#d5dae0] bg-[linear-gradient(155deg,#f6f7f9_0%,#e9edf1_55%,#dfe4ea_100%)]"
      >
        <span className="absolute -left-3 -top-5 h-12 w-16 rounded-full bg-white/80 blur-[10px]" />
        <span className="absolute inset-1.5 rounded-[10px] border border-white/80 bg-white/55 shadow-[0_4px_10px_rgba(24,24,27,0.10)]" />
        <span className="absolute bottom-3 left-3 top-3 w-[18px] rounded-[7px] border border-white/85 bg-white/70" />
        <span className="absolute left-[44%] top-[38%] h-[3px] w-[34%] rounded-full bg-[#7c3aed]" />
        <span className="absolute left-[44%] top-[54%] h-[2px] w-[24%] rounded-full bg-[#71717a]" />
      </span>
    );
  }

  return (
    <span
      aria-hidden="true"
      className="relative block h-[58px] overflow-hidden rounded-[3px] border border-white/20 bg-[linear-gradient(155deg,#191919_0%,#0e0e0e_55%,#080808_100%)]"
    >
      <span className="absolute -left-3 -top-5 h-12 w-16 rounded-full bg-white/[0.08] blur-[10px]" />
      <span className="absolute inset-1.5 rounded-[10px] border border-white/20 bg-white/[0.07]" />
      <span className="absolute bottom-3 left-3 top-3 w-[18px] rounded-[7px] border border-white/25 bg-white/[0.16]" />
      <span className="absolute left-[44%] top-[38%] h-[3px] w-[34%] rounded-full bg-white/70" />
      <span className="absolute left-[44%] top-[54%] h-[2px] w-[24%] rounded-full bg-white/30" />
    </span>
  );
}

type OptionProps = {
  radioName: string;
  value: string;
  selected: boolean;
  onChange: () => void;
  preview: React.ReactNode;
  name: string;
  description: string;
};

function OptionCard({ radioName, value, selected, onChange, preview, name, description }: OptionProps) {
  return (
    <label className="block cursor-default">
      <input
        type="radio"
        name={radioName}
        value={value}
        checked={selected}
        onChange={onChange}
        className="peer sr-only"
      />
      <span
        data-selected={selected}
        className={`folio-theme-card relative block rounded-[5px] border p-2 text-left transition-colors duration-150 ease-folio peer-checked:border-[#a78bfa]/70 peer-checked:bg-folio-soft peer-focus-visible:outline peer-focus-visible:outline-[1.5px] peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#a78bfa] ${
          selected
            ? "border-[#a78bfa]/70 bg-folio-soft"
            : "border-ink-800 bg-transparent hover:bg-folio-hover"
        }`}
      >
        {preview}
        <span className="mt-2.5 block text-[12px] font-medium text-ink-100">{name}</span>
        <span className="mt-1 block text-[11px] leading-relaxed text-ink-500">{description}</span>
        {selected ? (
          <span
            aria-hidden="true"
            className="folio-check-badge absolute right-2.5 top-2.5 grid h-4 w-4 place-items-center rounded-full bg-[#a78bfa] text-[#181818]"
          >
            <CheckIcon size={10} />
          </span>
        ) : null}
      </span>
    </label>
  );
}

export default function Settings({
  closing = false,
  style,
  mode,
  minimal,
  templates,
  onStyle,
  onMode,
  onMinimal,
  onTemplatesChange,
  onClose,
}: Props) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const [controlsOpen, setControlsOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState("");
  const [draftType, setDraftType] = useState<NoteType>("note");
  const [draftContent, setDraftContent] = useState("");

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    return () => {
      if (previous && previous.isConnected) previous.focus();
    };
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || closing) return;
      // The commands and controls dialog handles its own Esc key.
      if (controlsOpen) return;
      if (editingId !== null) {
        event.preventDefault();
        event.stopPropagation();
        setEditingId(null);
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [closing, controlsOpen, editingId, onClose]);

  // Keep Tab inside the dialog while it is open.
  const keepFocusInside = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Tab") return;
    const root = dialogRef.current;
    if (!root) return;
    const nodes = Array.from(
      root.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input[type="radio"]:checked, input:not([type="radio"]):not([disabled]), textarea:not([disabled]), select:not([disabled])',
      ),
    );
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

  const startNewTemplate = () => {
    setEditingId(NEW_TEMPLATE);
    setDraftName("");
    setDraftType("note");
    setDraftContent("");
  };

  const startEditTemplate = (template: NoteTemplate) => {
    setEditingId(template.id);
    setDraftName(template.name);
    setDraftType(template.type);
    setDraftContent(template.content);
  };

  const saveTemplate = () => {
    const name = draftName.trim().slice(0, 80);
    if (!name) return;
    const content = draftContent.slice(0, 20000);
    if (editingId === NEW_TEMPLATE) {
      const id = `custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      onTemplatesChange([...templates, { id, name, type: draftType, content }]);
    } else if (editingId) {
      onTemplatesChange(
        templates.map((template) =>
          template.id === editingId ? { ...template, name, type: draftType, content } : template,
        ),
      );
    }
    setEditingId(null);
  };

  const deleteTemplate = (template: NoteTemplate) => {
    onTemplatesChange(templates.filter((item) => item.id !== template.id));
    if (editingId === template.id) setEditingId(null);
  };

  return (
    <div
      data-state={closing ? "closing" : "open"}
      className="folio-overlay fixed inset-0 z-50 flex items-start justify-center bg-black/45 px-4 pt-[10vh]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !closing) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="folio-settings-title"
        onKeyDown={keepFocusInside}
        className="folio-settings folio-dialog folio-glass flex max-h-[84vh] w-full max-w-[420px] flex-col overflow-hidden rounded-[6px] border border-ink-800 bg-ink-900 shadow-[0_20px_60px_rgba(0,0,0,0.55)]"
      >
        <header className="flex h-11 shrink-0 items-center justify-between border-b border-folio-line pl-4 pr-2">
          <div className="flex items-center gap-2">
            <SettingsIcon size={14} className="text-ink-500" />
            <h2 id="folio-settings-title" className="text-[12.5px] font-medium text-ink-100">
              Settings
            </h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            aria-label="Close settings"
            title="Close settings (Esc)"
            onClick={() => {
              if (!closing) onClose();
            }}
            className="folio-press grid h-7 w-7 place-items-center rounded-[3px] text-ink-500 transition-colors hover:bg-folio-hover hover:text-ink-200"
          >
            <CloseIcon size={14} />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
          <fieldset>
            <legend className="mb-1 text-[10.5px] font-medium uppercase tracking-[0.12em] text-ink-500">
              Appearance
            </legend>
            <p className="mb-3 text-[11.5px] leading-relaxed text-ink-500">
              Choose a style and a mode. The change applies at once and is saved on this computer.
            </p>

            <fieldset>
              <legend className="mb-2 text-[10.5px] font-medium uppercase tracking-[0.12em] text-ink-500">
                Style
              </legend>
              <div className="folio-theme-grid grid grid-cols-2 gap-2.5">
                {STYLES.map((entry) => (
                  <OptionCard
                    key={entry.id}
                    radioName="folio-style"
                    value={entry.id}
                    selected={style === entry.id}
                    onChange={() => onStyle(entry.id)}
                    preview={<LookPreview style={entry.id} mode={mode} />}
                    name={entry.name}
                    description={entry.description}
                  />
                ))}
              </div>
            </fieldset>

            <fieldset className="mt-4">
              <legend className="mb-2 text-[10.5px] font-medium uppercase tracking-[0.12em] text-ink-500">
                Mode
              </legend>
              <div className="folio-theme-grid grid grid-cols-2 gap-2.5">
                {MODES.map((entry) => (
                  <OptionCard
                    key={entry.id}
                    radioName="folio-mode"
                    value={entry.id}
                    selected={mode === entry.id}
                    onChange={() => onMode(entry.id)}
                    preview={<LookPreview style={style} mode={entry.id} />}
                    name={entry.name}
                    description={entry.description}
                  />
                ))}
              </div>
            </fieldset>

            <div className="mt-4 flex items-start justify-between gap-3 rounded-[4px] border border-ink-800 px-2.5 py-2">
              <span className="min-w-0">
                <span className="block text-[12px] text-ink-300">Minimal mode</span>
                <span className="block text-[11px] leading-relaxed text-ink-500">
                  Hide panels, headers and extra controls. Toggle with Ctrl+Shift+M, the
                  command palette or this switch.
                </span>
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={minimal}
                aria-label="Minimal mode"
                onClick={onMinimal}
                className={`folio-press relative mt-0.5 h-5 w-9 shrink-0 rounded-full border transition-colors ${
                  minimal
                    ? "border-[#a78bfa]/70 bg-[#a78bfa]"
                    : "border-ink-800 bg-folio-sunken"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`absolute top-1/2 block h-3.5 w-3.5 -translate-y-1/2 rounded-full transition-transform duration-150 ease-folio ${
                    minimal
                      ? "translate-x-[18px] bg-[#181818]"
                      : "translate-x-[2px] bg-ink-400"
                  }`}
                />
              </button>
            </div>
          </fieldset>

          <section className="mt-5 border-t border-folio-line pt-4">
            <div className="mb-1 flex items-center justify-between">
              <h3 className="text-[10.5px] font-medium uppercase tracking-[0.12em] text-ink-500">
                Templates
              </h3>
              {editingId === null ? (
                <button
                  type="button"
                  onClick={startNewTemplate}
                  className="folio-press rounded-[3px] px-1.5 py-[2px] text-[10.5px] text-ink-500 transition-colors hover:bg-folio-hover hover:text-ink-200"
                >
                  New template
                </button>
              ) : null}
            </div>
            <p className="mb-2.5 text-[11.5px] leading-relaxed text-ink-500">
              Use a template from the command palette or quick capture.
            </p>

            {editingId !== null ? (
              <div className="rounded-[4px] border border-ink-800 p-2.5">
                <label className="block text-[10.5px] font-medium uppercase tracking-[0.1em] text-ink-500">
                  Name
                  <input
                    value={draftName}
                    onChange={(event) => setDraftName(event.target.value)}
                    maxLength={80}
                    placeholder="Template name"
                    spellCheck={false}
                    className="mt-1 block w-full rounded-[3px] border border-ink-800 bg-folio-sunken px-2 py-1.5 text-[12px] font-normal normal-case tracking-normal text-ink-200 outline-none placeholder:text-ink-600 focus:border-[#a78bfa]"
                  />
                </label>

                <div className="mt-2.5 flex items-center gap-2">
                  <span className="text-[10.5px] font-medium uppercase tracking-[0.1em] text-ink-500">
                    Type
                  </span>
                  <div className="flex items-center gap-1" role="group" aria-label="Template type">
                    {(["note", "todo"] as NoteType[]).map((entry) => (
                      <button
                        key={entry}
                        type="button"
                        aria-pressed={draftType === entry}
                        onClick={() => setDraftType(entry)}
                        className={`folio-press rounded-[3px] px-2 py-[3px] text-[11px] transition-colors ${
                          draftType === entry
                            ? "bg-folio-strong text-ink-100"
                            : "text-ink-500 hover:bg-folio-hover hover:text-ink-300"
                        }`}
                      >
                        {entry === "note" ? "Note" : "Todo list"}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="mt-2.5 block text-[10.5px] font-medium uppercase tracking-[0.1em] text-ink-500">
                  Starting text
                  <textarea
                    value={draftContent}
                    onChange={(event) => setDraftContent(event.target.value)}
                    rows={7}
                    placeholder="Markdown for the new note…"
                    spellCheck={false}
                    className="mt-1 block w-full resize-y rounded-[3px] border border-ink-800 bg-folio-sunken px-2 py-1.5 font-mono text-[11.5px] font-normal normal-case leading-relaxed tracking-normal text-ink-300 outline-none placeholder:text-ink-600 focus:border-[#a78bfa]"
                  />
                </label>

                <div className="mt-2.5 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingId(null)}
                    className="folio-press rounded-[3px] px-2 py-[4px] text-[11.5px] text-ink-500 transition-colors hover:bg-folio-hover hover:text-ink-200"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={!draftName.trim()}
                    onClick={saveTemplate}
                    className="folio-primary-pill folio-press rounded-[3px] bg-folio-raise px-2.5 py-[4px] text-[11.5px] text-ink-200 hover:bg-ink-800 disabled:opacity-40 disabled:hover:bg-folio-raise"
                  >
                    Save template
                  </button>
                </div>
              </div>
            ) : (
              <ul className="flex flex-col gap-[1px]">
                {templates.map((template) => (
                  <li
                    key={template.id}
                    className="flex items-center gap-2 rounded-[3px] px-1.5 py-[5px] transition-colors hover:bg-folio-hover"
                  >
                    {template.type === "todo" ? (
                      <ChecklistIcon size={13} className="shrink-0 text-ink-600" />
                    ) : (
                      <NoteIcon size={13} className="shrink-0 text-ink-600" />
                    )}
                    <span className="min-w-0 flex-1 truncate text-[12px] text-ink-300">
                      {template.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => startEditTemplate(template)}
                      className="folio-press rounded-[3px] px-1.5 py-[2px] text-[10.5px] text-ink-500 transition-colors hover:bg-folio-hover2 hover:text-ink-200"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete template ${template.name}`}
                      onClick={() => deleteTemplate(template)}
                      className="folio-press rounded-[3px] px-1.5 py-[2px] text-[10.5px] text-ink-600 transition-colors hover:bg-folio-hover2 hover:text-ink-200"
                    >
                      Delete
                    </button>
                  </li>
                ))}
                {templates.length === 0 ? (
                  <li className="px-1.5 py-1 text-[11.5px] text-ink-600">
                    No templates. Add one to start notes faster.
                  </li>
                ) : null}
              </ul>
            )}
          </section>

          <section className="mt-5 border-t border-folio-line pt-4">
            <button
              type="button"
              onClick={() => setControlsOpen(true)}
              className="folio-press flex w-full items-center justify-between gap-3 rounded-[4px] border border-ink-800 px-2.5 py-2 text-left transition-colors hover:bg-folio-hover"
            >
              <span>
                <span className="block text-[12px] text-ink-300">Commands and controls</span>
                <span className="block text-[11px] text-ink-500">
                  See every shortcut and command.
                </span>
              </span>
              <span aria-hidden="true" className="shrink-0 text-[11px] text-ink-600">
                View
              </span>
            </button>
          </section>
        </div>

        <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-folio-line px-4 py-2 text-[10.5px] text-ink-600">
          <span>Ctrl+, opens settings</span>
          <span>Esc closes</span>
        </footer>
      </div>
      {controlsOpen ? <CommandsDialog onClose={() => setControlsOpen(false)} /> : null}
    </div>
  );
}
