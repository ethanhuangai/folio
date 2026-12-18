"use client";

import { useEffect, useRef } from "react";
import type { FolioMode, FolioStyle } from "@/lib/types";
import { CheckIcon, CloseIcon, SettingsIcon } from "./icons";

type Props = {
  closing?: boolean;
  style: FolioStyle;
  mode: FolioMode;
  onStyle: (style: FolioStyle) => void;
  onMode: (mode: FolioMode) => void;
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

export default function Settings({ closing = false, style, mode, onStyle, onMode, onClose }: Props) {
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
      if (event.key !== "Escape" || closing) return;
      event.preventDefault();
      event.stopPropagation();
      onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [closing, onClose]);

  // Keep Tab inside the dialog while it is open.
  const keepFocusInside = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Tab") return;
    const root = dialogRef.current;
    if (!root) return;
    const nodes = Array.from(
      root.querySelectorAll<HTMLElement>('button:not([disabled]), input[type="radio"]:checked'),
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

  return (
    <div
      data-state={closing ? "closing" : "open"}
      className="folio-overlay fixed inset-0 z-50 flex items-start justify-center bg-black/45 px-4 pt-[14vh]"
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
        className="folio-settings folio-dialog folio-glass w-full max-w-[420px] overflow-hidden rounded-[6px] border border-ink-800 bg-ink-900 shadow-[0_20px_60px_rgba(0,0,0,0.55)]"
      >
        <header className="flex h-11 items-center justify-between border-b border-folio-line pl-4 pr-2">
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

        <div className="px-4 py-4">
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
          </fieldset>
        </div>

        <footer className="flex items-center justify-between gap-3 border-t border-folio-line px-4 py-2 text-[10.5px] text-ink-600">
          <span>Ctrl+, opens settings</span>
          <span>Esc closes</span>
        </footer>
      </div>
    </div>
  );
}
