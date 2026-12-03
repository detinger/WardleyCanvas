// The challenge's own right-hand pane, beside the full-size practice editor: same model as the
// editor's side panes (collapses to a rail, drag or arrow-key resizable, remembered).

import * as React from 'react';
import { PanelRightClose, PanelRightOpen } from 'lucide-react';
import { ResizeHandle } from '@/features/editor/panes/ResizeHandle';

const STORAGE_KEY = 'wardleyStudio.challengePane';
const WIDTH = { min: 280, max: 640, initial: 330 } as const;

interface PaneState {
  open: boolean;
  width: number;
}

const clampWidth = (w: number) => Math.min(WIDTH.max, Math.max(WIDTH.min, w));

function read(): PaneState {
  try {
    const v = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}') as Partial<
      Record<keyof PaneState, unknown>
    >;
    return {
      open: typeof v.open === 'boolean' ? v.open : true,
      width: typeof v.width === 'number' ? clampWidth(v.width) : WIDTH.initial,
    };
  } catch {
    return { open: true, width: WIDTH.initial };
  }
}

export function useChallengePane(): [PaneState, (patch: Partial<PaneState>) => void] {
  const [state, setState] = React.useState(read);
  const update = React.useCallback((patch: Partial<PaneState>) => {
    setState((s) => {
      const next = { ...s, ...patch, width: clampWidth(patch.width ?? s.width) };
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Not remembering the layout is acceptable.
      }
      return next;
    });
  }, []);
  return [state, update];
}

export function ChallengePane({
  title,
  open,
  width,
  onToggle,
  onResize,
  footer,
  children,
}: {
  title: string;
  open: boolean;
  width: number;
  onToggle: () => void;
  onResize: (deltaX: number) => void;
  footer?: React.ReactNode;
  children: React.ReactNode;
}) {
  if (!open) {
    return (
      <aside
        className="pane-rail challenge-rail"
        data-side="right"
        aria-label="Challenge (collapsed)"
      >
        <button
          type="button"
          className="pane-icon-btn"
          aria-label="Show challenge"
          title="Show challenge"
          onClick={onToggle}
        >
          <PanelRightOpen size={16} />
        </button>
        <span className="pane-rail__label">Challenge</span>
      </aside>
    );
  }
  return (
    <aside className="pane pane--right challenge-pane" aria-label="Challenge" style={{ width }}>
      <ResizeHandle side="left" ariaLabel="Resize challenge pane" onResize={onResize} />
      <header className="pane__header">
        <h2 className="challenge-pane__title" title={title}>
          {title}
        </h2>
        <button
          type="button"
          className="pane-icon-btn"
          aria-label="Hide challenge"
          title="Hide challenge"
          onClick={onToggle}
        >
          <PanelRightClose size={16} />
        </button>
      </header>
      <div className="challenge-pane__body">{children}</div>
      {footer && <footer className="challenge-pane__footer">{footer}</footer>}
    </aside>
  );
}
