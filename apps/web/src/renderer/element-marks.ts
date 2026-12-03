// The visual vocabulary of a Wardley map element, in one place.
//
// Both renderers draw the same marks: the interactive canvas (nodes.tsx) and the
// deterministic SVG export (svg-export.ts). To keep them identical, the shape of every
// element — a plain component, a market, an ecosystem, a build/buy/outsource sourcing
// shade, an inertia barrier, an anchor, a submap — is described here once as a list of
// primitives. Each renderer only has to turn a primitive into its own output (React SVG
// vs. an SVG string) and resolve the fill role to a colour.

import { type MapElement } from '@wardley-canvas/core/domain/types';

/** Outward radius of a component's circle (map-plane units). */
export const ELEMENT_RADIUS = 10;
/** Half-diagonal of an anchor's diamond. */
export const ANCHOR_HALF = 12;

/** Sourcing shades, fixed across themes so a "buy" always reads the same. */
export const SOURCING_FILL = {
  build: '#d9d9d9',
  buy: '#9a9a9a',
  outsource: '#4a4a4a',
} as const;

/** Id of the diagonal-hatch pattern each renderer defines once and the ecosystem mark fills with. */
export const HATCH_ID = 'wc-hatch';

/**
 * A fill role, resolved to a concrete colour by each renderer:
 *  surface — the element's background (white/dark theme fill)
 *  ink     — the stroke colour used as a fill (foreground dots, inertia bar)
 *  build/buy/outsource — the sourcing shades above
 *  hatch   — the diagonal-hatch pattern (ecosystem ring)
 *  none    — transparent
 */
export type MarkFill = 'surface' | 'ink' | 'build' | 'buy' | 'outsource' | 'hatch' | 'none';

export interface MarkPrim {
  shape: 'circle' | 'rect' | 'polygon' | 'line';
  // Geometry, already offset to absolute coordinates.
  cx?: number;
  cy?: number;
  r?: number;
  x?: number;
  y?: number;
  w?: number;
  h?: number;
  rx?: number;
  x1?: number;
  y1?: number;
  x2?: number;
  y2?: number;
  /** Vertices for a polygon; each renderer formats them. */
  pts?: [number, number][];
  /** Fill role (default 'none'). */
  fill?: MarkFill;
  /** Draw the ink stroke (default true). */
  stroke?: boolean;
  /** Stroke width when stroked (default 2). */
  strokeWidth?: number;
  /** The element's primary body: gets selection styling on the canvas. */
  body?: boolean;
}

/** Radius at which a dependency arrow should stop, by kind. */
export function shapeRadius(el: Pick<MapElement, 'kind'>): number {
  return el.kind === 'anchor' ? ANCHOR_HALF : ELEMENT_RADIUS;
}

function diamondPoints(cx: number, cy: number, half: number): [number, number][] {
  return [
    [cx, cy - half],
    [cx + half, cy],
    [cx, cy + half],
    [cx - half, cy],
  ];
}

/** The sourcing shade for a component, or 'surface' when it is unsourced. */
function sourcingFill(el: Pick<MapElement, 'sourcing'>): MarkFill {
  switch (el.sourcing) {
    case 'build':
      return 'build';
    case 'buy':
      return 'buy';
    case 'outsource':
      return 'outsource';
    case 'unspecified':
    case undefined:
      return 'surface';
  }
}

/**
 * The marks for an element, centred at (cx, cy), in draw order (body first). A caller renders
 * each primitive and resolves its fill role; selection/hover styling is the renderer's concern.
 */
export function elementMarks(
  el: Pick<MapElement, 'kind' | 'sourcing' | 'inertia'>,
  cx: number,
  cy: number,
): MarkPrim[] {
  const marks: MarkPrim[] = [];
  const R = ELEMENT_RADIUS;

  if (el.kind === 'anchor') {
    marks.push({ shape: 'polygon', pts: diamondPoints(cx, cy, ANCHOR_HALF), fill: 'surface', body: true });
  } else if (el.kind === 'submap') {
    marks.push({ shape: 'rect', x: cx - R, y: cy - R, w: R * 2, h: R * 2, rx: 3, fill: 'surface', body: true });
  } else if (el.kind === 'market') {
    // Three small nodes in a triangle, connected — a market of competing providers.
    const pts = [
      { x: cx, y: cy - 4 },
      { x: cx - 3.8, y: cy + 2.6 },
      { x: cx + 3.8, y: cy + 2.6 },
    ];
    marks.push({ shape: 'circle', cx, cy, r: R, fill: 'surface', body: true });
    marks.push({ shape: 'line', x1: pts[0]!.x, y1: pts[0]!.y, x2: pts[1]!.x, y2: pts[1]!.y, strokeWidth: 1 });
    marks.push({ shape: 'line', x1: pts[1]!.x, y1: pts[1]!.y, x2: pts[2]!.x, y2: pts[2]!.y, strokeWidth: 1 });
    marks.push({ shape: 'line', x1: pts[2]!.x, y1: pts[2]!.y, x2: pts[0]!.x, y2: pts[0]!.y, strokeWidth: 1 });
    for (const p of pts)
      marks.push({ shape: 'circle', cx: p.x, cy: p.y, r: 2.2, fill: 'surface', strokeWidth: 1.2 });
  } else if (el.kind === 'ecosystem') {
    // A hatched ring around a hollow centre — an open ecosystem of contributors.
    marks.push({ shape: 'circle', cx, cy, r: R, fill: 'hatch', body: true });
    marks.push({ shape: 'circle', cx, cy, r: R * 0.42, fill: 'surface' });
  } else {
    // Plain component; a sourcing choice shades its fill.
    marks.push({ shape: 'circle', cx, cy, r: R, fill: sourcingFill(el), body: true });
  }

  if (el.inertia) {
    // The inertia barrier: a solid bar on the component's evolving (right) edge.
    const rr = el.kind === 'anchor' ? ANCHOR_HALF : R;
    marks.push({ shape: 'rect', x: cx + rr + 2, y: cy - 8, w: 3, h: 16, fill: 'ink', stroke: false });
  }

  return marks;
}
