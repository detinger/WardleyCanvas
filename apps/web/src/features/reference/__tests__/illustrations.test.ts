import { describe, expect, it } from 'vitest';
import { parseOWM } from '@wardley-canvas/core/parser/owm';
import { CLIMATE_CATALOG } from '@wardley-canvas/core/analysis/climate-catalog';
import { GAMEPLAY_CATALOG } from '@wardley-canvas/core/analysis/gameplay-catalog';
import {
  ANATOMY_SKETCH,
  CLIMATE_SKETCHES,
  GAMEPLAY_SKETCHES,
  NOTATION_SKETCHES,
  STAGE_SKETCH,
  type Illustration,
} from '../illustrations';

const all: [string, Illustration][] = [
  ...Object.entries(NOTATION_SKETCHES),
  ...Object.entries(CLIMATE_SKETCHES),
  ...Object.entries(GAMEPLAY_SKETCHES),
  ['stages', { source: STAGE_SKETCH }],
  ['anatomy', { source: ANATOMY_SKETCH }],
];

describe('reference illustrations', () => {
  it.each(all)('%s parses cleanly and highlights elements that exist', (_, ill) => {
    const result = parseOWM(ill.source);
    expect(result.hasErrors).toBe(false);
    expect(result.unsupported).toEqual([]);
    expect(result.map.elements.length).toBeGreaterThan(0);
    const names = result.map.elements.map((e) => e.name);
    for (const h of ill.highlight ?? []) expect(names).toContain(h);
  });

  it('covers every climatic pattern and gameplay in the catalogs', () => {
    expect(Object.keys(CLIMATE_SKETCHES).sort()).toEqual(CLIMATE_CATALOG.map((e) => e.id).sort());
    expect(Object.keys(GAMEPLAY_SKETCHES).sort()).toEqual(GAMEPLAY_CATALOG.map((e) => e.id).sort());
  });

  it('notation sketches draw what they name', () => {
    const map = (k: string) => parseOWM(NOTATION_SKETCHES[k]!.source).map;
    expect(map('Inertia').elements[0]?.inertia).toBe(true);
    expect(map('Evolve').evolutions).toHaveLength(1);
    expect(map('Pipeline').pipelines).toHaveLength(1);
    expect(map('Flow').dependencies[0]?.kind).toBe('flow');
    expect(map('Note / annotation').annotations).toHaveLength(1);
  });
});
