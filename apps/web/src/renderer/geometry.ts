// Shared map geometry for the interactive canvas and export rendering.
// Domain coordinates are normalized [0,1]; the SVG logical plane is LW × LH.
// Mapping: x = evolution * LW, y = (1 - visibility) * LH.
// Viewport pan/zoom only changes the SVG viewBox, never these mappings.

import { type Normalized } from '@wardley-canvas/core/domain/types';

export const LW = 1000; // logical width
export const LH = 600; // logical height

export function toSvgX(evolution: Normalized): number {
  return evolution * LW;
}

export function toSvgY(visibility: Normalized): number {
  return (1 - visibility) * LH;
}

export function fromSvgX(x: number): Normalized {
  return Math.max(0, Math.min(1, x / LW));
}

export function fromSvgY(y: number): Normalized {
  return Math.max(0, Math.min(1, 1 - y / LH));
}

/** Pull a line's end point back by `inset` units so an arrowhead stops at the target's edge. */
export function trimLineEnd(x1: number, y1: number, x2: number, y2: number, inset: number) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  if (len <= inset) return { x: x2, y: y2 };
  const t = (len - inset) / len;
  return { x: x1 + (x2 - x1) * t, y: y1 + (y2 - y1) * t };
}

/**
 * A pipeline is drawn as a box just below its parent component, spanning its evolution range;
 * member components sit on the box's centre line (`laneY`). Map-plane units.
 */
export const PIPELINE_GAP = 18;
export const PIPELINE_HEIGHT = 40;
export function pipelineBox(parentY: number): { top: number; height: number; laneY: number } {
  const top = parentY + PIPELINE_GAP;
  return { top, height: PIPELINE_HEIGHT, laneY: top + PIPELINE_HEIGHT / 2 };
}
