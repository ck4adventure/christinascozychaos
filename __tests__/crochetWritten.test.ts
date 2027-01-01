import { describe, it, expect } from 'vitest';
import { describeOp, describeRow, writtenPattern } from '@/lib/crochet/written';
import { BASKETWEAVE, POST_RIB } from '@/lib/crochet/fixtures';

describe('written instructions', () => {
  it('describes stitches and targets', () => {
    expect(describeOp({ kind: 'st', def: 'sc' })).toBe('sc');
    expect(describeOp({ kind: 'st', def: 'dc', insertion: 'fp', count: 4 })).toBe('FPdc in next 4 sts');
    expect(describeOp({ kind: 'st', def: 'dc', count: 5, into: 'one' })).toBe('5 dc in next st');
    expect(describeOp({ kind: 'skip', count: 2 })).toBe('sk 2 sts');
  });

  it('describes repeats', () => {
    expect(describeOp({ kind: 'repeat', times: 'across', body: [{ kind: 'st', def: 'hdc', insertion: 'blo' }] }))
      .toBe('hdc blo across');
    expect(describeOp({
      kind: 'repeat', times: 'across',
      body: [{ kind: 'st', def: 'dc', insertion: 'fp' }, { kind: 'st', def: 'dc', insertion: 'bp' }],
    })).toBe('*FPdc, BPdc* across');
  });

  it('describes a whole row', () => {
    expect(describeRow(POST_RIB.rows[1])).toBe('ch 2, *FPdc, BPdc* across, turn.');
  });

  it('includes stitch counts', () => {
    const w = writtenPattern(BASKETWEAVE);
    expect(w.rows).toHaveLength(10);
    expect(w.rows.every((r) => r.stitchCount === 16)).toBe(true);
  });
});
