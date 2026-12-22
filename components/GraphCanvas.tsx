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
    note: "#93a9ff",
    active: "#f5f6f7",
    missing: "#66707d",
    labelNote: "#b6bdc8",
    labelActive: "#f5f6f7",
    labelMissing: "#8a93a0",
    link: "rgba(255,255,255,0.12)",
  },
  light: {
    note: "#3653e6",
    active: "#14171c",
    missing: "#8a929e",
    labelNote: "#4e5663",
    labelActive: "#14171c",
    labelMissing: "#646d7a",
    link: "rgba(15,17,21,0.13)",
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
  const [palette, setPalette] = useState<CanvasPalette>(PALETTES.dark);

  // Repaint the graph when the mode or the accent tone changes.
  useEffect(() => {
    const root = document.documentElement;
    const sync = () => {
      const nextMode = root.dataset.mode === "light" ? "light" : "dark";
      const accent = getComputedStyle(root).getPropertyValue("--tone-strong").trim();
      setModeKey(nextMode);
      setPalette({ ...PALETTES[nextMode], note: accent || PALETTES[nextMode].note });
    };
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ["data-mode", "data-tone"] });
    return () => observer.disconnect();
  }, []);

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
      const radius = created ? (isActive ? 5 : 3.6) : 2.4;
      const x = node.x ?? 0;
      const y = node.y ?? 0;

      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fillStyle = created ? (isActive ? palette.active : palette.note) : palette.missing;
      ctx.fill();

      const label = node.label ?? "";
      const text = label.length > 26 ? `${label.slice(0, 25)}…` : label;
      const fontSize = Math.max(2.2, 10.5 / globalScale);

      ctx.font = `450 ${fontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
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
          key={`${modeKey}-${palette.note}`}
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
