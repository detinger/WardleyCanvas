// The left-pane palette: the constructs a user can drag onto the canvas (or click to add). Each
// item is either an element preset (a kind, with an optional sourcing shade or inertia barrier) or
// a note. Dragging carries the item's id; the canvas looks it up on drop. This spec is the single
// source of truth for both the palette UI (OutlinePane) and the drop/add handlers (EditorLayout).

import { type ComponentType, type MapElementKind } from '@wardley-canvas/core/domain/types';

export const PALETTE_MIME = 'application/x-wardley-palette';

/** The element a palette item creates (beyond its position). */
export interface ElementPreset {
  kind: MapElementKind;
  componentType?: ComponentType;
  sourcing?: 'build' | 'buy' | 'outsource';
  inertia?: boolean;
}

export interface PaletteItem {
  id: string;
  label: string;
  hint: string;
  /** Element to create; omitted for the note item. */
  preset?: ElementPreset;
  /** The note item carries no element preset. */
  note?: boolean;
  /** The pipeline item creates a parent component plus a pipeline box beneath it. */
  pipeline?: boolean;
  /** Default name for a created element. */
  defaultName?: string;
}

export const PALETTE_ITEMS: readonly PaletteItem[] = [
  {
    id: 'anchor',
    label: 'Anchor',
    hint: 'User or stakeholder',
    preset: { kind: 'anchor' },
    defaultName: 'User',
  },
  {
    id: 'component',
    label: 'Component',
    hint: 'Capability or activity',
    preset: { kind: 'component' },
    defaultName: 'Component',
  },
  {
    id: 'market',
    label: 'Market',
    hint: 'Competing providers',
    preset: { kind: 'market' },
    defaultName: 'Market',
  },
  {
    id: 'ecosystem',
    label: 'Ecosystem',
    hint: 'Open ecosystem of contributors',
    preset: { kind: 'ecosystem' },
    defaultName: 'Ecosystem',
  },
  {
    id: 'build',
    label: 'Build',
    hint: 'Built in-house',
    preset: { kind: 'component', sourcing: 'build' },
    defaultName: 'Build component',
  },
  {
    id: 'buy',
    label: 'Buy',
    hint: 'Bought off the shelf',
    preset: { kind: 'component', sourcing: 'buy' },
    defaultName: 'Buy component',
  },
  {
    id: 'outsource',
    label: 'Outsource',
    hint: 'Outsourced to a third party',
    preset: { kind: 'component', sourcing: 'outsource' },
    defaultName: 'Outsource component',
  },
  {
    id: 'inertia',
    label: 'Inertia',
    hint: 'Component that resists change',
    preset: { kind: 'component', inertia: true },
    defaultName: 'Component',
  },
  {
    id: 'pipeline',
    label: 'Pipeline',
    hint: 'Component with sub-stages',
    preset: { kind: 'component' },
    pipeline: true,
    defaultName: 'Pipeline',
  },
  {
    id: 'submap',
    label: 'Submap',
    hint: 'Links to another map',
    preset: { kind: 'submap' },
    defaultName: 'Submap',
  },
  { id: 'note', label: 'Note', hint: 'Free-text annotation', note: true },
];

export function paletteItemById(id: string): PaletteItem | undefined {
  return PALETTE_ITEMS.find((p) => p.id === id);
}
