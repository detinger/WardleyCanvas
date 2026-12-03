import { GripVertical, PanelLeftClose, PanelLeftOpen, StickyNote } from 'lucide-react';
import { type DragEvent, type ReactNode } from 'react';
import { type Id, type WardleyMap } from '@wardley-canvas/core/domain/types';
import { PALETTE_ITEMS, PALETTE_MIME, type PaletteItem } from '../canvas/palette-dnd';
import { ElementGlyph } from '../canvas/nodes';
import { ResizeHandle } from './ResizeHandle';

/** A component with a pipeline box beneath it. */
function PipelineGlyph() {
  return (
    <svg width={18} height={18} viewBox="0 0 34 34" overflow="visible" aria-hidden="true">
      <circle
        cx={17}
        cy={11}
        r={6}
        style={{ fill: 'var(--wardley-fill)', stroke: 'var(--wardley-stroke)', strokeWidth: 2 }}
      />
      <rect
        x={5}
        y={20}
        width={24}
        height={9}
        rx={3}
        style={{
          fill: 'var(--primary-soft)',
          stroke: 'var(--primary)',
          strokeWidth: 1.5,
          strokeDasharray: '3 2',
        }}
      />
    </svg>
  );
}

/** The icon for a palette item: the actual element mark, a pipeline box, or a note glyph. */
function itemIcon(item: PaletteItem): ReactNode {
  if (item.pipeline) return <PipelineGlyph />;
  if (item.note || !item.preset) return <StickyNote size={15} />;
  return <ElementGlyph element={item.preset} size={18} />;
}

/** Start a palette drag: the canvas reads the item id on drop and places it under the pointer */
function startPaletteDrag(e: DragEvent, id: string) {
  e.dataTransfer.setData(PALETTE_MIME, id);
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
  /** Add an item without a pointer (click or Enter on a palette entry), by item id */
  onAdd: (itemId: string) => void;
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
          {PALETTE_ITEMS.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                className="pane-icon-btn pane-rail__palette-item"
                draggable
                onDragStart={(e) => startPaletteDrag(e, item.id)}
                onClick={() => onAdd(item.id)}
                aria-label={`Add ${item.label.toLowerCase()} — ${item.hint}`}
                title={`${item.label} — ${item.hint}. Drag onto the map, or click to add.`}
              >
                {itemIcon(item)}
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
            {PALETTE_ITEMS.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  className="palette__item"
                  draggable
                  onDragStart={(e) => startPaletteDrag(e, item.id)}
                  onClick={() => onAdd(item.id)}
                  aria-label={`Add ${item.label.toLowerCase()}`}
                  title="Drag onto the map, or click to add"
                >
                  <GripVertical size={14} className="palette__grip" aria-hidden="true" />
                  <span className="palette__icon" aria-hidden="true">
                    {itemIcon(item)}
                  </span>
                  <span className="palette__text">
                    <span className="palette__label">{item.label}</span>
                    <span className="palette__hint">{item.hint}</span>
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
