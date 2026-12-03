import { describe, it, expect } from 'vitest';
import { toSvgX, toSvgY, fromSvgX, fromSvgY } from '../geometry';

const TOL = 1e-9;

// Small deterministic PRNG so the property test is reproducible
function rng(seed: number) {
  return () => (seed = (seed * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32;
}

describe('domain ↔ SVG mapping', () => {
  it('round-trips every normalized coordinate', () => {
    const r = rng(1);
    for (let i = 0; i < 1000; i++) {
      const ev = r(),
        vis = r();
      expect(Math.abs(fromSvgX(toSvgX(ev)) - ev)).toBeLessThan(TOL);
      expect(Math.abs(fromSvgY(toSvgY(vis)) - vis)).toBeLessThan(TOL);
    }
  });

  it('puts visible things at the top and commodity on the right', () => {
    expect(toSvgY(1)).toBe(0);
    expect(toSvgY(0)).toBe(600);
    expect(toSvgX(1)).toBe(1000);
  });

  it('clamps points outside the plot', () => {
    expect(fromSvgX(-50)).toBe(0);
    expect(fromSvgY(-50)).toBe(1);
    expect(fromSvgX(5000)).toBe(1);
  });
});

describe('trimLineEnd', async () => {
  const { trimLineEnd } = await import('../geometry');
  it('pulls the end back along the line by the inset', () => {
    const p = trimLineEnd(0, 0, 100, 0, 10);
    expect(p).toEqual({ x: 90, y: 0 });
    const q = trimLineEnd(0, 0, 30, 40, 5);
    expect(Math.hypot(q.x - 30, q.y - 40)).toBeCloseTo(5, 9);
  });
  it('leaves very short lines alone', () => {
    expect(trimLineEnd(0, 0, 3, 0, 10)).toEqual({ x: 3, y: 0 });
  });
});
