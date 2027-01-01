import { describe, it, expect } from 'vitest';
import { compile } from '@/lib/crochet/compile';
import { FIXTURES, SC_BASIC, WAFFLE } from '@/lib/crochet/fixtures';
import { isotonic, layout, spaceOut } from '@/lib/crochet/layout';
import type { Pattern } from '@/lib/crochet/types';

describe('isotonic', () => {
  it('leaves sorted input alone', () => {
    expect(isotonic([1, 2, 3])).toEqual([1, 2, 3]);
  });
  it('pools violators to their mean', () => {
    expect(isotonic([3, 1, 2])).toEqual([2, 2, 2]);
    expect(isotonic([1, 4, 2, 5])).toEqual([1, 3, 3, 5]);
  });
});

describe('spaceOut', () => {
  it('spreads stitches that want the same spot evenly around it', () => {
    expect(spaceOut([0, 0, 0, 0, 0], [1, 1, 1, 1, 1])).toEqual([-2, -1, 0, 1, 2]);
  });
  it('leaves well-spaced stitches where they are', () => {
    expect(spaceOut([0, 1, 2], [1, 1, 1])).toEqual([0, 1, 2]);
  });
});

describe('layout', () => {
  it.each(FIXTURES.map((p) => [p.id, p] as const))('%s: no overlaps and positive heights', (_id, p) => {
    const { fabric } = compile(p);
    const l = layout(fabric);
    for (const row of fabric.rows) {
      const laid = row.stitchIds.map((id) => l.stitches[id]).sort((a, b) => a.u - b.u);
      for (let i = 1; i < laid.length; i++) {
        const gap = laid[i].u - laid[i - 1].u;
        expect(gap).toBeGreaterThanOrEqual((laid[i].width + laid[i - 1].width) / 2 - 1e-9);
      }
      for (const s of laid) expect(s.vTop).toBeGreaterThan(s.vBase);
    }
  });

  it('keeps waffle rows level where posts sit beside plain stitches', () => {
    const { fabric } = compile(WAFFLE);
    const l = layout(fabric);
    for (const row of fabric.rows.slice(1)) {
      const tops = row.stitchIds
        .filter((id) => fabric.stitches[id].def !== 'tch')
        .map((id) => l.stitches[id].vTop);
      expect(Math.max(...tops) - Math.min(...tops)).toBeCloseTo(0);
    }
  });

  it('alternates direction each turned row', () => {
    const l = layout(compile(SC_BASIC).fabric);
    expect(l.rowDir.slice(0, 4)).toEqual([1, -1, 1, -1]);
  });

  it('stacks sc rows one sc-height apart', () => {
    const { fabric } = compile(SC_BASIC);
    const l = layout(fabric);
    const firstSc = (r: number) => l.stitches[fabric.rows[r].stitchIds[1]];
    expect(firstSc(1).vBase).toBeCloseTo(0.5);
    expect(firstSc(2).vBase).toBeCloseTo(1.5);
    expect(firstSc(3).vBase).toBeCloseTo(2.5);
  });

  it('fans a shell symmetrically over its base', () => {
    const shell: Pattern = {
      id: 'shell', name: 'shell', foundation: { kind: 'chain', count: 7 },
      rows: [{ face: 'RS', closure: 'turn', ops: [
        { kind: 'st', def: 'sc' }, { kind: 'skip', count: 2 },
        { kind: 'st', def: 'dc', count: 5, into: 'one' },
        { kind: 'skip', count: 2 }, { kind: 'st', def: 'sc' },
      ] }],
    };
    const { fabric } = compile(shell);
    const l = layout(fabric);
    const dcs = fabric.rows[1].stitchIds.slice(1, 6).map((id) => l.stitches[id]);
    const base = l.tops[fabric.stitches[dcs[0].id].bases[0]];
    const meanU = dcs.reduce((a, s) => a + s.u, 0) / dcs.length;
    expect(meanU).toBeCloseTo(base.u);
    // Outer stitches lean outward, the middle one stands straight.
    const sorted = [...dcs].sort((a, b) => a.u - b.u);
    expect(sorted[0].lean).toBeLessThan(0);
    expect(sorted[2].lean).toBeCloseTo(0);
    expect(sorted[4].lean).toBeGreaterThan(0);
  });

  it('starts post stitches at the middle of the stitch below', () => {
    const p: Pattern = {
      id: 'p', name: 'p', foundation: { kind: 'chain', count: 4 },
      rows: [
        { face: 'RS', closure: 'turn', ops: [{ kind: 'st', def: 'dc', count: 4 }] },
        { face: 'WS', closure: 'turn', ops: [{ kind: 'st', def: 'dc', insertion: 'fp', count: 4 }] },
      ],
    };
    const { fabric } = compile(p);
    const l = layout(fabric);
    const below = l.stitches[fabric.rows[1].stitchIds[0]];
    const post = l.stitches[fabric.rows[2].stitchIds[3]];
    expect(post.vBase).toBeCloseTo((below.vBase + below.vTop) / 2);
  });
});
