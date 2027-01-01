import type { StitchDef } from './types';

const ALL_INSERTIONS: StitchDef['allowed'] = ['both', 'flo', 'blo', 'third', 'fp', 'bp'];

// Post stitches are not separate defs: FPdc is { def: 'dc', insertion: 'fp' }.
export const STITCH_DEFS: Record<string, StitchDef> = {
  ch: {
    id: 'ch', abbrev: 'ch', name: 'chain', family: 'basic',
    height: 0.5, width: 1, legs: 0, tops: 1, allowed: ['both'], glyph: 'chain',
  },
  tch: {
    // Turning chain. Height comes from chainCount (see turningChainHeight).
    id: 'tch', abbrev: 'ch', name: 'turning chain', family: 'basic',
    height: 1, width: 0.6, legs: 1, tops: 1, allowed: ['both'], glyph: 'turning',
  },
  sl: {
    id: 'sl', abbrev: 'sl st', name: 'slip stitch', family: 'basic',
    height: 0.4, width: 0.9, legs: 1, tops: 1, allowed: ['both', 'flo', 'blo'], glyph: 'slip',
  },
  sc: {
    id: 'sc', abbrev: 'sc', name: 'single crochet', family: 'basic',
    height: 1, width: 1, legs: 1, tops: 1, allowed: ALL_INSERTIONS, glyph: 'sc',
  },
  hdc: {
    id: 'hdc', abbrev: 'hdc', name: 'half double crochet', family: 'basic',
    height: 1.5, width: 1, legs: 1, tops: 1, allowed: ALL_INSERTIONS, glyph: 'hdc', hasBackBar: true,
  },
  hhdc: {
    // A different way of finishing hdc, not a different insertion, so it's its own def.
    id: 'hhdc', abbrev: 'hhdc', name: 'herringbone half double crochet', family: 'texture',
    height: 1.5, width: 1, legs: 1, tops: 1, allowed: ['both', 'flo', 'blo'], glyph: 'hdc', slanted: true,
  },
  dc: {
    id: 'dc', abbrev: 'dc', name: 'double crochet', family: 'basic',
    height: 2, width: 1, legs: 1, tops: 1, allowed: ALL_INSERTIONS, glyph: 'dc',
  },
  tr: {
    id: 'tr', abbrev: 'tr', name: 'treble crochet', family: 'basic',
    height: 3, width: 1, legs: 1, tops: 1, allowed: ALL_INSERTIONS, glyph: 'tr',
  },
};

export function getDef(id: string): StitchDef | undefined {
  return STITCH_DEFS[id];
}

/** Rough standing height of a turning chain: ch1≈sc, ch2≈hdc, ch3≈dc, ch4≈tr. */
export function turningChainHeight(count: number): number {
  const table: Record<number, number> = { 1: 1, 2: 1.5, 3: 2, 4: 3 };
  return table[count] ?? count * 0.75;
}

/** Abbreviation with its insertion, e.g. "FPdc", "hdc blo". */
export function stitchLabel(def: string, insertion: string = 'both'): string {
  const d = STITCH_DEFS[def];
  const abbrev = d?.abbrev ?? def;
  switch (insertion) {
    case 'fp': return `FP${abbrev}`;
    case 'bp': return `BP${abbrev}`;
    case 'blo': return `${abbrev} blo`;
    case 'flo': return `${abbrev} flo`;
    case 'third': return `${abbrev} 3rd loop`;
    default: return abbrev;
  }
}
