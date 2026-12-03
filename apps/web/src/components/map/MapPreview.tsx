// A small, static, read-only drawing of a Wardley map, for thumbnails and illustrations.
// Same plane as the canvas and export (geometry.ts): x = evolution, y = 1 − visibility.

import { type CSSProperties, memo, useId, useMemo } from 'react';
import { parseOWM } from '@wardley-canvas/core/parser/owm';
import { type MapElement, type WardleyMap } from '@wardley-canvas/core/domain/types';
import { LH, LW, pipelineBox, toSvgX, toSvgY } from '@/renderer/geometry';
import { elementMarks, type MarkFill, type MarkPrim } from '@/renderer/element-marks';
import './map-preview.css';

/** Resolve a mark's fill role to a themeable value (the hatch pattern is per-preview). */
function previewFill(role: MarkFill | undefined, hatchId: string): string {
  switch (role) {
    case 'surface':
      return 'var(--wardley-fill)';
    case 'ink':
      return 'var(--wardley-stroke)';
    case 'build':
      return 'var(--wardley-build)';
    case 'buy':
      return 'var(--wardley-buy)';
    case 'outsource':
      return 'var(--wardley-outsource)';
    case 'hatch':
      return `url(#${hatchId})`;
    case 'none':
    case undefined:
      return 'none';
  }
}

/** One mark primitive, styled for the preview (highlight accents the body). */
function PreviewMark({ p, hatchId, hl }: { p: MarkPrim; hatchId: string; hl: boolean }) {
  const accent = hl && p.body;
  const style: CSSProperties = {
    fill: previewFill(p.fill, hatchId),
    stroke: p.stroke === false ? 'none' : accent ? 'var(--accent)' : 'var(--wardley-stroke)',
    strokeWidth: p.strokeWidth ?? 2,
  };
  switch (p.shape) {
    case 'circle':
      return <circle style={style} cx={p.cx} cy={p.cy} r={p.r} />;
    case 'rect':
      return <rect style={style} x={p.x} y={p.y} width={p.w} height={p.h} rx={p.rx} />;
    case 'polygon':
      return <polygon style={style} points={(p.pts ?? []).map(([x, y]) => `${x},${y}`).join(' ')} />;
    case 'line':
      return <line style={style} x1={p.x1} y1={p.y1} x2={p.x2} y2={p.y2} />;
  }
}

/** The element's marks, scaled from the map plane's base radius (10) up to the preview's size. */
function PreviewElement({
  el,
  k,
  hatchId,
  hl,
}: {
  el: MapElement;
  k: number;
  hatchId: string;
  hl: boolean;
}) {
  const x = toSvgX(el.evolution);
  const y = toSvgY(el.visibility);
  // Base marks are drawn at radius 10; the canvas circle here is 12·k, so scale to match.
  const s = 1.2 * k;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {elementMarks(el, 0, 0).map((p, i) => (
        <PreviewMark key={i} p={p} hatchId={hatchId} hl={hl} />
      ))}
    </g>
  );
}

export interface MapPreviewProps {
  /** A map, or maps-as-code source to parse. */
  map?: WardleyMap;
  source?: string;
  /** Draw component names (off for tiny thumbnails). */
  labels?: boolean;
  /** Draw the stage names under the axis. */
  stageLabels?: boolean;
  /** Element names to emphasise (drawn in the accent colour). */
  highlight?: string[];
  /**
   * Bigger shapes and labels for drawings shown small: 'sm' for card-sized thumbnails
   * (about 340px wide), true for the smallest sketches (about 200px wide).
   */
  compact?: boolean | 'sm';
  /** Accessible description; without it the drawing is decorative. */
  title?: string;
  className?: string;
}

const PAD = { left: 24, right: 24, top: 24, bottom: 24 };
/** Labels of elements this far right are drawn to their left, so they stay inside the frame. */
const LABEL_FLIP = 0.82;

function parseSource(source: string): WardleyMap | null {
  try {
    return parseOWM(source).map;
  } catch {
    return null;
  }
}

export const MapPreview = memo(function MapPreview({
  map: given,
  source,
  labels = true,
  stageLabels = false,
  highlight = [],
  compact = false,
  title,
  className,
}: MapPreviewProps) {
  const map = useMemo(
    () => given ?? (source !== undefined ? parseSource(source) : null),
    [given, source],
  );
  // Small drawings shrink the map plane: enlarge the marks just enough to stay legible
  const k = compact === 'sm' ? 1.6 : compact ? 2.6 : 1;
  const bottom = PAD.bottom + (stageLabels ? 28 * k + 12 : 0);
  // Room above the top row for its labels
  const top = PAD.top + 20 * k;
  const w = LW + PAD.left + PAD.right;
  const h = LH + top + bottom;
  const arrowId = `mp-arrow-${useId().replace(/:/g, '')}`;
  const hatchId = `mp-hatch-${useId().replace(/:/g, '')}`;
  const hl = new Set(highlight.map((n) => n.toLowerCase()));

  if (!map) return null;
  const byId = new Map(map.elements.map((e) => [e.id, e]));
  const [b0 = 0.25, b1 = 0.5, b2 = 0.75] = map.stageBoundaries;
  const bounds = [0, b0, b1, b2, 1];

  return (
    <svg
      className={[
        'map-preview',
        compact && 'map-preview--compact',
        compact === 'sm' && 'map-preview--compact-sm',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      viewBox={`${-PAD.left} ${-top} ${w} ${h}`}
      preserveAspectRatio="xMidYMid meet"
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <defs>
        <marker
          id={arrowId}
          viewBox="0 0 10 10"
          refX="9"
          refY="5"
          markerWidth="7"
          markerHeight="7"
          orient="auto-start-reverse"
        >
          <path d="M0,0 L10,5 L0,10 z" className="map-preview__arrowhead" />
        </marker>
        <pattern
          id={hatchId}
          width={4}
          height={4}
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <line x1={0} y1={0} x2={0} y2={4} stroke="var(--wardley-stroke)" strokeWidth={1} />
        </pattern>
      </defs>
      <rect x={0} y={0} width={LW} height={LH} className="map-preview__plane" />
      {[b0, b1, b2].map((b, i) => (
        <line key={i} className="map-preview__stage" x1={b * LW} y1={0} x2={b * LW} y2={LH} />
      ))}
      <line className="map-preview__axis" x1={0} y1={0} x2={0} y2={LH} />
      <line className="map-preview__axis" x1={0} y1={LH} x2={LW} y2={LH} />
      {stageLabels &&
        map.evolutionLabels.map((label, i) => (
          <text
            key={label + i}
            className="map-preview__stage-label"
            x={(((bounds[i] ?? 0) + (bounds[i + 1] ?? 1)) / 2) * LW}
            y={LH + 34 * k}
            textAnchor="middle"
          >
            {label}
          </text>
        ))}

      {map.pipelines.map((p) => {
        const parent = byId.get(p.parentElementId);
        if (!parent) return null;
        return (
          <rect
            key={p.id}
            className="map-preview__pipeline"
            x={toSvgX(p.startEvolution)}
            y={pipelineBox(toSvgY(parent.visibility)).top}
            width={toSvgX(p.endEvolution) - toSvgX(p.startEvolution)}
            height={pipelineBox(toSvgY(parent.visibility)).height}
            rx={10 * k}
          />
        );
      })}

      {map.dependencies.map((d) => {
        const a = byId.get(d.fromId);
        const b = byId.get(d.toId);
        if (!a || !b) return null;
        return (
          <line
            key={d.id}
            className={`map-preview__dep${d.kind === 'flow' ? ' map-preview__dep--flow' : ''}`}
            x1={toSvgX(a.evolution)}
            y1={toSvgY(a.visibility)}
            x2={toSvgX(b.evolution)}
            y2={toSvgY(b.visibility)}
          />
        );
      })}

      {map.evolutions.map((ev) => {
        const el = byId.get(ev.elementId);
        if (!el) return null;
        const y = toSvgY(el.visibility);
        const x1 = toSvgX(el.evolution) + 16 * k;
        const x2 = toSvgX(ev.targetEvolution) - 14 * k;
        if (x2 - x1 < 4) return null;
        return (
          <g key={ev.id}>
            <line
              className="map-preview__evolve"
              x1={x1}
              y1={y}
              x2={x2}
              y2={y}
              markerEnd={`url(#${arrowId})`}
            />
            <circle
              className="map-preview__ghost"
              cx={toSvgX(ev.targetEvolution)}
              cy={y}
              r={12 * k}
            />
          </g>
        );
      })}

      {map.elements.map((el) => {
        const x = toSvgX(el.evolution);
        const y = toSvgY(el.visibility);
        const on = hl.has(el.name.toLowerCase());
        return (
          <g key={el.id}>
            <PreviewElement el={el} k={k} hatchId={hatchId} hl={on} />
            {labels && (
              <text
                className="map-preview__label"
                x={el.evolution > LABEL_FLIP ? x - 18 * k : x + 18 * k}
                y={y - 14 * k}
                textAnchor={el.evolution > LABEL_FLIP ? 'end' : 'start'}
              >
                {el.name}
              </text>
            )}
          </g>
        );
      })}

      {map.annotations.map((a) =>
        typeof a.number === 'number' ? (
          <g key={a.id}>
            <circle className="map-preview__note" cx={toSvgX(a.x)} cy={toSvgY(a.y)} r={16 * k} />
            <text
              className="map-preview__note-num"
              x={toSvgX(a.x)}
              y={toSvgY(a.y) + 7 * k}
              textAnchor="middle"
            >
              {a.number}
            </text>
          </g>
        ) : null,
      )}
    </svg>
  );
});
