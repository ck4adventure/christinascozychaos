import { describe, it, expect } from 'vitest';
import { buildGrid } from '@/lib/colorspace/grid';

describe('buildGrid', () => {
  it('creates size^3 points', () => {
    expect(buildGrid(10)).toHaveLength(1000);
    expect(buildGrid(3)).toHaveLength(27);
  });

  it('puts the darkest layer at the top (highest y)', () => {
    const points = buildGrid(10);
    const maxY = Math.max(...points.map((p) => p.y));
    const minY = Math.min(...points.map((p) => p.y));

    expect(points.filter((p) => p.y === maxY).every((p) => p.l === 0)).toBe(true);
    expect(points.filter((p) => p.y === minY).every((p) => p.l === 1)).toBe(true);
  });

  it('is centered on the origin', () => {
    const points = buildGrid(10);
    const sum = points.reduce(
      (acc, p) => ({ x: acc.x + p.x, y: acc.y + p.y, z: acc.z + p.z }),
      { x: 0, y: 0, z: 0 },
    );
    expect(sum.x).toBeCloseTo(0);
    expect(sum.y).toBeCloseTo(0);
    expect(sum.z).toBeCloseTo(0);
  });

  it('respects spacing', () => {
    const points = buildGrid(2, 4);
    const xs = new Set(points.map((p) => p.x));
    expect([...xs].sort((m, n) => m - n)).toEqual([-2, 2]);
  });

  it('keeps l, a and b within 0..1', () => {
    for (const p of buildGrid(10)) {
      for (const v of [p.l, p.a, p.b]) {
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThanOrEqual(1);
      }
    }
  });

  it('handles a single-point grid without dividing by zero', () => {
    const [only] = buildGrid(1);
    expect(only).toEqual({ x: 0, y: 0, z: 0, l: 0.5, a: 0.5, b: 0.5 });
  });

  it('rejects invalid sizes', () => {
    expect(() => buildGrid(0)).toThrow(RangeError);
    expect(() => buildGrid(2.5)).toThrow(RangeError);
  });
});
