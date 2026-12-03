import { Handle, type Node, type NodeProps, Position, useStore } from '@xyflow/react';
import {
  createContext,
  memo,
  type PointerEvent as ReactPointerEvent,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  type EvolutionMovement,
  type MapAnnotation,
  type MapElement,
  type Pipeline,
  type WardleyMap,
} from '@wardley-canvas/core/domain/types';
import { LH, LW, pipelineBox, toSvgX, toSvgY } from '@/renderer/geometry';
import {
  ANCHOR_HALF,
  ELEMENT_RADIUS,
  elementMarks,
  HATCH_ID,
  type MarkFill,
  type MarkPrim,
  shapeRadius,
} from '@/renderer/element-marks';

// Geometry and the shared mark vocabulary live in element-marks.ts; re-exported for canvas callers.
export { ELEMENT_RADIUS, ANCHOR_HALF, shapeRadius };

/** Every element node is this square, centred on the element (nodeOrigin [0.5, 0.5]). */
export const ELEMENT_BOX = 34;

const FILL_CLASS: Record<MarkFill, string> = {
  surface: 'wc-fill-surface',
  ink: 'wc-fill-ink',
  none: 'wc-fill-none',
  build: 'wc-fill-build',
  buy: 'wc-fill-buy',
  outsource: 'wc-fill-outsource',
  hatch: 'wc-fill-hatch',
};

/** One mark primitive as an SVG element (shared by the element node and the palette glyph). */
function Prim({ p, i }: { p: MarkPrim; i: number }) {
  const cls = [
    'wc-mark',
    FILL_CLASS[p.fill ?? 'none'],
    p.stroke === false ? 'wc-mark--nostroke' : '',
    p.body ? 'wc-element__shape' : '',
  ]
    .filter(Boolean)
    .join(' ');
  const style = p.strokeWidth !== undefined ? { strokeWidth: p.strokeWidth } : undefined;
  switch (p.shape) {
    case 'circle':
      return <circle key={i} className={cls} style={style} cx={p.cx} cy={p.cy} r={p.r} />;
    case 'rect':
      return (
        <rect key={i} className={cls} style={style} x={p.x} y={p.y} width={p.w} height={p.h} rx={p.rx} />
      );
    case 'polygon':
      return (
        <polygon
          key={i}
          className={cls}
          style={style}
          points={(p.pts ?? []).map(([x, y]) => `${x},${y}`).join(' ')}
        />
      );
    case 'line':
      return <line key={i} className={cls} style={style} x1={p.x1} y1={p.y1} x2={p.x2} y2={p.y2} />;
  }
}

/**
 * The diagonal-hatch pattern the ecosystem mark fills with. Mounted once (by WardleyFlow) so every
 * element and palette glyph in the document can reference it by id.
 */
export function MarkDefs() {
  return (
    <svg className="wc-markers" aria-hidden="true">
      <defs>
        <pattern id={HATCH_ID} width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line className="wc-hatch-line" x1="0" y1="0" x2="0" y2="4" />
        </pattern>
      </defs>
    </svg>
  );
}

/**
 * The marks for an element, drawn at a given box size — used by the palette to show exactly what
 * dragging an item onto the map will place.
 */
export function ElementGlyph({
  element,
  size = 22,
}: {
  element: Pick<MapElement, 'kind' | 'sourcing' | 'inertia'>;
  size?: number;
}) {
  const c = ELEMENT_BOX / 2;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${ELEMENT_BOX} ${ELEMENT_BOX}`} overflow="visible" aria-hidden="true">
      {elementMarks(element, c, c).map((p, i) => (
        <Prim key={i} p={p} i={i} />
      ))}
    </svg>
  );
}

// ---------------------------------------------------------------- element node

/** Store a label's new offset from its default position (map-plane units); null resets it. */
export const LabelMoveContext = createContext<
  (id: string, offset: { x: number; y: number } | null) => void
>(() => {});

/** Rename an element from its on-canvas label. */
export const LabelEditContext = createContext<(id: string, name: string) => void>(() => {});

/** Commit a pipeline's new evolution span (drag to move the box, or drag an edge to resize it). */
export const PipelineEditContext = createContext<(id: string, start: number, end: number) => void>(
  () => {},
);

/**
 * The element's name. Drag it to reposition it (the element stays put); double-click to rename it
 * inline (Enter commits, Shift+Enter adds a line, Esc cancels); Alt+double-click puts it back under
 * the element. The offset is in map-plane units, so it holds at every zoom level.
 */
function ElementLabel({ el }: { el: MapElement }) {
  const onLabelMove = useContext(LabelMoveContext);
  const onLabelRename = useContext(LabelEditContext);
  const zoom = useStore((st) => st.transform[2]);
  const [live, setLive] = useState<{ x: number; y: number } | null>(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(el.name);
  const drag = useRef<{ px: number; py: number; ox: number; oy: number } | null>(null);
  const editRef = useRef<HTMLTextAreaElement>(null);
  const offset = live ?? el.labelOffset ?? { x: 0, y: 0 };
  const transform = `translate(calc(-50% + ${offset.x}px), ${offset.y}px)`;

  // Focus and select the whole name when editing starts
  useEffect(() => {
    if (editing && editRef.current) {
      editRef.current.focus();
      editRef.current.select();
    }
  }, [editing]);

  const commit = () => {
    setEditing(false);
    const name = draft.replace(/\n+$/, '').trim();
    if (name && name !== el.name) onLabelRename(el.id, name);
  };

  if (editing) {
    const lines = draft.split('\n');
    return (
      <textarea
        ref={editRef}
        className="wc-element__label wc-element__label--edit nodrag nopan"
        style={{ transform }}
        value={draft}
        rows={lines.length}
        cols={Math.max(6, ...lines.map((l) => l.length))}
        aria-label={`Rename ${el.name}`}
        onChange={(e) => setDraft(e.target.value)}
        onPointerDown={(e) => e.stopPropagation()}
        onBlur={commit}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            commit();
          } else if (e.key === 'Escape') {
            e.preventDefault();
            setEditing(false);
          }
        }}
      />
    );
  }

  return (
    <span
      className="wc-element__label nodrag nopan"
      style={{ transform }}
      title="Drag to move · double-click to rename · Alt+double-click to reset position"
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
        if (e.altKey) {
          if (el.labelOffset) onLabelMove(el.id, null);
        } else {
          setDraft(el.name);
          setEditing(true);
        }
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
        {(selected || linkSource) &&
          (el.kind === 'anchor' ? (
            <polygon className="wc-element__glow" points={diamond(c, ANCHOR_HALF + 6)} />
          ) : (
            <circle className="wc-element__glow" cx={c} cy={c} r={ELEMENT_RADIUS + 6} />
          ))}
        {elementMarks(el, c, c).map((p, i) => (
          <Prim key={i} p={p} i={i} />
        ))}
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
/** Smallest evolution span a pipeline box can be resized to. */
const MIN_PIPELINE_SPAN = 0.03;

/**
 * An interactive pipeline box: a draggable band drawn below its parent. Drag the body to slide its
 * evolution range, or drag either edge to resize it. Pointer maths convert pixels to map units via
 * the live zoom, exactly like a dragged label; the change commits as one undo step on release.
 */
function PipelineBox({ pipeline, parent }: { pipeline: Pipeline; parent: MapElement }) {
  const onChange = useContext(PipelineEditContext);
  const zoom = useStore((st) => st.transform[2]);
  const [live, setLive] = useState<{ start: number; end: number } | null>(null);
  const drag = useRef<{ mode: 'move' | 'start' | 'end'; px: number; s: number; e: number } | null>(
    null,
  );
  const start = live?.start ?? pipeline.startEvolution;
  const end = live?.end ?? pipeline.endEvolution;
  const box = pipelineBox(toSvgY(parent.visibility));
  const x1 = toSvgX(start);
  const x2 = toSvgX(end);
  const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

  // These read/write the drag ref, so they are only ever invoked from pointer events — never during
  // render (the react refs rule) — which is why none is produced by a factory called in JSX.
  const beginDrag = (mode: 'move' | 'start' | 'end', e: ReactPointerEvent) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { mode, px: e.clientX, s: start, e: end };
  };
  const move = (e: ReactPointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dv = (e.clientX - d.px) / zoom / LW;
    if (d.mode === 'move') {
      const shift = Math.max(-d.s, Math.min(1 - d.e, dv));
      setLive({ start: d.s + shift, end: d.e + shift });
    } else if (d.mode === 'start') {
      setLive({ start: Math.min(d.e - MIN_PIPELINE_SPAN, clamp01(d.s + dv)), end: d.e });
    } else {
      setLive({ start: d.s, end: Math.max(d.s + MIN_PIPELINE_SPAN, clamp01(d.e + dv)) });
    }
  };
  const up = () => {
    const l = live;
    drag.current = null;
    setLive(null);
    if (l && (l.start !== pipeline.startEvolution || l.end !== pipeline.endEvolution))
      onChange(pipeline.id, l.start, l.end);
  };
  const cancel = () => {
    drag.current = null;
    setLive(null);
  };

  const HANDLE = 8;
  return (
    <g>
      <rect
        className="wc-pipeline wc-pipeline--interactive"
        x={x1}
        y={box.top}
        width={x2 - x1}
        height={box.height}
        rx={6}
        onPointerDown={(e) => beginDrag('move', e)}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={cancel}
      >
        <title>Drag to move the pipeline; drag an edge to resize it</title>
      </rect>
      <rect
        className="wc-pipeline-handle"
        x={x1 - HANDLE / 2}
        y={box.top}
        width={HANDLE}
        height={box.height}
        onPointerDown={(e) => beginDrag('start', e)}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={cancel}
      />
      <rect
        className="wc-pipeline-handle"
        x={x2 - HANDLE / 2}
        y={box.top}
        width={HANDLE}
        height={box.height}
        onPointerDown={(e) => beginDrag('end', e)}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={cancel}
      />
    </g>
  );
}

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
        return <PipelineBox key={p.id} pipeline={p} parent={parent} />;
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
