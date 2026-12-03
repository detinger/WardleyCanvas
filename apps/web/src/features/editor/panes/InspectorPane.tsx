import { PanelRightClose, PanelRightOpen } from 'lucide-react';
import { type ReactNode } from 'react';
import { ResizeHandle } from './ResizeHandle';

export interface InspectorPaneProps {
  /** Shown in the header: what the inspector is currently about */
  title: string;
  collapsed: boolean;
  onToggle: () => void;
  onResize: (deltaX: number) => void;
  children: ReactNode;
}

/**
 * Right pane: the map inspector. Collapses to a rail with a vertical label; its inner (left) edge
 * is drag-resizable (as in SEM Lab).
 */
export function InspectorPane({
  title,
  collapsed,
  onToggle,
  onResize,
  children,
}: InspectorPaneProps) {
  if (collapsed) {
    return (
      <aside className="pane-rail" data-side="right" aria-label="Inspector (collapsed)">
        <button
          type="button"
          className="pane-icon-btn"
          aria-label="Show inspector"
          title="Show inspector"
          onClick={onToggle}
        >
          <PanelRightOpen size={16} />
        </button>
        <span className="pane-rail__label">Inspector</span>
      </aside>
    );
  }
  return (
    <div className="pane pane--right">
      <ResizeHandle side="left" ariaLabel="Resize inspector" onResize={onResize} />
      <header className="pane__header">
        <h2 title={title}>{title}</h2>
        <button
          type="button"
          className="pane-icon-btn"
          aria-label="Hide inspector"
          title="Hide inspector"
          onClick={onToggle}
        >
          <PanelRightClose size={16} />
        </button>
      </header>
      {children}
    </div>
  );
}
