// A small, static, read-only drawing of a Wardley map, for thumbnails and illustrations.
// Same plane as the canvas and export (geometry.ts): x = evolution, y = 1 − visibility.

import { memo, useId, useMemo } from 'react';
import { parseOWM } from '@wardley-canvas/core/parser/owm';
import { type WardleyMap } from '@wardley-canvas/core/domain/types';
import { LH, LW, pipelineBox, toSvgX, toSvgY } from '@/renderer/geometry';
import './map-preview.css';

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
        const cls = `map-preview__el${on ? ' map-preview__el--hl' : ''}`;
        return (
          <g key={el.id}>
            {el.inertia && <circle className="map-preview__inertia" cx={x} cy={y} r={20 * k} />}
            {el.kind === 'anchor' ? (
              <polygon
                className={cls}
                points={`${x},${y - 15 * k} ${x + 15 * k},${y} ${x},${y + 15 * k} ${x - 15 * k},${y}`}
              />
            ) : el.kind === 'submap' ? (
              <rect
                className={cls}
                x={x - 12 * k}
                y={y - 12 * k}
                width={24 * k}
                height={24 * k}
                rx={4 * k}
              />
            ) : (
              <circle className={cls} cx={x} cy={y} r={12 * k} />
            )}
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
