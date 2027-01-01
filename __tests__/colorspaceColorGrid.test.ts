import { describe, it, expect } from 'vitest';
import { buildGrid } from '@/lib/colorspace/grid';
import { buildColorGrid } from '@/lib/colorspace/colorGrid';

describe('buildColorGrid', () => {
  it('skips out-of-gamut points, so it holds fewer dots than the full grid', () => {
    const colored = buildColorGrid(10);
    expect(colored.length).toBeGreaterThan(0);
    expect(colored.length).toBeLessThan(buildGrid(10).length);
  });

  it('gives every remaining point a displayable color', () => {
    for (const p of buildColorGrid(10)) {
      for (const v of [p.srgb.r, p.srgb.g, p.srgb.b]) {
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThanOrEqual(1);
      }
    }
  });

  it('keeps positions from the base grid, with dark at the top', () => {
    const colored = buildColorGrid(10);
    const topY = Math.max(...colored.map((p) => p.y));
    const bottomY = Math.min(...colored.map((p) => p.y));

    const avgL = (y: number) => {
      const row = colored.filter((p) => p.y === y);
      return row.reduce((sum, p) => sum + p.l, 0) / row.length;
    };
    expect(avgL(topY)).toBeLessThan(avgL(bottomY));
  });

  it('puts a true gray on the center axis when the grid size is odd', () => {
    const center = buildColorGrid(11).find((p) => p.a === 0.5 && p.b === 0.5 && p.l === 0.5);
    expect(center).toBeDefined();
    expect(center!.srgb.r).toBeCloseTo(center!.srgb.g, 5);
    expect(center!.srgb.g).toBeCloseTo(center!.srgb.b, 5);
  });

  it('shows more of the shape as the grid gets finer', () => {
    expect(buildColorGrid(16).length).toBeGreaterThan(buildColorGrid(10).length);
  });
});
