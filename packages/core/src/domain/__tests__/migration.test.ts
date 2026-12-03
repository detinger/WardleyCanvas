import { describe, it, expect } from 'vitest';
import { upgradeMap } from '../migration';
import { sampleMap } from '../../../tests/factories';

describe('upgradeMap', () => {
  it('accepts current-version maps unchanged', () => {
    const map = sampleMap();
    expect(upgradeMap(map)).toBe(map);
  });

  it('rejects non-objects and unknown versions', () => {
    expect(() => upgradeMap(null)).toThrow();
    expect(() => upgradeMap('x')).toThrow();
    expect(() => upgradeMap({ nodes: [] })).toThrow(/unsupported/);
    expect(() => upgradeMap({ schemaVersion: 99 })).toThrow(/unsupported/);
  });
});
