import {
  ConnectionLineType,
  ConnectionMode,
  type EdgeChange,
  type NodeChange,
  type OnConnect,
  type OnConnectEnd,
  type OnNodeDrag,
  ReactFlow,
  useReactFlow,
  useStore,
  useStoreApi,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { type Id, type Normalized, type WardleyMap } from '@wardley-canvas/core/domain/types';
import { type ActiveTool } from '@/hooks/use-map-editor';
import { fromSvgX, fromSvgY, LH, LW, toSvgX, toSvgY } from '@/renderer/geometry';
import { type DependencyFlowEdge, DependencyMarkers, edgeTypes } from './edges';
import {
  ELEMENT_BOX,
  type ElementFlowNode,
  FRAME_PAD,
  type FrameFlowNode,
  LabelEditContext,
  LabelMoveContext,
  MarkDefs,
  PipelineEditContext,
  type NoteFlowNode,
  nodeTypes,
  shapeRadius,
} from './nodes';
import { PALETTE_MIME, paletteItemById } from './palette-dnd';
import './canvas.css';

type FlowNode = ElementFlowNode | NoteFlowNode | FrameFlowNode;

export type Positions = Record<Id, { evolution: Normalized; visibility: Normalized }>;

const FRAME_ID = '__frame';
const FIT_OPTIONS = { padding: 0.04 } as const;

export interface WardleyFlowProps {
  map: WardleyMap;
  selectedIds: Id[];
  highlightIds: Id[];
  activeTool: ActiveTool;
  linkSourceId: Id | null;
  onSelect: (ids: Id[]) => void;
  /** Element clicked while the two-click dependency tool is active */
  onLinkClick: (id: Id) => void;
  /** Empty map clicked with a placement tool (or the select tool) */
  onCanvasClick: (evolution: Normalized, visibility: Normalized) => void;
  /** Live drag: positions of every element being dragged (no undo step yet) */
  onPreviewMoves: (positions: Positions) => void;
  /** Drop: one undo step for the whole drag */
  onCommitMoves: (positions: Positions) => void;
  onMoveNote: (id: Id, x: Normalized, y: Normalized) => void;
  onLinkCreate: (fromId: Id, toId: Id) => void;
  /** A dependency drag dropped on empty canvas: create a component there that `fromId` depends on */
  onLinkToNew: (fromId: Id, evolution: Normalized, visibility: Normalized) => void;
  /** A label was dragged to a new offset from its default position (null: reset) */
  onLabelMove: (id: Id, offset: { x: number; y: number } | null) => void;
  /** A label was renamed inline (double-click on the canvas) */
  onLabelRename: (id: Id, name: string) => void;
  /** A pipeline box was dragged or resized to a new evolution span */
  onPipelineResize: (id: Id, start: Normalized, end: Normalized) => void;
  /** A palette item (by id) dropped at a point on the map */
  onPaletteDrop: (itemId: string, evolution: Normalized, visibility: Normalized) => void;
  onFitRequested?: (fn: () => void) => void;
  onZoomInRequested?: (fn: () => void) => void;
  onZoomOutRequested?: (fn: () => void) => void;
}

const isTextTarget = (t: EventTarget | null): boolean =>
  t instanceof HTMLElement &&
  (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName));

function prefersReducedMotion(): boolean {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
}

/**
 * The Wardley map canvas, built on React Flow. The map document stays the source
 * of truth: nodes and edges are derived from it on every change, and React Flow's drag/selection
 * changes are written back through the editor callbacks.
 *
 * Flow coordinates are the export's map plane: x = evolution × 1000, y = (1 − visibility) × 600.
 */
export function WardleyFlow({
  map,
  selectedIds,
  highlightIds,
  activeTool,
  linkSourceId,
  onSelect,
  onLinkClick,
  onCanvasClick,
  onPreviewMoves,
  onCommitMoves,
  onMoveNote,
  onLinkCreate,
  onLinkToNew,
  onLabelMove,
  onLabelRename,
  onPipelineResize,
  onPaletteDrop,
  onFitRequested,
  onZoomInRequested,
  onZoomOutRequested,
}: WardleyFlowProps) {
  const rf = useReactFlow<FlowNode, DependencyFlowEdge>();
  const selected = useMemo(() => new Set(selectedIds), [selectedIds]);
  const highlighted = useMemo(() => new Set(highlightIds), [highlightIds]);
  // Notes are positioned locally while dragged and committed on drop.
  const [noteDrag, setNoteDrag] = useState<ReadonlyMap<Id, { x: number; y: number }>>(new Map());

  // Selection arrives in separate node and edge change batches within one event; merge them
  // against the latest value, not the (stale) prop.
  const selectionRef = useRef<Id[]>(selectedIds);
  useLayoutEffect(() => {
    selectionRef.current = selectedIds;
  }, [selectedIds]);

  const placing = activeTool === 'add-anchor' || activeTool === 'add-component';
  const linking = activeTool === 'add-dependency';

  // The node list is rebuilt from the map on every change (each drag step too). React Flow forgets
  // a node's measured size and handle positions when a node object arrives without `measured`, then
  // hides that node and its edges until it is measured again; WebKit can drop those re-measurements
  // ("ResizeObserver loop"), leaving the frame and every dependency invisible. So carry over what
  // React Flow has already measured.
  const storeApi = useStoreApi();
  const nodes = useMemo<FlowNode[]>(() => {
    const { nodeLookup } = storeApi.getState();
    const keepMeasured = <N extends FlowNode>(node: N): N => {
      const measured = nodeLookup.get(node.id)?.measured;
      return measured?.width !== undefined && measured.height !== undefined
        ? { ...node, measured: { width: measured.width, height: measured.height } }
        : node;
    };
    const frame: FrameFlowNode = {
      id: FRAME_ID,
      type: 'frame',
      position: { x: -FRAME_PAD.left, y: -FRAME_PAD.top },
      origin: [0, 0],
      draggable: false,
      selectable: false,
      focusable: false,
      connectable: false,
      zIndex: -1,
      // Its size is known up front, so it never waits to be measured
      width: LW + FRAME_PAD.left + FRAME_PAD.right,
      height: LH + FRAME_PAD.top + FRAME_PAD.bottom,
      className: 'wc-frame-node',
      data: {
        evolutionLabels: map.evolutionLabels,
        stageBoundaries: map.stageBoundaries,
        pipelines: map.pipelines,
        evolutions: map.evolutions,
        elements: map.elements,
      },
    };
    const elements: ElementFlowNode[] = map.elements.map((el) => ({
      id: el.id,
      type: 'element',
      position: { x: toSvgX(el.evolution), y: toSvgY(el.visibility) },
      width: ELEMENT_BOX,
      height: ELEMENT_BOX,
      selected: selected.has(el.id),
      draggable: activeTool === 'select',
      ariaRole: 'button',
      ariaLabel: el.name,
      domAttributes: { 'aria-pressed': selected.has(el.id) },
      data: {
        element: el,
        highlighted: highlighted.has(el.id),
        linkSource: el.id === linkSourceId,
      },
    }));
    const notes: NoteFlowNode[] = map.annotations.map((a) => {
      const p = noteDrag.get(a.id);
      return {
        id: a.id,
        type: 'note',
        position: p ?? { x: toSvgX(a.x), y: toSvgY(a.y) },
        origin: [0, 0.5],
        selected: selected.has(a.id),
        draggable: activeTool === 'select',
        connectable: false,
        ariaLabel: `Note: ${a.text}`,
        data: { annotation: a },
      };
    });
    return [frame, ...elements, ...notes].map(keepMeasured);
  }, [map, selected, highlighted, linkSourceId, activeTool, noteDrag, storeApi]);

  const edges = useMemo<DependencyFlowEdge[]>(() => {
    const byId = new Map(map.elements.map((e) => [e.id, e]));
    return map.dependencies.flatMap((dep) => {
      const from = byId.get(dep.fromId);
      const to = byId.get(dep.toId);
      if (!from || !to) return [];
      return [
        {
          id: dep.id,
          type: 'dependency',
          source: dep.fromId,
          target: dep.toId,
          selected: selected.has(dep.id),
          ariaLabel: `${from.name} ${dep.kind === 'flow' ? 'flows to' : 'depends on'} ${to.name}`,
          data: {
            dependency: dep,
            from: { x: toSvgX(from.evolution), y: toSvgY(from.visibility) },
            to: { x: toSvgX(to.evolution), y: toSvgY(to.visibility) },
            targetInset: shapeRadius(to),
          },
        },
      ];
    });
  }, [map, selected]);

  // ---------------------------------------------------------------- selection

  const applySelection = useCallback(
    (changes: ReadonlyArray<NodeChange<FlowNode> | EdgeChange<DependencyFlowEdge>>) => {
      if (linking) return; // clicks pick dependency endpoints instead
      const sel = changes.filter(
        (c): c is Extract<typeof c, { type: 'select' }> => c.type === 'select',
      );
      if (sel.length === 0) return;
      const next = new Set(selectionRef.current);
      for (const c of sel) {
        if (c.selected) next.add(c.id);
        else next.delete(c.id);
      }
      const ordered = [...next];
      const cur = selectionRef.current;
      if (ordered.length === cur.length && ordered.every((id, k) => id === cur[k])) return;
      selectionRef.current = ordered;
      onSelect(ordered);
    },
    [linking, onSelect],
  );

  // ---------------------------------------------------------------- dragging

  const dragging = useRef(false);

  const onNodesChange = useCallback(
    (changes: NodeChange<FlowNode>[]) => {
      applySelection(changes);
      const moved: Positions = {};
      let notesMoved: Map<Id, { x: number; y: number }> | null = null;
      for (const c of changes) {
        if (c.type !== 'position' || !c.position || c.id === FRAME_ID) continue;
        if (map.annotations.some((a) => a.id === c.id)) {
          notesMoved ??= new Map();
          notesMoved.set(c.id, c.position);
        } else {
          moved[c.id] = { evolution: fromSvgX(c.position.x), visibility: fromSvgY(c.position.y) };
        }
      }
      if (Object.keys(moved).length > 0) {
        dragging.current = true;
        onPreviewMoves(moved);
      }
      if (notesMoved) {
        const add = notesMoved;
        setNoteDrag((prev) => new Map([...prev, ...add]));
      }
    },
    [applySelection, map.annotations, onPreviewMoves],
  );

  const onNodeDragStop: OnNodeDrag<FlowNode> = useCallback(
    (_e, _node, dragged) => {
      const commit: Positions = {};
      for (const n of dragged) {
        if (n.type === 'element') {
          commit[n.id] = { evolution: fromSvgX(n.position.x), visibility: fromSvgY(n.position.y) };
        } else if (n.type === 'note') {
          onMoveNote(n.id, fromSvgX(n.position.x), fromSvgY(n.position.y));
        }
      }
      if (Object.keys(commit).length > 0 && dragging.current) onCommitMoves(commit);
      dragging.current = false;
      setNoteDrag(new Map());
    },
    [onCommitMoves, onMoveNote],
  );

  // ---------------------------------------------------------------- connecting

  const onConnect: OnConnect = useCallback(
    (c) => {
      if (c.source && c.target && c.source !== c.target) onLinkCreate(c.source, c.target);
    },
    [onLinkCreate],
  );

  // Dropping a dependency drag on empty canvas creates the component it points to
  const onConnectEnd: OnConnectEnd = useCallback(
    (event, state) => {
      if (state.isValid || state.toNode || state.fromNode?.type !== 'element') return;
      const point = 'changedTouches' in event ? event.changedTouches[0] : event;
      if (!point) return;
      const drop = rf.screenToFlowPosition({ x: point.clientX, y: point.clientY });
      const from = state.fromNode.internals.positionAbsolute;
      // A click on the dot, or a tiny drag, is not a request for a new component
      const fromCentre = {
        x: from.x + (state.fromNode.measured.width ?? 0) / 2,
        y: from.y + (state.fromNode.measured.height ?? 0) / 2,
      };
      if (Math.hypot(drop.x - fromCentre.x, drop.y - fromCentre.y) < 30) return;
      onLinkToNew(state.fromNode.id, fromSvgX(drop.x), fromSvgY(drop.y));
    },
    [rf, onLinkToNew],
  );

  // ---------------------------------------------------------------- viewport

  const duration = (): number => (prefersReducedMotion() ? 0 : 200);
  // Until the user pans or zooms, the map keeps fitting the canvas as panes open, close or resize.
  const userMoved = useRef(false);
  const fit = useCallback(() => {
    userMoved.current = false;
    void rf.fitView({ ...FIT_OPTIONS, duration: duration() });
  }, [rf]);
  // React Flow measures its container itself; refit right after it does (same commit, before
  // paint), so the fit always uses the new size.
  const flowSize = useStore((st) => `${st.width}x${st.height}`);
  useLayoutEffect(() => {
    if (!userMoved.current) void rf.fitView(FIT_OPTIONS);
  }, [flowSize, rf]);
  const zoomIn = useCallback(() => void rf.zoomIn({ duration: duration() }), [rf]);
  const zoomOut = useCallback(() => void rf.zoomOut({ duration: duration() }), [rf]);
  useEffect(() => onFitRequested?.(fit), [fit, onFitRequested]);
  useEffect(() => onZoomInRequested?.(zoomIn), [zoomIn, onZoomInRequested]);
  useEffect(() => onZoomOutRequested?.(zoomOut), [zoomOut, onZoomOutRequested]);

  // F / = / - (the editor hook owns every other shortcut)
  useEffect(() => {
    function onKey(e: KeyboardEvent): void {
      if (isTextTarget(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
      if ((e.target as HTMLElement | null)?.closest?.('[role="dialog"]')) return;
      if (e.key === 'f' || e.key === 'F') fit();
      else if (e.key === '=' || e.key === '+') zoomIn();
      else if (e.key === '-') zoomOut();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fit, zoomIn, zoomOut]);

  const toMap = (clientX: number, clientY: number): { ev: Normalized; vis: Normalized } => {
    const p = rf.screenToFlowPosition({ x: clientX, y: clientY });
    return { ev: fromSvgX(p.x), vis: fromSvgY(p.y) };
  };

  return (
    <div
      className="wc-canvas"
      data-tool={activeTool}
      role="group"
      aria-label="Wardley map canvas"
      aria-roledescription="map canvas"
    >
      <DependencyMarkers />
      <MarkDefs />
      <PipelineEditContext.Provider value={onPipelineResize}>
      <LabelEditContext.Provider value={onLabelRename}>
      <LabelMoveContext.Provider value={onLabelMove}>
        <ReactFlow<FlowNode, DependencyFlowEdge>
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          nodeOrigin={[0.5, 0.5]}
          onNodesChange={onNodesChange}
          onEdgesChange={applySelection}
          onNodeDragStop={onNodeDragStop}
          onNodeClick={(_e, node) => {
            if (linking && node.type === 'element') onLinkClick(node.id);
          }}
          onPaneClick={(e) => {
            if (!placing && activeTool !== 'select') return;
            const { ev, vis } = toMap(e.clientX, e.clientY);
            onCanvasClick(ev, vis);
          }}
          onConnect={onConnect}
          onConnectEnd={onConnectEnd}
          connectionLineType={ConnectionLineType.Straight}
          // A user gesture (wheel, drag, pinch) has an event; programmatic fit/zoom does not.
          onMoveStart={(e) => {
            if (e) userMoved.current = true;
          }}
          onDragOver={(e) => {
            if (!e.dataTransfer.types.includes(PALETTE_MIME)) return;
            e.preventDefault();
            e.dataTransfer.dropEffect = 'copy';
          }}
          onDrop={(e) => {
            const itemId = e.dataTransfer.getData(PALETTE_MIME);
            if (!paletteItemById(itemId)) return;
            e.preventDefault();
            const { ev, vis } = toMap(e.clientX, e.clientY);
            onPaletteDrop(itemId, ev, vis);
          }}
          connectionMode={ConnectionMode.Loose}
          connectionRadius={28}
          nodesConnectable={activeTool === 'select' || linking}
          nodesDraggable={activeTool === 'select'}
          elementsSelectable={!placing}
          panOnDrag={activeTool === 'pan' ? true : [1, 2]}
          selectionOnDrag={activeTool === 'select'}
          selectionKeyCode="Shift"
          multiSelectionKeyCode={['Meta', 'Control', 'Shift']}
          panOnScroll
          zoomOnPinch
          zoomOnDoubleClick={false}
          deleteKeyCode={null}
          // Arrow keys nudge in map units through the editor hook, not in pixels.
          disableKeyboardA11y
          nodesFocusable
          edgesFocusable
          minZoom={0.2}
          maxZoom={4}
          fitView
          fitViewOptions={FIT_OPTIONS}
          proOptions={{ hideAttribution: true }}
          aria-label="Map diagram: drag elements to move them, drag the dot under an element to add a dependency"
          // Enter/Space on a focused element acts like a click (keyboard parity with the old canvas).
          onKeyDown={(e) => {
            if (e.key !== 'Enter' && e.key !== ' ') return;
            const nodeEl = (e.target as HTMLElement).closest?.('.react-flow__node-element');
            const id = nodeEl?.getAttribute('data-id');
            if (!id) return;
            e.preventDefault();
            if (linking) onLinkClick(id);
            else onSelect([id]);
          }}
        />
      </LabelMoveContext.Provider>
      </LabelEditContext.Provider>
      </PipelineEditContext.Provider>
    </div>
  );
}
