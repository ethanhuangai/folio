"use client";

import dynamic from "next/dynamic";
import { useMemo } from "react";
import { buildGraph } from "@/lib/links";
import type { Note } from "@/lib/types";

const GraphCanvas = dynamic(() => import("./GraphCanvas"), {
  ssr: false,
  loading: () => (
    <div className="grid h-full place-items-center text-[12.5px] text-[var(--text-3)]">
      Laying out the graph…
    </div>
  ),
});

type Props = {
  notes: Note[];
  activeNoteId?: string;
  onOpenNote: (id: string) => void;
  onOpenTitle: (title: string) => void;
};

export default function GraphView({ notes, activeNoteId, onOpenNote, onOpenTitle }: Props) {
  const { nodes, links } = useMemo(() => buildGraph(notes), [notes]);

  if (notes.length === 0) {
    return (
      <div className="f-editor f-empty-center">
        <div>
          <p className="f-empty-title">Nothing to map yet.</p>
          <p className="f-empty-copy">
            Create a note and link it with [[double brackets]] to see it here.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="f-editor f-graph">
      <div className="pointer-events-none absolute left-6 top-5 z-10">
        <div className="f-graph-title">Graph</div>
        <div className="f-graph-count">
          {nodes.length} {nodes.length === 1 ? "note" : "notes"} · {links.length}{" "}
          {links.length === 1 ? "link" : "links"}
        </div>
      </div>

      <GraphCanvas
        nodes={nodes}
        links={links}
        activeNoteId={activeNoteId}
        onOpenNote={onOpenNote}
        onOpenTitle={onOpenTitle}
      />

      <div className="f-graph-legend pointer-events-none absolute bottom-5 left-6 z-10">
        <span>
          <span className="f-graph-dot" />
          note
        </span>
        <span>
          <span className="f-graph-dot is-active" />
          open note
        </span>
        <span>
          <span className="f-graph-dot is-missing" />
          not created
        </span>
        <span className="f-graph-hint">click a node to open</span>
      </div>
    </div>
  );
}
