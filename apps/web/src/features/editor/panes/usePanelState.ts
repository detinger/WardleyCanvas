import { useCallback, useState } from 'react';

export const PANELS_STORAGE_KEY = 'wardleyStudio.editorPanels';
/** Practice editors (learning challenges) remember their own layout. */
export const PRACTICE_PANELS_STORAGE_KEY = 'wardleyStudio.practicePanels';

export interface PanelState {
  outlineOpen: boolean;
  outlineWidth: number;
  inspectorOpen: boolean;
  inspectorWidth: number;
}

/** The outline/palette starts as a rail; the inspector starts open because editing happens there. */
export const DEFAULT_PANELS: PanelState = {
  outlineOpen: false,
  outlineWidth: 280,
  inspectorOpen: true,
  inspectorWidth: 420,
};

/** In a challenge the right side also holds the challenge pane, so the inspector starts narrow. */
export const PRACTICE_DEFAULT_PANELS: PanelState = {
  ...DEFAULT_PANELS,
  inspectorWidth: 320,
};

export const OUTLINE_WIDTH = { min: 200, max: 480 } as const;
export const INSPECTOR_WIDTH = { min: 300, max: 640 } as const;

const clamp = (v: number, r: { min: number; max: number }): number =>
  Math.min(r.max, Math.max(r.min, v));

function read(key: string, defaults: PanelState): PanelState {
  const DEFAULT_PANELS = defaults;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return DEFAULT_PANELS;
    const v = JSON.parse(raw) as Partial<Record<keyof PanelState, unknown>>;
    const bool = (x: unknown, d: boolean): boolean => (typeof x === 'boolean' ? x : d);
    const num = (x: unknown, d: number): number =>
      typeof x === 'number' && Number.isFinite(x) ? x : d;
    return {
      outlineOpen: bool(v.outlineOpen, DEFAULT_PANELS.outlineOpen),
      outlineWidth: clamp(num(v.outlineWidth, DEFAULT_PANELS.outlineWidth), OUTLINE_WIDTH),
      inspectorOpen: bool(v.inspectorOpen, DEFAULT_PANELS.inspectorOpen),
      inspectorWidth: clamp(num(v.inspectorWidth, DEFAULT_PANELS.inspectorWidth), INSPECTOR_WIDTH),
    };
  } catch {
    return DEFAULT_PANELS;
  }
}

/**
 * Editor side panes (outline + palette on the left, inspector on the right): open/closed and
 * width, remembered in localStorage so they stay as left across maps and reloads. Never fatal if
 * storage is unavailable: the panes then use their defaults.
 */
export function usePanelState(
  storageKey: string = PANELS_STORAGE_KEY,
  defaults: PanelState = DEFAULT_PANELS,
): [PanelState, (update: (s: PanelState) => Partial<PanelState>) => void] {
  const [state, setState] = useState(() => read(storageKey, defaults));
  const update = useCallback(
    (fn: (s: PanelState) => Partial<PanelState>) => {
      setState((current) => {
        const next = { ...current, ...fn(current) };
        next.outlineWidth = clamp(next.outlineWidth, OUTLINE_WIDTH);
        next.inspectorWidth = clamp(next.inspectorWidth, INSPECTOR_WIDTH);
        try {
          window.localStorage.setItem(storageKey, JSON.stringify(next));
        } catch {
          // Not remembering the layout is acceptable.
        }
        return next;
      });
    },
    [storageKey],
  );
  return [state, update];
}
