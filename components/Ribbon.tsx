"use client";

import {
  FilesIcon,
  FocusIcon,
  GraphIcon,
  PencilIcon,
  SearchIcon,
  SettingsIcon,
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
      className="f-ribbon-btn"
    >
      {children}
      <span className="f-tooltip">{label}</span>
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
    <nav aria-label="Ribbon" className="f-ribbon">
      <div title="Folio" className="f-ribbon-brand">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand/folio/folio-mark.svg"
          alt="Folio"
          width={28}
          height={28}
          draggable={false}
          className="f-ribbon-logo"
        />
      </div>

      <RibbonButton active={explorerOpen} toggle label="Files · Ctrl+\\" onClick={onFiles}>
        <FilesIcon size={18} />
      </RibbonButton>

      <RibbonButton label="Search · Ctrl+K" onClick={onSearch}>
        <SearchIcon size={18} />
      </RibbonButton>

      <RibbonButton label="Quick capture · Alt+C" onClick={onCapture}>
        <PencilIcon size={17} />
      </RibbonButton>

      <RibbonButton active={graphActive} toggle label="Graph view" onClick={onGraph}>
        <GraphIcon size={18} />
      </RibbonButton>

      <RibbonButton active={aiOpen} toggle label="AI Buddy" onClick={onAi}>
        <span className="f-ai-glyph" aria-hidden="true">
          AI
        </span>
      </RibbonButton>

      <div className="f-ribbon-group">
        <RibbonButton label="Settings · Ctrl+," onClick={onSettings}>
          <SettingsIcon size={18} />
        </RibbonButton>
        <RibbonButton label="Focus mode · Ctrl+Shift+F" onClick={onFocus}>
          <FocusIcon size={18} />
        </RibbonButton>
      </div>
    </nav>
  );
}
