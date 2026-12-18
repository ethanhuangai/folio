"use client";

import {
  FilesIcon,
  FocusIcon,
  GraphIcon,
  PencilIcon,
  SearchIcon,
  SettingsIcon,
  SparkIcon,
} from "./icons";

type Props = {
  explorerOpen: boolean;
  graphActive: boolean;
  aiOpen: boolean;
  onFiles: () => void;
  onSearch: () => void;
  onCapture: () => void;
  onGraph: () => void;
  onAi: () => void;
  onFocus: () => void;
  onSettings: () => void;
};

function RibbonButton({
  active,
  label,
  onClick,
  toggle = false,
  children,
}: {
  active?: boolean;
  label: string;
  onClick: () => void;
  toggle?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={toggle ? Boolean(active) : undefined}
      onClick={onClick}
      className={`group relative grid h-9 w-9 place-items-center rounded-[5px] transition-[color,background-color,transform] duration-fast ease-folio active:scale-[0.95] ${
        active
          ? "bg-ink-800 text-ink-100"
          : "text-ink-500 hover:bg-folio-soft hover:text-ink-200"
      }`}
    >
      {children}
      <span className="folio-tooltip pointer-events-none absolute left-[42px] z-30 -translate-x-1 whitespace-nowrap rounded-[3px] border border-ink-800 bg-folio-menu px-2 py-[3px] text-[11px] font-normal text-ink-300 opacity-0 transition-[opacity,transform] duration-150 ease-folio group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100">
        {label}
      </span>
    </button>
  );
}

export default function Ribbon({
  explorerOpen,
  graphActive,
  aiOpen,
  onFiles,
  onSearch,
  onCapture,
  onGraph,
  onAi,
  onFocus,
  onSettings,
}: Props) {
  return (
    <nav
      aria-label="Ribbon"
      className="folio-ribbon folio-glass flex w-11 shrink-0 flex-col items-center gap-1 border-r border-ink-800 bg-ink-950 py-2"
    >
      <div title="Folio" className="mb-1.5 grid h-7 w-7 place-items-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand/folio/folio-mark.svg"
          alt="Folio"
          width={28}
          height={28}
          draggable={false}
          className="folio-logo-tile h-7 w-7 select-none"
        />
      </div>

      <RibbonButton active={explorerOpen} toggle label="Files · Ctrl+\\" onClick={onFiles}>
        <FilesIcon />
      </RibbonButton>

      <RibbonButton label="Search · Ctrl+K" onClick={onSearch}>
        <SearchIcon />
      </RibbonButton>

      <RibbonButton label="Quick capture · Alt+C" onClick={onCapture}>
        <PencilIcon size={16} />
      </RibbonButton>

      <RibbonButton active={graphActive} toggle label="Graph view" onClick={onGraph}>
        <GraphIcon />
      </RibbonButton>

      <RibbonButton active={aiOpen} toggle label="AI Buddy" onClick={onAi}>
        <SparkIcon />
      </RibbonButton>

      <div className="mt-auto flex flex-col items-center gap-1">
        <RibbonButton label="Settings · Ctrl+," onClick={onSettings}>
          <SettingsIcon size={17} />
        </RibbonButton>
        <RibbonButton label="Focus mode · Ctrl+Shift+F" onClick={onFocus}>
          <FocusIcon size={17} />
        </RibbonButton>
      </div>
    </nav>
  );
}
