// Maps are stored in this browser's localStorage, one entry per map, and saved on every change.

import {
  type WardleyMap,
  type Id,
  makeNewMap,
  generateId,
} from '@wardley-canvas/core/domain/types';

export const MAPS_STORAGE_KEY = 'wardleyStudio.maps';

/** Stored shape per map. Older entries may also carry a `versions` list, which is ignored. */
type StoreShape = Record<Id, { current: WardleyMap }>;

function readStore(): StoreShape {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(MAPS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as StoreShape) : {};
  } catch {
    return {};
  }
}

function writeStore(store: StoreShape): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(MAPS_STORAGE_KEY, JSON.stringify(store));
}

/** Every saved map, most recently updated first (one storage read). */
export function loadAllMaps(): WardleyMap[] {
  return Object.values(readStore())
    .map((entry) => entry.current)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function loadMap(id: Id): WardleyMap | null {
  return readStore()[id]?.current ?? null;
}

export function saveMap(map: WardleyMap): void {
  const store = readStore();
  store[map.id] = { current: { ...map, updatedAt: new Date().toISOString() } };
  writeStore(store);
}

export function renameMap(id: Id, title: string): void {
  const map = loadMap(id);
  if (map) saveMap({ ...map, title });
}

export function deleteMap(id: Id): void {
  const store = readStore();
  delete store[id];
  writeStore(store);
}

/** Every map. Learning progress, practice maps and preferences are kept. */
export function clearAllMaps(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(MAPS_STORAGE_KEY);
}

/** Create and persist a brand-new map. */
export function createMap(title = 'Untitled Map'): WardleyMap {
  const map = makeNewMap(generateId('map'), title);
  saveMap(map);
  return map;
}
