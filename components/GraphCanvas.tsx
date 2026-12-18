"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ComponentType } from "react";
import ForceGraph2D from "react-force-graph-2d";
import type { GraphLink, GraphNode } from "@/lib/links";

type CanvasNode = GraphNode & { x?: number; y?: number };

type GraphProps = {
  graphData: { nodes: GraphNode[]; links: GraphLink[] };
  width: number;
  height: number;
  backgroundColor: string;
  linkColor: () => string;
  linkWidth: number;
  cooldownTicks: number;
  warmupTicks: number;
  onNodeClick: (node: CanvasNode) => void;
  onNodeHover: (node: CanvasNode | null) => void;
  nodePointerAreaPaint: (node: CanvasNode, color: string, ctx: CanvasRenderingContext2D) => void;
  nodeCanvasObject: (
    node: CanvasNode,
    ctx: CanvasRenderingContext2D,
    globalScale: number,
  ) => void;
  ref?: unknown;
};

type ForceNode = { x?: number; y?: number; vx?: number; vy?: number };

type GraphHandle = {
  d3Force: (name: string, force?: unknown) => unknown;
};

/** A mild pull to the middle so a note with no links cannot drift off-screen. */
function makeGravity(strength: number) {
  let nodes: ForceNode[] = [];

  const force = (alpha: number) => {
    for (const node of nodes) {
      if (node.x === undefined || node.y === undefined) continue;
      node.vx = (node.vx ?? 0) - node.x * alpha * strength;
      node.vy = (node.vy ?? 0) - node.y * alpha * strength;
    }
  };

  return Object.assign(force, {
    initialize: (next: ForceNode[]) => {
      nodes = next;
    },
  });
}

const ForceGraph = ForceGraph2D as unknown as ComponentType<GraphProps>;

type CanvasPalette = {
  note: string;
  active: string;
  missing: string;
  labelNote: string;
  labelActive: string;
  labelMissing: string;
  link: string;
};

/** Dark modes share one canvas palette; both Light modes use darker ink. */
const PALETTES: Record<"dark" | "light", CanvasPalette> = {
  dark: {
    note: "#a78bfa",
    active: "#e4e4e7",
    missing: "#4b4b53",
    labelNote: "#c4c4cc",
    labelActive: "#e4e4e7",
    labelMissing: "#71717a",
    link: "#3f3f46",
  },
  light: {
    note: "#7c3aed",
    active: "#18181b",
    missing: "#b6b6bd",
    labelNote: "#3f3f46",
    labelActive: "#111113",
    labelMissing: "#71717a",
    link: "#c8c8ce",
  },
};

type Props = {
  nodes: GraphNode[];
  links: GraphLink[];
  activeNoteId?: string;
  onOpenNote: (id: string) => void;
  onOpenTitle: (title: string) => void;
};

export default function GraphCanvas({
  nodes,
  links,
  activeNoteId,
  onOpenNote,
  onOpenTitle,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const graphRef = useRef<GraphHandle | null>(null);
  const cacheRef = useRef(new Map<string, GraphNode>());
  const activeRef = useRef<string | undefined>(activeNoteId);
  activeRef.current = activeNoteId;

  const [size, setSize] = useState({ width: 0, height: 0 });
  const [modeKey, setModeKey] = useState<"dark" | "light">("dark");

  // Repaint the graph when the mode changes between dark and light.
  useEffect(() => {
    const root = document.documentElement;
    const sync = () => setModeKey(root.dataset.mode === "light" ? "light" : "dark");
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ["data-mode"] });
    return () => observer.disconnect();
  }, []);

  const palette = PALETTES[modeKey];

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;

    const observer = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect) return;
      setSize({ width: Math.round(rect.width), height: Math.round(rect.height) });
    });

    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const graph = graphRef.current;
    if (!graph || size.width === 0) return;

    const charge = graph.d3Force("charge") as
      | { strength?: (value: number) => void }
      | undefined;
    charge?.strength?.(-150);

    const link = graph.d3Force("link") as
      | { distance?: (value: number) => void }
      | undefined;
    link?.distance?.(84);

    graph.d3Force("folio-gravity", makeGravity(0.06));
  }, [size.width, size.height]);

  const graphData = useMemo(() => {
    const merged = nodes.map((node) => {
      const cached = cacheRef.current.get(node.id);
      if (cached) return Object.assign(cached, node);
      return { ...node };
    });
    cacheRef.current = new Map(merged.map((node) => [node.id, node]));
    return { nodes: merged, links: links.map((link) => ({ ...link })) };
  }, [nodes, links]);

  const paintNode = useCallback(
    (node: CanvasNode, ctx: CanvasRenderingContext2D, globalScale: number) => {
      const created = node.created;
      const isActive = Boolean(node.noteId) && node.noteId === activeRef.current;
      const radius = created ? (isActive ? 5 : 4) : 2.6;
      const x = node.x ?? 0;
      const y = node.y ?? 0;

      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fillStyle = created ? (isActive ? palette.active : palette.note) : palette.missing;
      ctx.fill();

      const label = node.label ?? "";
      const text = label.length > 26 ? `${label.slice(0, 25)}…` : label;
      const fontSize = Math.max(2.2, 10.5 / globalScale);

      ctx.font = `400 ${fontSize}px ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillStyle = created ? (isActive ? palette.labelActive : palette.labelNote) : palette.labelMissing;
      ctx.fillText(text, x, y + radius + 3 / globalScale);
    },
    [palette],
  );

  const paintArea = useCallback(
    (node: CanvasNode, color: string, ctx: CanvasRenderingContext2D) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(node.x ?? 0, node.y ?? 0, node.created ? 9 : 7, 0, Math.PI * 2);
      ctx.fill();
    },
    [],
  );

  const handleClick = useCallback(
    (node: CanvasNode) => {
      if (!node) return;
      if (node.created && node.noteId) onOpenNote(node.noteId);
      else onOpenTitle(node.label);
    },
    [onOpenNote, onOpenTitle],
  );

  const handleHover = useCallback((node: CanvasNode | null) => {
    const element = containerRef.current;
    if (!element) return;
    element.style.cursor = node ? "pointer" : "default";
  }, []);

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label={`Graph of ${nodes.length} notes and ${links.length} links. Use search to open a note.`}
      className="h-full w-full"
    >
      {size.width > 0 && size.height > 0 ? (
        <ForceGraph
          key={modeKey}
          ref={graphRef}
          graphData={graphData}
          width={size.width}
          height={size.height}
          backgroundColor="rgba(0,0,0,0)"
          linkColor={() => palette.link}
          linkWidth={1}
          cooldownTicks={140}
          warmupTicks={40}
          nodePointerAreaPaint={paintArea}
          nodeCanvasObject={paintNode}
          onNodeClick={handleClick}
          onNodeHover={handleHover}
        />
      ) : null}
    </div>
  );
}
