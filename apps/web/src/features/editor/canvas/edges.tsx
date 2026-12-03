import { BaseEdge, type Edge, type EdgeProps } from '@xyflow/react';
import { memo } from 'react';
import { type Dependency } from '@wardley-canvas/core/domain/types';
import { trimLineEnd } from '@/renderer/geometry';

export interface DependencyEdgeData extends Record<string, unknown> {
  dependency: Dependency;
  /** Element centres in flow units, taken from the map (not from React Flow's handles) */
  from: { x: number; y: number };
  to: { x: number; y: number };
  /** How far to pull the arrow back so it stops at the target's edge */
  targetInset: number;
}
export type DependencyFlowEdge = Edge<DependencyEdgeData, 'dependency'>;

/**
 * A straight line from the dependent element to the element it depends on, centre to centre and
 * trimmed at the target, exactly as the SVG export draws it. Dependencies are plain lines (Wardley
 * convention — direction is read from position); only a flow carries an arrowhead to show which way
 * value moves. React Flow's handle positions are ignored on purpose.
 */
export const DependencyEdge = memo(function DependencyEdge({
  id,
  data,
  selected,
}: EdgeProps<DependencyFlowEdge>) {
  if (!data) return null;
  const { from, to, dependency: dep } = data;
  const isFlow = dep.kind === 'flow';
  const end = trimLineEnd(from.x, from.y, to.x, to.y, data.targetInset + 3);
  const path = `M ${from.x},${from.y} L ${end.x},${end.y}`;
  return (
    <>
      <BaseEdge
        id={id}
        path={path}
        className={`wc-dependency${isFlow ? ' wc-dependency--flow' : ''}`}
        markerEnd={
          isFlow ? (selected ? 'url(#wc-dep-arrow-selected)' : 'url(#wc-dep-arrow)') : undefined
        }
        interactionWidth={16}
      />
      {dep.label && (
        <text
          className="wc-dependency-label"
          x={(from.x + to.x) / 2 + 4}
          y={(from.y + to.y) / 2 - 4}
        >
          {dep.label}
        </text>
      )}
    </>
  );
});

export const edgeTypes = { dependency: DependencyEdge };

/** Arrowhead markers, defined once per canvas. */
export function DependencyMarkers() {
  const arrow = (id: string, cls: string) => (
    <marker id={id} markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
      <path d="M0,0 L0,6 L8,3 z" className={cls} />
    </marker>
  );
  return (
    <svg className="wc-markers" width="0" height="0" aria-hidden="true" focusable="false">
      <defs>
        {arrow('wc-dep-arrow', 'wc-dep-arrow')}
        {arrow('wc-dep-arrow-selected', 'wc-dep-arrow wc-dep-arrow--selected')}
      </defs>
    </svg>
  );
}
