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
      className="f-tabbar no-scrollbar"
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
            className="f-tab f-tab-in"
          >
            <span aria-hidden="true" className="f-tab-accent" />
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
              className="f-tab-close"
            >
              <CloseIcon size={12} />
            </button>
          </div>
        );
      })}
      <div className="f-tab-fill" />
    </div>
  );
}
