"use client";

import { useRef } from "react";
import { CloseIcon } from "./icons";

export type TabView = {
  key: string;
  title: string;
  kind: "note" | "graph";
};

type Props = {
  tabs: TabView[];
  activeKey: string;
  onSelect: (key: string) => void;
  onClose: (key: string) => void;
};

export default function TabBar({ tabs, activeKey, onSelect, onClose }: Props) {
  const listRef = useRef<HTMLDivElement>(null);

  const focusTab = (index: number) => {
    requestAnimationFrame(() => {
      const nodes = listRef.current?.querySelectorAll<HTMLElement>('[role="tab"]');
      nodes?.[index]?.focus();
    });
  };

  const move = (fromKey: string, step: number | "first" | "last") => {
    const index = tabs.findIndex((tab) => tab.key === fromKey);
    if (index < 0) return;
    let next = index;
    if (step === "first") next = 0;
    else if (step === "last") next = tabs.length - 1;
    else next = (index + step + tabs.length) % tabs.length;
    const target = tabs[next];
    if (!target) return;
    if (target.key !== activeKey) onSelect(target.key);
    focusTab(next);
  };

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label="Open tabs"
      className="folio-tabbar folio-glass no-scrollbar flex h-9 shrink-0 items-stretch overflow-x-auto overflow-y-hidden border-b border-ink-800 bg-ink-950"
    >
      {tabs.map((tab) => {
        const active = tab.key === activeKey;
        return (
          <div
            key={tab.key}
            role="tab"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            title={tab.title}
            onClick={() => onSelect(tab.key)}
            onAuxClick={(event) => {
              if (event.button === 1) {
                event.preventDefault();
                onClose(tab.key);
              }
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onSelect(tab.key);
              } else if (event.key === "ArrowRight") {
                event.preventDefault();
                move(tab.key, 1);
              } else if (event.key === "ArrowLeft") {
                event.preventDefault();
                move(tab.key, -1);
              } else if (event.key === "Home") {
                event.preventDefault();
                move(tab.key, "first");
              } else if (event.key === "End") {
                event.preventDefault();
                move(tab.key, "last");
              } else if (event.key === "Delete") {
                event.preventDefault();
                onClose(tab.key);
              }
            }}
            className={`folio-tab group folio-tab-in relative flex h-full max-w-[200px] shrink-0 cursor-default select-none items-center gap-2 border-r border-folio-line pl-3 pr-[6px] text-[12.5px] transition-colors duration-150 ease-folio ${
              active
                ? "bg-ink-900 text-ink-100"
                : "text-ink-500 hover:bg-folio-tab hover:text-ink-300"
            }`}
          >
            <span
              aria-hidden="true"
              className={`folio-tab-accent pointer-events-none absolute inset-x-0 top-0 h-[1.5px] origin-left bg-accent transition-transform duration-200 ease-folio ${
                active ? "scale-x-100" : "scale-x-0"
              }`}
            />
            <span className="truncate">{tab.title}</span>
            <button
              type="button"
              aria-label={`Close ${tab.title}`}
              title="Close tab"
              tabIndex={-1}
              onClick={(event) => {
                event.stopPropagation();
                onClose(tab.key);
              }}
              className={`ml-1 grid h-[16px] w-[16px] shrink-0 place-items-center rounded-[3px] transition-[opacity,background-color,color] duration-150 ease-folio hover:bg-ink-800 hover:text-ink-100 focus-visible:opacity-100 group-hover:opacity-70 group-focus-within:opacity-70 ${
                active ? "opacity-70" : "opacity-0"
              }`}
            >
              <CloseIcon size={12} />
            </button>
          </div>
        );
      })}
      <div className="folio-tab-fill min-w-[24px] flex-1 border-b border-ink-800" />
    </div>
  );
}
