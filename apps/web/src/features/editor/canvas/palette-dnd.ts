// Drag-and-drop payload for the palette in the left pane: dragging an item onto the canvas adds
// that kind of element (or a note) where it is dropped.

export const PALETTE_MIME = 'application/x-wardley-palette';

export type PaletteKind = 'anchor' | 'component' | 'submap' | 'note';

export const PALETTE_KINDS: readonly PaletteKind[] = ['anchor', 'component', 'submap', 'note'];

export function isPaletteKind(v: string): v is PaletteKind {
  return (PALETTE_KINDS as readonly string[]).includes(v);
}
