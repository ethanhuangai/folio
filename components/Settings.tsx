"use client";

import { useEffect, useRef, useState } from "react";
import type { NoteTemplate } from "@/lib/templates";
import type { FolioMode, FolioStyle, FolioTone, NoteType } from "@/lib/types";
import {
  CheckIcon,
  ChecklistIcon,
  ChevronIcon,
  CloseIcon,
  CommandIcon,
  NoteIcon,
  RestoreIcon,
  SettingsIcon,
} from "./icons";
import BackupsPanel from "./BackupsPanel";
import CommandsDialog from "./CommandsDialog";

type Props = {
  closing?: boolean;
  style: FolioStyle;
  mode: FolioMode;
  tone: FolioTone;
  reviewLog: boolean;
  templates: NoteTemplate[];
  focusSection?: "backups" | null;
  settingsSnapshot: Record<string, string>;
  onStyle: (style: FolioStyle) => void;
  onMode: (mode: FolioMode) => void;
  onTone: (tone: FolioTone) => void;
  onReviewLog: (on: boolean) => void;
  onTemplatesChange: (templates: NoteTemplate[]) => void;
  onNotice: (message: string) => void;
  onRestored: (settings: Record<string, string> | null) => void;
  onClose: () => void;
};

type SettingsSection = "appearance" | "templates" | "backups";

const STYLES: { id: FolioStyle; name: string; description: string }[] = [
  { id: "default", name: "Default", description: "Matte panes, one writing sheet." },
  { id: "glass", name: "Glass", description: "Frosted glass over a soft color field." },
];

const MODES: { id: FolioMode; name: string; description: string }[] = [
  { id: "dark", name: "Dark", description: "Dark background with light text." },
  { id: "light", name: "Light", description: "Light background with dark text." },
];

const TONES: { id: FolioTone; name: string; swatch: string }[] = [
  { id: "default", name: "Default", swatch: "#5b7cfa" },
  { id: "green", name: "Green", swatch: "#3f8a6d" },
  { id: "amber", name: "Amber", swatch: "#c08a34" },
  { id: "rose", name: "Rose", swatch: "#b9544d" },
  { id: "neutral", name: "Neutral", swatch: "#7c8594" },
];

const NEW_TEMPLATE = "__new__";

/** Miniature of one look, drawn with the same tonal logic as the app. */
function LookPreview({ style, mode }: { style: FolioStyle; mode: FolioMode }) {
  return (
    <span className="f-look-preview" data-look={`${style}-${mode}`} aria-hidden="true">
      <span className="f-lp-ribbon">
        <span className="f-lp-dot is-top" />
        <span className="f-lp-dot" />
        <span className="f-lp-dot" />
      </span>
      <span className="f-lp-side">
        <span className="f-lp-mark" />
        <span className="f-lp-line" />
        <span className="f-lp-line is-short" />
      </span>
      <span className="f-lp-main">
        <span className="f-lp-line is-title" />
        <span className="f-lp-line" />
        <span className="f-lp-line is-short" />
        <span className="f-lp-line is-accent" />
      </span>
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

function OptionCard({
  radioName,
  value,
  selected,
  onChange,
  preview,
  name,
  description,
}: OptionProps) {
  const cardRef = useRef<HTMLSpanElement>(null);

  // Depth: the tile tilts a few degrees toward the pointer. Off for touch
  // and reduced motion, so the card stays still there.
  const tilt = (event: React.PointerEvent<HTMLLabelElement>) => {
    const card = cardRef.current;
    if (!card || event.pointerType === "touch") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const px = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width) * 2 - 1));
    const py = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height) * 2 - 1));
    card.style.setProperty("--tilt-y", `${(px * 2.6).toFixed(2)}deg`);
    card.style.setProperty("--tilt-x", `${(-py * 2.2).toFixed(2)}deg`);
  };

  const resetTilt = () => {
    const card = cardRef.current;
    if (!card) return;
    card.style.setProperty("--tilt-y", "0deg");
    card.style.setProperty("--tilt-x", "0deg");
  };

  return (
    <label className="f-look-option" onPointerMove={tilt} onPointerLeave={resetTilt}>
      <input
        type="radio"
        name={radioName}
        value={value}
        checked={selected}
        onChange={onChange}
        className="sr-only"
      />
      <span ref={cardRef} data-selected={selected} className="f-look-card">
        {preview}
        <span className="f-look-name">{name}</span>
        <span className="f-look-desc">{description}</span>
        {selected ? (
          <span aria-hidden="true" className="f-look-check">
            <CheckIcon size={11} />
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
  tone,
  reviewLog,
  templates,
  focusSection = null,
  settingsSnapshot,
  onStyle,
  onMode,
  onTone,
  onReviewLog,
  onTemplatesChange,
  onNotice,
  onRestored,
  onClose,
}: Props) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const tabListRef = useRef<HTMLDivElement>(null);
  const [pill, setPill] = useState<{ x: number; y: number; w: number; h: number } | null>(null);

  const [section, setSection] = useState<SettingsSection>(
    focusSection === "backups" ? "backups" : "appearance",
  );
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
    if (focusSection === "backups") setSection("backups");
  }, [focusSection]);

  // Track the active tab so one pill slides between them. The transition can
  // be retargeted mid-move, so fast clicks stay smooth.
  useEffect(() => {
    const list = tabListRef.current;
    if (!list) return;
    const measure = () => {
      const active = list.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]');
      if (!active) return;
      setPill({
        x: active.offsetLeft,
        y: active.offsetTop,
        w: active.offsetWidth,
        h: active.offsetHeight,
      });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [section]);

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

  const goToSection = (next: SettingsSection) => {
    setEditingId(null);
    setSection(next);
    requestAnimationFrame(() => {
      const active = dialogRef.current?.querySelector<HTMLElement>(
        `[data-section="${next}"]`,
      );
      active?.focus();
    });
  };

  return (
    <>
      <div
        data-state={closing ? "closing" : "open"}
        className="f-overlay"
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
          className="f-dialog f-settings"
        >
          <header className="f-dialog-head">
            <h2 id="folio-settings-title" className="f-dialog-title">
              <SettingsIcon size={16} />
              Settings
            </h2>
            <button
              ref={closeRef}
              type="button"
              aria-label="Close settings"
              title="Close settings (Esc)"
              onClick={() => {
                if (!closing) onClose();
              }}
              className="f-icon-btn"
            >
              <CloseIcon size={15} />
            </button>
          </header>

          <div className="f-settings-body">
            <nav aria-label="Settings sections" className="f-settings-nav">
              <div
                ref={tabListRef}
                role="tablist"
                aria-orientation="vertical"
                className="relative flex flex-col gap-0.5"
              >
                {pill ? (
                  <span
                    aria-hidden="true"
                    className="f-settings-pill"
                    style={{
                      transform: `translate(${pill.x}px, ${pill.y}px)`,
                      width: pill.w,
                      height: pill.h,
                    }}
                  />
                ) : null}
                <button
                  type="button"
                  role="tab"
                  id="settings-tab-appearance"
                  aria-controls="settings-panel-appearance"
                  aria-selected={section === "appearance"}
                  data-section="appearance"
                  onClick={() => goToSection("appearance")}
                  className="f-settings-tab"
                >
                  <SettingsIcon size={15} />
                  Appearance
                </button>
                <button
                  type="button"
                  role="tab"
                  id="settings-tab-templates"
                  aria-controls="settings-panel-templates"
                  aria-selected={section === "templates"}
                  data-section="templates"
                  onClick={() => goToSection("templates")}
                  className="f-settings-tab"
                >
                  <NoteIcon size={15} />
                  Templates
                </button>
                <button
                  type="button"
                  role="tab"
                  id="settings-tab-backups"
                  aria-controls="settings-panel-backups"
                  aria-selected={section === "backups"}
                  data-section="backups"
                  onClick={() => goToSection("backups")}
                  className="f-settings-tab"
                >
                  <RestoreIcon size={15} />
                  Backups
                </button>
              </div>

              <div className="f-settings-nav-spacer" />
              <div className="f-settings-nav-sep" />
              <button
                type="button"
                onClick={() => setControlsOpen(true)}
                className="f-settings-nav-link"
              >
                <span className="flex min-w-0 items-start gap-2">
                  <CommandIcon size={14} className="mt-0.5 shrink-0" />
                  <span>Commands and controls</span>
                </span>
                <ChevronIcon size={13} className="shrink-0" />
              </button>
            </nav>

            {section === "appearance" ? (
              <div
                role="tabpanel"
                id="settings-panel-appearance"
                aria-labelledby="settings-tab-appearance"
                className="f-settings-panel"
              >
                <h3 className="f-pane-title">Appearance</h3>
                <p className="f-pane-desc">
                  Choose a style, mode and tone. Changes apply at once and stay on this computer.
                </p>

                <fieldset>
                  <legend className="f-settings-label">Style</legend>
                  <div className="f-look-grid">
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

                <fieldset>
                  <legend className="f-settings-label">Mode</legend>
                  <div className="f-look-grid">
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

                <fieldset className="f-tone-fieldset">
                  <legend className="f-settings-label">Tone</legend>
                  <div className="f-tone-grid">
                    {TONES.map((entry) => (
                      <label key={entry.id} className="f-tone-option">
                        <input
                          type="radio"
                          name="folio-tone"
                          value={entry.id}
                          checked={tone === entry.id}
                          onChange={() => onTone(entry.id)}
                          className="sr-only"
                        />
                        <span data-selected={tone === entry.id} className="f-tone-card">
                          <span
                            aria-hidden="true"
                            className="f-tone-dot"
                            style={{ background: entry.swatch }}
                          />
                          <span className="f-tone-name">{entry.name}</span>
                          {tone === entry.id ? (
                            <span aria-hidden="true" className="f-tone-check">
                              <CheckIcon size={11} />
                            </span>
                          ) : null}
                        </span>
                      </label>
                    ))}
                  </div>
                </fieldset>

                <fieldset>
                  <legend className="f-settings-label">Review log</legend>
                  <div className="f-setting-row">
                    <span className="f-setting-copy">
                      <span className="f-setting-title">Keep a local task log</span>
                      <span className="f-setting-desc">
                        Records task changes for the end of day review. Stored only in
                        data/review-log.json on this computer.
                      </span>
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={reviewLog}
                      aria-label="Task review log"
                      onClick={() => onReviewLog(!reviewLog)}
                      className="f-switch"
                    >
                      <span aria-hidden="true" className="f-switch-knob" />
                    </button>
                  </div>
                </fieldset>
              </div>
            ) : null}

            {section === "templates" ? (
              <div
                role="tabpanel"
                id="settings-panel-templates"
                aria-labelledby="settings-tab-templates"
                className="f-settings-panel"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="f-pane-title">Templates</h3>
                    <p className="f-pane-desc">
                      Use a template from the command palette or quick capture.
                    </p>
                  </div>
                  {editingId === null ? (
                    <button
                      type="button"
                      onClick={startNewTemplate}
                      className="f-btn f-btn-sm shrink-0"
                    >
                      New template
                    </button>
                  ) : null}
                </div>

                {editingId !== null ? (
                  <div className="f-form mt-6">
                    <label className="f-field">
                      <span className="f-field-label">Name</span>
                      <input
                        value={draftName}
                        onChange={(event) => setDraftName(event.target.value)}
                        maxLength={80}
                        placeholder="Template name"
                        spellCheck={false}
                        className="f-input"
                      />
                    </label>

                    <div className="f-field">
                      <span className="f-field-label">Type</span>
                      <div className="f-seg self-start" role="group" aria-label="Template type">
                        {(["note", "todo"] as NoteType[]).map((entry) => (
                          <button
                            key={entry}
                            type="button"
                            aria-pressed={draftType === entry}
                            onClick={() => setDraftType(entry)}
                            className="f-seg-btn"
                          >
                            {entry === "note" ? "Note" : "Todo list"}
                          </button>
                        ))}
                      </div>
                    </div>

                    <label className="f-field">
                      <span className="f-field-label">Starting text</span>
                      <textarea
                        value={draftContent}
                        onChange={(event) => setDraftContent(event.target.value)}
                        rows={8}
                        placeholder="Markdown for the new note…"
                        spellCheck={false}
                        className="f-textarea font-mono text-[12px] leading-relaxed"
                      />
                    </label>

                    <div className="f-form-actions">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="f-btn f-btn-sm f-btn-quiet"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={!draftName.trim()}
                        onClick={saveTemplate}
                        className="f-btn f-btn-sm f-btn-primary"
                      >
                        Save template
                      </button>
                    </div>
                  </div>
                ) : (
                  <ul className="f-rows">
                    {templates.map((template) => (
                      <li key={template.id} className="f-list-row">
                        <span className="f-list-icon">
                          {template.type === "todo" ? (
                            <ChecklistIcon size={15} />
                          ) : (
                            <NoteIcon size={15} />
                          )}
                        </span>
                        <span className="f-list-main">
                          <span className="f-list-title">{template.name}</span>
                          <span className="f-list-sub">
                            {template.type === "todo" ? "Todo list" : "Note"}
                          </span>
                        </span>
                        <span className="f-row-actions">
                          <button
                            type="button"
                            onClick={() => startEditTemplate(template)}
                            className="f-link-btn"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete template ${template.name}`}
                            onClick={() => deleteTemplate(template)}
                            className="f-link-btn hover:!text-[var(--danger)]"
                          >
                            Delete
                          </button>
                        </span>
                      </li>
                    ))}
                    {templates.length === 0 ? (
                      <li className="f-count-note mt-0">
                        No templates. Add one to start notes faster.
                      </li>
                    ) : null}
                  </ul>
                )}
              </div>
            ) : null}

            {section === "backups" ? (
              <div
                role="tabpanel"
                id="settings-panel-backups"
                aria-labelledby="settings-tab-backups"
                className="f-settings-panel"
              >
                <h3 className="f-pane-title">Backups</h3>
                <BackupsPanel
                  snapshot={settingsSnapshot}
                  onNotice={onNotice}
                  onRestored={onRestored}
                />
              </div>
            ) : null}
          </div>

          <footer className="f-dialog-foot">
            <span>Ctrl+, opens settings</span>
            <span>Esc closes</span>
          </footer>
        </div>
      </div>
      {controlsOpen ? <CommandsDialog onClose={() => setControlsOpen(false)} /> : null}
    </>
  );
}
