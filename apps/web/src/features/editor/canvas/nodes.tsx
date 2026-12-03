import { Handle, type Node, type NodeProps, Position, useStore } from '@xyflow/react';
import { createContext, memo, useContext, useRef, useState } from 'react';
import {
  type EvolutionMovement,
  type MapAnnotation,
  type MapElement,
  type Pipeline,
  type WardleyMap,
} from '@wardley-canvas/core/domain/types';
import { LH, LW, pipelineBox, toSvgX, toSvgY } from '@/renderer/geometry';

// Element geometry in flow units (the same units as the SVG export: a 1000 × 600 map plane).
export const ELEMENT_RADIUS = 10;
export const ANCHOR_HALF = 12;
/** Every element node is this square, centred on the element (nodeOrigin [0.5, 0.5]). */
export const ELEMENT_BOX = 34;

/** Outward radius of an element's shape, so a dependency arrow stops at its edge. */
export function shapeRadius(el: Pick<MapElement, 'kind'>): number {
  return el.kind === 'anchor' ? ANCHOR_HALF : ELEMENT_RADIUS;
}

// ---------------------------------------------------------------- element node

/** Store a label's new offset from its default position (map-plane units); null resets it. */
export const LabelMoveContext = createContext<
  (id: string, offset: { x: number; y: number } | null) => void
>(() => {});

/**
 * The element's name. Drag it to reposition it (the element stays put); double-click to put it
 * back under the element. The offset is in map-plane units, so it holds at every zoom level.
 */
function ElementLabel({ el }: { el: MapElement }) {
  const onLabelMove = useContext(LabelMoveContext);
  const zoom = useStore((st) => st.transform[2]);
  const [live, setLive] = useState<{ x: number; y: number } | null>(null);
  const drag = useRef<{ px: number; py: number; ox: number; oy: number } | null>(null);
  const offset = live ?? el.labelOffset ?? { x: 0, y: 0 };
  return (
    <span
      className="wc-element__label nodrag nopan"
      style={{ transform: `translate(calc(-50% + ${offset.x}px), ${offset.y}px)` }}
      title="Drag to move the label; double-click to reset"
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.stopPropagation();
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { px: e.clientX, py: e.clientY, ox: offset.x, oy: offset.y };
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d) return;
        setLive({ x: d.ox + (e.clientX - d.px) / zoom, y: d.oy + (e.clientY - d.py) / zoom });
      }}
      onPointerUp={() => {
        const moved = live;
        drag.current = null;
        setLive(null);
        if (moved) onLabelMove(el.id, { x: Math.round(moved.x), y: Math.round(moved.y) });
      }}
      onPointerCancel={() => {
        drag.current = null;
        setLive(null);
      }}
      onDoubleClick={(e) => {
        e.stopPropagation();
        if (el.labelOffset) onLabelMove(el.id, null);
      }}
    >
      {el.name}
    </span>
  );
}

export interface ElementNodeData extends Record<string, unknown> {
  element: MapElement;
  /** Orange attention outline: the element the open assessment is about */
  highlighted: boolean;
  /** First element picked in two-click dependency mode */
  linkSource: boolean;
}
export type ElementFlowNode = Node<ElementNodeData, 'element'>;

function diamond(c: number, half: number): string {
  return `${c},${c - half} ${c + half},${c} ${c},${c + half} ${c - half},${c}`;
}

export const ElementNode = memo(function ElementNode({
  data,
  selected,
}: NodeProps<ElementFlowNode>) {
  const { element: el, highlighted, linkSource } = data;
  const c = ELEMENT_BOX / 2;
  const state = linkSource ? 'link' : selected ? 'selected' : 'idle';
  return (
    <div className="wc-element" data-state={state} data-kind={el.kind}>
      <svg
        width={ELEMENT_BOX}
        height={ELEMENT_BOX}
        viewBox={`0 0 ${ELEMENT_BOX} ${ELEMENT_BOX}`}
        overflow="visible"
        aria-hidden="true"
      >
        {highlighted && (
          <rect
            className="wc-element__attention"
            x={c - ELEMENT_RADIUS - 8}
            y={c - ELEMENT_RADIUS - 8}
            width={(ELEMENT_RADIUS + 8) * 2}
            height={(ELEMENT_RADIUS + 8) * 2}
            rx={6}
          />
        )}
        {el.inertia && (
          <circle className="wc-element__inertia" cx={c} cy={c} r={ELEMENT_RADIUS + 4} />
        )}
        {(selected || linkSource) &&
          (el.kind === 'anchor' ? (
            <polygon className="wc-element__glow" points={diamond(c, ANCHOR_HALF + 6)} />
          ) : (
            <circle className="wc-element__glow" cx={c} cy={c} r={ELEMENT_RADIUS + 6} />
          ))}
        {el.kind === 'anchor' ? (
          <polygon className="wc-element__shape" points={diamond(c, ANCHOR_HALF)} />
        ) : el.kind === 'submap' ? (
          <rect
            className="wc-element__shape"
            x={c - ELEMENT_RADIUS}
            y={c - ELEMENT_RADIUS}
            width={ELEMENT_RADIUS * 2}
            height={ELEMENT_RADIUS * 2}
            rx={3}
          />
        ) : (
          <circle className="wc-element__shape" cx={c} cy={c} r={ELEMENT_RADIUS} />
        )}
      </svg>
      <ElementLabel el={el} />
      {/* Drag from the dot to another element to add a dependency; a connection can end
          anywhere on the target (the invisible full-size target handle). */}
      <Handle
        type="source"
        position={Position.Bottom}
        className="wc-handle"
        aria-label={`Add a dependency from ${el.name}`}
      />
      <Handle
        type="target"
        position={Position.Top}
        className="wc-handle-target"
        isConnectableStart={false}
      />
    </div>
  );
});

// ---------------------------------------------------------------- annotation node

export interface NoteNodeData extends Record<string, unknown> {
  annotation: MapAnnotation;
}
export type NoteFlowNode = Node<NoteNodeData, 'note'>;

export const NoteNode = memo(function NoteNode({ data, selected }: NodeProps<NoteFlowNode>) {
  const a = data.annotation;
  return (
    <div className="wc-note" data-selected={selected || undefined}>
      {typeof a.number === 'number' ? (
        <span className="wc-note__number">{a.number}</span>
      ) : (
        <span className="wc-note__pin" aria-hidden="true" />
      )}
      <span className="wc-note__text">
        {a.text.length > 40 ? `${a.text.slice(0, 40)}…` : a.text}
      </span>
    </div>
  );
});

// ---------------------------------------------------------------- frame (axes) node

export interface FrameNodeData extends Record<string, unknown> {
  evolutionLabels: WardleyMap['evolutionLabels'];
  stageBoundaries: WardleyMap['stageBoundaries'];
  pipelines: Pipeline[];
  evolutions: EvolutionMovement[];
  elements: MapElement[];
}
export type FrameFlowNode = Node<FrameNodeData, 'frame'>;

/** Margin drawn around the map plane for the axis labels (flow units). */
export const FRAME_PAD = { left: 70, top: 20, right: 30, bottom: 40 } as const;

/**
 * The map's axes, stage boundaries, pipelines and evolve arrows: one non-interactive node drawn
 * under every edge and element (zIndex -1), so it pans and zooms with the map and is included
 * in "fit view".
 */
export const FrameNode = memo(function FrameNode({ data }: NodeProps<FrameFlowNode>) {
  const { evolutionLabels, stageBoundaries, pipelines, evolutions, elements } = data;
  const byId = new Map(elements.map((e) => [e.id, e]));
  const w = LW + FRAME_PAD.left + FRAME_PAD.right;
  const h = LH + FRAME_PAD.top + FRAME_PAD.bottom;
  return (
    <svg
      className="wc-frame"
      width={w}
      height={h}
      viewBox={`${-FRAME_PAD.left} ${-FRAME_PAD.top} ${w} ${h}`}
      aria-hidden="true"
    >
      <defs>
        <marker
          id="wc-evolve-arrow"
          markerWidth="8"
          markerHeight="8"
          refX="6"
          refY="3"
          orient="auto"
        >
          <path d="M0,0 L0,6 L8,3 z" className="wc-evolve-arrow" />
        </marker>
      </defs>
      {stageBoundaries.map((b, i) => (
        <line key={i} className="wc-stage-line" x1={b * LW} y1={-20} x2={b * LW} y2={LH + 20} />
      ))}
      <line className="wc-axis" x1={0} y1={-20} x2={0} y2={LH} />
      <line className="wc-axis" x1={0} y1={LH} x2={LW + 20} y2={LH} />
      <text className="wc-axis-label" x={-14} y={12} textAnchor="end" dominantBaseline="middle">
        Visible
      </text>
      <text
        className="wc-axis-label"
        transform={`rotate(-90) translate(${-(LH / 2)}, -36)`}
        textAnchor="middle"
        dominantBaseline="middle"
      >
        Value Chain
      </text>
      <text className="wc-axis-label" x={-14} y={LH - 4} textAnchor="end" dominantBaseline="middle">
        Invisible
      </text>
      {evolutionLabels.map((label, i) => {
        const prev = i === 0 ? 0 : (stageBoundaries[i - 1] ?? 0);
        const next = stageBoundaries[i] ?? 1;
        return (
          <text
            key={label + i}
            className="wc-axis-label"
            x={((prev + next) / 2) * LW}
            y={LH + 18}
            textAnchor="middle"
            dominantBaseline="hanging"
          >
            {label}
          </text>
        );
      })}

      {pipelines.map((p) => {
        const parent = byId.get(p.parentElementId);
        if (!parent) return null;
        const box = pipelineBox(toSvgY(parent.visibility));
        return (
          <rect
            key={p.id}
            className="wc-pipeline"
            x={toSvgX(p.startEvolution)}
            y={box.top}
            width={toSvgX(p.endEvolution) - toSvgX(p.startEvolution)}
            height={box.height}
            rx={6}
          />
        );
      })}

      {evolutions.map((ev) => {
        const el = byId.get(ev.elementId);
        if (!el) return null;
        const y = toSvgY(el.visibility);
        const x1 = toSvgX(el.evolution);
        const x2 = toSvgX(ev.targetEvolution);
        if (Math.abs(x2 - x1) < 2) return null;
        return (
          <g key={ev.id}>
            <line
              className="wc-evolve"
              x1={x1}
              y1={y}
              x2={x2}
              y2={y}
              markerEnd="url(#wc-evolve-arrow)"
            />
            {ev.targetName && (
              <text className="wc-evolve-label" x={(x1 + x2) / 2} y={y - 8} textAnchor="middle">
                {ev.targetName}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
});

export const nodeTypes = { element: ElementNode, note: NoteNode, frame: FrameNode };
