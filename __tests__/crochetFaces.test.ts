import { describe, it, expect } from 'vitest';
import { compile } from '@/lib/crochet/compile';
import { resolveFeatures } from '@/lib/crochet/faces';
import { BASKETWEAVE, POST_RIB } from '@/lib/crochet/fixtures';
import type { Fabric, Face } from '@/lib/crochet/types';

describe('resolveFeatures: worker frame → viewer frame', () => {
  it('front post is raised toward the worker', () => {
    expect(resolveFeatures('dc', 'fp', 'RS', 'RS').post).toBe('raised');
    expect(resolveFeatures('dc', 'fp', 'RS', 'WS').post).toBe('recessed');
  });

  it('FPdc on a WS row looks like BPdc from the RS', () => {
    expect(resolveFeatures('dc', 'fp', 'WS', 'RS')).toEqual(resolveFeatures('dc', 'bp', 'RS', 'RS'));
  });

  it('back post is raised on the side away from the worker', () => {
    expect(resolveFeatures('dc', 'bp', 'RS', 'RS').post).toBe('recessed');
    expect(resolveFeatures('dc', 'bp', 'WS', 'RS').post).toBe('raised');
  });

  it('BLO leaves its ridge on the worker’s side, FLO on the other side', () => {
    expect(resolveFeatures('hdc', 'blo', 'RS', 'RS').ridge).toBe(true);
    expect(resolveFeatures('hdc', 'blo', 'WS', 'RS').ridge).toBe(false);
    expect(resolveFeatures('hdc', 'flo', 'RS', 'RS').ridge).toBe(false);
    expect(resolveFeatures('hdc', 'flo', 'WS', 'RS').ridge).toBe(true);
  });

  it('third-loop work leaves the knit V on the side away from the worker', () => {
    expect(resolveFeatures('hdc', 'third', 'WS', 'RS').knitV).toBe(true);
    expect(resolveFeatures('hdc', 'third', 'RS', 'RS').knitV).toBe(false);
  });

  it('an hdc shows its own back bar only on the side away from its worker', () => {
    expect(resolveFeatures('hdc', 'both', 'RS', 'WS').backBar).toBe(true);
    expect(resolveFeatures('hdc', 'both', 'RS', 'RS').backBar).toBe(false);
    expect(resolveFeatures('dc', 'both', 'RS', 'WS').backBar).toBe(false);
  });
});

// For each post stitch whose base is also a post stitch, the depth seen from
// the viewer must match: raised columns stay raised across turned rows.
function columnMismatches(fabric: Fabric, viewer: Face, rows: number[]): string[] {
  const bad: string[] = [];
  for (const r of rows) {
    const row = fabric.rows[r];
    for (const id of row.stitchIds) {
      const s = fabric.stitches[id];
      if (s.insertion !== 'fp' && s.insertion !== 'bp') continue;
      const base = fabric.stitches[fabric.tops[s.bases[0]].stitchId];
      if (base.insertion !== 'fp' && base.insertion !== 'bp') continue;
      const mine = resolveFeatures(s.def, s.insertion, row.face, viewer).post;
      const theirs = resolveFeatures(base.def, base.insertion, fabric.rows[base.row].face, viewer).post;
      if (mine !== theirs) bad.push(`${id} (${mine}) over ${base.id} (${theirs})`);
    }
  }
  return bad;
}

describe('post columns stay consistent across turned rows', () => {
  it('post rib: every row continues the columns below it', () => {
    const { fabric } = compile(POST_RIB);
    expect(columnMismatches(fabric, 'RS', [3, 4, 5, 6, 7])).toEqual([]);
    expect(columnMismatches(fabric, 'WS', [3, 4, 5, 6, 7])).toEqual([]);
  });

  it('basketweave: blocks continue within a band and flip between bands', () => {
    const { fabric } = compile(BASKETWEAVE);
    // Within bands (rows 3–4, 6–7, 9–10) columns continue.
    expect(columnMismatches(fabric, 'RS', [3, 4, 6, 7, 9, 10])).toEqual([]);
    // At band changes (rows 5, 8) every column flips.
    const flips = columnMismatches(fabric, 'RS', [5, 8]);
    expect(flips).toHaveLength(32);
  });
});

describe('herringbone slant', () => {
  it('leans left facing its worker and right from behind', () => {
    expect(resolveFeatures('hhdc', 'both', 'RS', 'RS').slant).toBe('left');
    expect(resolveFeatures('hhdc', 'both', 'RS', 'WS').slant).toBe('right');
  });

  it('flips on turned rows, which makes the chevrons', () => {
    expect(resolveFeatures('hhdc', 'both', 'WS', 'RS').slant).toBe('right');
  });

  it('leaves other stitches upright', () => {
    expect(resolveFeatures('hdc', 'both', 'RS', 'RS').slant).toBeUndefined();
  });
});
