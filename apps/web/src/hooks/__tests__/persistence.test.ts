import { describe, it, expect, beforeEach } from 'vitest';
import { installMemoryStorage } from '@wardley-canvas/core/tests/memory-storage';
import {
  createMap,
  loadMap,
  saveMap,
  loadAllMaps,
  renameMap,
  deleteMap,
  clearAllMaps,
  MAPS_STORAGE_KEY,
} from '../use-persistence';
import { sampleMap } from '@wardley-canvas/core/tests/factories';

beforeEach(() => {
  installMemoryStorage();
});

describe('map store', () => {
  it('create → load → list → delete', () => {
    const m = createMap('Hello');
    expect(loadMap(m.id)?.title).toBe('Hello');
    expect(loadAllMaps().map((x) => x.id)).toEqual([m.id]);
    deleteMap(m.id);
    expect(loadMap(m.id)).toBeNull();
    expect(loadAllMaps()).toEqual([]);
  });

  it('saves edits and renames in place', () => {
    const m = sampleMap();
    saveMap(m);
    saveMap({ ...m, title: 'edited' });
    expect(loadMap(m.id)?.title).toBe('edited');
    renameMap(m.id, 'renamed');
    expect(loadMap(m.id)?.title).toBe('renamed');
    expect(loadMap(m.id)?.elements).toEqual(m.elements);
  });

  it('lists the most recently updated map first', () => {
    const a = sampleMap();
    saveMap({ ...a, id: 'a' });
    saveMap({ ...a, id: 'b' });
    const store = JSON.parse(window.localStorage.getItem(MAPS_STORAGE_KEY)!) as Record<
      string,
      { current: { updatedAt: string } }
    >;
    store.a!.current.updatedAt = '2030-01-01T00:00:00.000Z';
    window.localStorage.setItem(MAPS_STORAGE_KEY, JSON.stringify(store));
    expect(loadAllMaps().map((x) => x.id)).toEqual(['a', 'b']);
  });

  it('clearing removes every map', () => {
    createMap('One');
    createMap('Two');
    clearAllMaps();
    expect(loadAllMaps()).toEqual([]);
  });

  it('survives a corrupt store without throwing', () => {
    window.localStorage.setItem(MAPS_STORAGE_KEY, '{broken');
    expect(loadAllMaps()).toEqual([]);
    expect(loadMap('x')).toBeNull();
  });
});
