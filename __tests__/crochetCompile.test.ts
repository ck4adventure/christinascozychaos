import { describe, it, expect } from 'vitest';
import { compile, consumption, rowStitchCount } from '@/lib/crochet/compile';
import { BASKETWEAVE, FIXTURES, GRIDDLE, SC_BASIC, WAFFLE } from '@/lib/crochet/fixtures';
import type { Op, Pattern, RowSpec } from '@/lib/crochet/types';

const row = (ops: Op[], extra: Partial<RowSpec> = {}): RowSpec => ({ face: 'RS', closure: 'turn', ops, ...extra });
const pattern = (count: number, rows: RowSpec[]): Pattern => ({
  id: 't', name: 't', foundation: { kind: 'chain', count }, rows,
});
const across = (...body: Op[]): Op => ({ kind: 'repeat', body, times: 'across' });

describe('compile: fixtures', () => {
  it.each(FIXTURES.map((p) => [p.id, p] as const))('%s compiles with no warnings', (_id, p) => {
    const { warnings } = compile(p);
    expect(warnings).toEqual([]);
  });

  it('keeps the stitch count steady in plain sc rows', () => {
    const { fabric } = compile(SC_BASIC);
    for (const r of fabric.rows) expect(rowStitchCount(fabric, r)).toBe(12);
  });

  it('keeps 16 stitches in every basketweave row', () => {
    const { fabric } = compile(BASKETWEAVE);
    for (const r of fabric.rows) expect(rowStitchCount(fabric, r)).toBe(16);
  });
});

describe('compile: turning', () => {
  it('starts row 1 in the last chain made (the work turns)', () => {
    const { fabric } = compile(pattern(5, [row([across({ kind: 'st', def: 'sc' })])]));
    const first = fabric.stitches[fabric.rows[1].stitchIds[0]];
    expect(first.bases).toEqual(['t0-4-0']);
  });

  it('a non-counting turning chain has no bases and no tops', () => {
    const { fabric } = compile(pattern(4, [
      row([across({ kind: 'st', def: 'sc' })], { turningChain: { count: 1, countsAsStitch: false } }),
    ]));
    const tch = fabric.stitches[fabric.rows[1].stitchIds[0]];
    expect(tch.def).toBe('tch');
    expect(tch.bases).toEqual([]);
    expect(tch.tops).toEqual([]);
    expect(rowStitchCount(fabric, fabric.rows[1])).toBe(4);
  });

  it('a counting turning chain uses the first stitch, and the next row ends in its top', () => {
    const tch = { count: 3, countsAsStitch: true };
    const { fabric, warnings } = compile(pattern(10, [
      row([across({ kind: 'st', def: 'dc' })], { turningChain: tch }),
      row([across({ kind: 'st', def: 'dc' })], { turningChain: tch, face: 'WS' }),
    ]));
    expect(warnings).toEqual([]);
    expect(rowStitchCount(fabric, fabric.rows[1])).toBe(10);
    expect(rowStitchCount(fabric, fabric.rows[2])).toBe(10);
    const r2 = fabric.rows[2].stitchIds;
    const last = fabric.stitches[r2[r2.length - 1]];
    expect(last.bases).toEqual(['t1-0-0']); // top of row 1's turning chain
  });
});

describe('compile: targets', () => {
  it("'one' puts every stitch of a shell into a single base", () => {
    const { fabric, warnings } = compile(pattern(7, [row([
      { kind: 'st', def: 'sc' },
      { kind: 'skip', count: 2 },
      { kind: 'st', def: 'dc', count: 5, into: 'one' },
      { kind: 'skip', count: 2 },
      { kind: 'st', def: 'sc' },
    ])]));
    expect(warnings).toEqual([]);
    const ids = fabric.rows[1].stitchIds;
    expect(ids).toHaveLength(7);
    const shellBases = ids.slice(1, 6).map((id) => fabric.stitches[id].bases[0]);
    expect(new Set(shellBases).size).toBe(1);
  });

  it("'same' adds stitches to the base just used", () => {
    const { fabric } = compile(pattern(3, [row([
      { kind: 'st', def: 'sc' },
      { kind: 'st', def: 'sc', count: 2, into: 'same' },
      { kind: 'st', def: 'sc', count: 2 },
    ])]));
    const ids = fabric.rows[1].stitchIds;
    expect(ids).toHaveLength(5);
    expect(fabric.stitches[ids[0]].bases).toEqual(fabric.stitches[ids[2]].bases);
    expect(rowStitchCount(fabric, fabric.rows[1])).toBe(5);
  });

  it("'next' with a count works each stitch into its own base", () => {
    const { fabric } = compile(pattern(4, [row([{ kind: 'st', def: 'dc', insertion: 'fp', count: 4 }])]));
    const bases = fabric.rows[1].stitchIds.map((id) => fabric.stitches[id].bases[0]);
    expect(new Set(bases).size).toBe(4);
  });
});

describe('compile: repeats', () => {
  it('repeats across, leaving room for the remainder', () => {
    const { fabric, warnings } = compile(pattern(9, [row([{
      kind: 'repeat',
      body: [{ kind: 'st', def: 'sc' }, { kind: 'st', def: 'hdc' }],
      times: 'across',
      remainder: [{ kind: 'st', def: 'dc' }],
    }])]));
    expect(warnings).toEqual([]);
    const defs = fabric.rows[1].stitchIds.map((id) => fabric.stitches[id].def);
    expect(defs).toEqual(['sc', 'hdc', 'sc', 'hdc', 'sc', 'hdc', 'sc', 'hdc', 'dc']);
  });

  it('computes consumption', () => {
    expect(consumption([{ kind: 'st', def: 'sc', count: 3 }])).toBe(3);
    expect(consumption([{ kind: 'st', def: 'dc', count: 5, into: 'one' }])).toBe(1);
    expect(consumption([{ kind: 'st', def: 'dc', count: 2, into: 'same' }])).toBe(0);
    expect(consumption([{ kind: 'skip', count: 2 }, { kind: 'repeat', body: [{ kind: 'st', def: 'sc' }], times: 3 }])).toBe(5);
    expect(consumption([across({ kind: 'st', def: 'sc' })])).toBeNaN();
  });
});

describe('compile: warnings', () => {
  it('warns when it runs out of stitches', () => {
    const { warnings } = compile(pattern(3, [row([{ kind: 'st', def: 'sc', count: 5 }])]));
    expect(warnings.map((w) => w.kind)).toEqual(['ran-out']);
  });

  it('warns about unworked stitches at the end of a row', () => {
    const { warnings } = compile(pattern(5, [row([{ kind: 'st', def: 'sc', count: 3 }])]));
    expect(warnings).toEqual([{ row: 1, kind: 'unworked', message: expect.stringContaining('2 stitches') }]);
  });

  it('warns about unknown stitches', () => {
    const { warnings } = compile(pattern(2, [row([{ kind: 'st', def: 'zz', count: 2 }, { kind: 'st', def: 'sc', count: 2 }])]));
    expect(warnings[0].kind).toBe('unknown-stitch');
  });
});

describe('compile: waffle and griddle placement', () => {
  /** Insertion or stitch of each non-turning-chain stitch, left to right as worked. */
  const worked = (p: Pattern, r: number) => {
    const { fabric } = compile(p);
    return fabric.rows[r].stitchIds.map((id) => fabric.stitches[id]).filter((n) => n.def !== 'tch');
  };

  it('works the two waffle repeat rows as written', () => {
    const marks = (r: number) => worked(WAFFLE, r).map((n) => (n.insertion === 'fp' ? 'F' : 'd')).join('');
    expect(marks(2)).toBe('dFddFddFddFddFd');
    expect(marks(3)).toBe('ddFFdFFdFFdFFdd');
  });

  it('puts every griddle dc on an sc and every sc on a dc', () => {
    const { fabric } = compile(GRIDDLE);
    for (const n of worked(GRIDDLE, 2)) {
      const below = fabric.stitches[fabric.tops[n.bases[0]].stitchId];
      expect(below.def).toBe(n.def === 'sc' ? 'dc' : 'sc');
    }
  });
});
