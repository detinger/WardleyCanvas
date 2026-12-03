import {
  Anchor,
  Circle,
  GripVertical,
  PanelLeftClose,
  PanelLeftOpen,
  Square,
  StickyNote,
} from 'lucide-react';
import { type DragEvent, type ReactNode } from 'react';
import { type Id, type WardleyMap } from '@wardley-canvas/core/domain/types';
import { PALETTE_MIME, type PaletteKind } from '../canvas/palette-dnd';
import { ResizeHandle } from './ResizeHandle';

const PALETTE: { kind: PaletteKind; label: string; hint: string; icon: ReactNode }[] = [
  { kind: 'anchor', label: 'Anchor', hint: 'User or stakeholder', icon: <Anchor size={15} /> },
  {
    kind: 'component',
    label: 'Component',
    hint: 'Capability or activity',
    icon: <Circle size={15} />,
  },
  { kind: 'submap', label: 'Submap', hint: 'Links to another map', icon: <Square size={15} /> },
  { kind: 'note', label: 'Note', hint: 'Free-text annotation', icon: <StickyNote size={15} /> },
];

/** Start a palette drag: the canvas reads the kind on drop and places it under the pointer */
function startPaletteDrag(e: DragEvent, kind: PaletteKind) {
  e.dataTransfer.setData(PALETTE_MIME, kind);
  e.dataTransfer.effectAllowed = 'copy';
}

function stage(map: WardleyMap, evolution: number): string {
  const [b0, b1, b2] = map.stageBoundaries;
  return map.evolutionLabels[evolution < b0 ? 0 : evolution < b1 ? 1 : evolution < b2 ? 2 : 3];
}

export interface OutlinePaneProps {
  map: WardleyMap;
  selectedIds: Id[];
  onSelect: (id: Id) => void;
  /** Add an item without a pointer (click or Enter on a palette entry) */
  onAdd: (kind: PaletteKind) => void;
  collapsed: boolean;
  onToggle: () => void;
  onResize: (deltaX: number) => void;
}

/**
 * Left pane: a palette of things to add (drag onto the map, or click to place) and an outline of
 * every element and dependency, synchronised with the selection, so the map never depends on
 * canvas geometry alone. Collapses to a rail; its inner edge is drag-resizable.
 */
export function OutlinePane({
  map,
  selectedIds,
  onSelect,
  onAdd,
  collapsed,
  onToggle,
  onResize,
}: OutlinePaneProps) {
  if (collapsed) {
    return (
      <aside className="pane-rail" data-side="left" aria-label="Outline and palette (collapsed)">
        <button
          type="button"
          className="pane-icon-btn"
          aria-label="Show outline and palette"
          title="Show outline and palette"
          onClick={onToggle}
        >
          <PanelLeftOpen size={16} />
        </button>
        {/* The palette stays usable while the pane is collapsed: drag an icon onto the map */}
        <ul className="pane-rail__palette" aria-label="Add to map">
          {PALETTE.map((p) => (
            <li key={p.kind}>
              <button
                type="button"
                className="pane-icon-btn pane-rail__palette-item"
                draggable
                onDragStart={(e) => startPaletteDrag(e, p.kind)}
                onClick={() => onAdd(p.kind)}
                aria-label={`Add ${p.label.toLowerCase()}`}
                title={`${p.label}: drag onto the map, or click to add`}
              >
                {p.icon}
              </button>
            </li>
          ))}
        </ul>
        <span className="pane-rail__label">Outline</span>
      </aside>
    );
  }

  const names = new Map(map.elements.map((e) => [e.id, e.name]));
  // Most visible first: reads top-down like the map
  const elements = [...map.elements].sort(
    (a, b) => b.visibility - a.visibility || a.name.localeCompare(b.name),
  );

  return (
    <aside className="pane pane--left" aria-label="Outline and palette">
      <header className="pane__header">
        <h2>Outline</h2>
        <button
          type="button"
          className="pane-icon-btn"
          aria-label="Hide outline and palette"
          title="Hide outline and palette"
          onClick={onToggle}
        >
          <PanelLeftClose size={16} />
        </button>
      </header>
      <div className="pane__body">
        <section aria-labelledby="palette-heading" className="pane-section">
          <h3 id="palette-heading" className="pane-section__title">
            Add to map
          </h3>
          <ul className="palette">
            {PALETTE.map((p) => (
              <li key={p.kind}>
                <button
                  type="button"
                  className="palette__item"
                  draggable
                  onDragStart={(e) => startPaletteDrag(e, p.kind)}
                  onClick={() => onAdd(p.kind)}
                  aria-label={`Add ${p.label.toLowerCase()}`}
                  title="Drag onto the map, or click to add"
                >
                  <GripVertical size={14} className="palette__grip" aria-hidden="true" />
                  <span className="palette__icon" aria-hidden="true">
                    {p.icon}
                  </span>
                  <span className="palette__text">
                    <span className="palette__label">{p.label}</span>
                    <span className="palette__hint">{p.hint}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <p className="pane-hint">
            Drag an item onto the map. To add a dependency, drag from the dot under an element to
            the element it depends on.
          </p>
        </section>

        <nav aria-label="Map outline" className="pane-section">
          <h3 className="pane-section__title">
            {map.elements.length} elements · {map.dependencies.length} dependencies
          </h3>
          {elements.length === 0 ? (
            <p className="pane-hint">No elements yet. Press A to add an anchor.</p>
          ) : (
            <ul className="outline">
              {elements.map((el) => {
                const deps = map.dependencies.filter((d) => d.fromId === el.id);
                const selected = selectedIds.includes(el.id);
                return (
                  <li key={el.id}>
                    <button
                      type="button"
                      className="outline__item"
                      onClick={() => onSelect(el.id)}
                      aria-current={selected ? 'true' : undefined}
                    >
                      <span className="outline__name">{el.name}</span>
                      <span className="outline__meta">
                        {el.kind} · {stage(map, el.evolution)} · visibility{' '}
                        {el.visibility.toFixed(2)}
                        {el.inertia ? ' · inertia' : ''}
                      </span>
                    </button>
                    {deps.length > 0 && (
                      <ul aria-label={`${el.name} depends on`} className="outline__deps">
                        {deps.map((d) => (
                          <li key={d.id}>
                            <button
                              type="button"
                              className="outline__dep"
                              onClick={() => onSelect(d.id)}
                              aria-current={selectedIds.includes(d.id) ? 'true' : undefined}
                            >
                              {d.kind === 'flow' ? 'flows to' : 'depends on'}{' '}
                              {names.get(d.toId) ?? '?'}
                              {d.label ? ` (${d.label})` : ''}
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </nav>
      </div>
      <ResizeHandle side="right" ariaLabel="Resize outline and palette" onResize={onResize} />
    </aside>
  );
}
