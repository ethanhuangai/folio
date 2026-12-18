"use client";

import dynamic from "next/dynamic";
import { useMemo } from "react";
import { buildGraph } from "@/lib/links";
import type { Note } from "@/lib/types";

const GraphCanvas = dynamic(() => import("./GraphCanvas"), {
  ssr: false,
  loading: () => (
    <div className="grid h-full place-items-center text-[12px] text-ink-600">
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
      <div className="folio-view folio-glass grid h-full place-items-center bg-ink-900 px-6 text-center">
        <div>
          <p className="text-[12.5px] text-ink-400">Nothing to map yet.</p>
          <p className="mt-1 text-[11.5px] text-ink-600">
            Create a note and link it with [[double brackets]] to see it here.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="folio-view folio-glass relative h-full w-full overflow-hidden bg-ink-900">
      <div className="pointer-events-none absolute left-4 top-3 z-10">
        <div className="text-[12px] text-ink-300">Graph View</div>
        <div className="mt-[2px] text-[11px] text-ink-600">
          {nodes.length} {nodes.length === 1 ? "node" : "nodes"} · {links.length}{" "}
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

      <div className="pointer-events-none absolute bottom-3 left-4 flex flex-wrap items-center gap-x-4 gap-y-1 pr-4 text-[10.5px] text-ink-600">
        <span className="flex items-center gap-1.5">
          <span className="folio-graph-dot-note h-[6px] w-[6px] rounded-full bg-[#a78bfa]" />
          note
        </span>
        <span className="flex items-center gap-1.5">
          <span className="folio-graph-dot-active h-[6px] w-[6px] rounded-full bg-[#e4e4e7]" />
          open note
        </span>
        <span className="flex items-center gap-1.5">
          <span className="folio-graph-dot-missing h-[5px] w-[5px] rounded-full bg-[#4b4b53]" />
          not created
        </span>
        <span className="folio-graph-hint text-ink-700">click a node to open</span>
      </div>
    </div>
  );
}
