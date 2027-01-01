import type { Face, Insertion, Op, Pattern, RowSpec, TurningChain } from './types';

// Canonical swatches. Used by the tests and by the page's swatch picker.

/** `count` stitches, each into its own next stitch. */
const st = (def: string, insertion: Insertion = 'both', count = 1): Op =>
  ({ kind: 'st', def, insertion, count });
const across = (...body: Op[]): Op => ({ kind: 'repeat', body, times: 'across' });

/** Flat rows: row 1 is RS, then faces alternate as the work turns. */
function flatRows(n: number, build: (rowNumber: number, face: Face) => Omit<RowSpec, 'face' | 'closure'>): RowSpec[] {
  return Array.from({ length: n }, (_, i) => {
    const face: Face = i % 2 === 0 ? 'RS' : 'WS';
    return { face, closure: 'turn', ...build(i + 1, face) };
  });
}

const ch1: TurningChain = { count: 1, countsAsStitch: false };
const ch2: TurningChain = { count: 2, countsAsStitch: false };

export const SC_BASIC: Pattern = {
  id: 'sc-basic',
  name: 'Single crochet',
  description: 'Plain sc rows. The baseline everything else is compared against.',
  foundation: { kind: 'chain', count: 12 },
  rows: flatRows(6, () => ({ turningChain: ch1, ops: [across(st('sc'))] })),
};

export const HDC_BLO: Pattern = {
  id: 'hdc-blo',
  name: 'hdc back loop only',
  description: 'Ridged rows. Each BLO row leaves its front loops as a ridge on the side facing you.',
  foundation: { kind: 'chain', count: 12 },
  rows: flatRows(8, (n) => ({
    turningChain: ch2,
    ops: [across(st('hdc', n === 1 ? 'both' : 'blo'))],
  })),
};

export const CAMEL: Pattern = {
  id: 'camel',
  name: 'Camel stitch',
  description: 'hdc in the third loop: the top loops roll over into knit-like Vs.',
  foundation: { kind: 'chain', count: 12 },
  rows: flatRows(8, (n) => ({
    turningChain: ch2,
    ops: [across(st('hdc', n === 1 ? 'both' : 'third'))],
  })),
};

export const POST_RIB: Pattern = {
  id: 'post-rib',
  name: 'Post stitch rib',
  description: 'Alternating FPdc and BPdc. Over an even count, the columns line up on every row.',
  foundation: { kind: 'chain', count: 12 },
  multiple: { of: 2, plus: 0 },
  rows: flatRows(7, (n) => ({
    turningChain: ch2,
    ops: n === 1 ? [across(st('dc'))] : [across(st('dc', 'fp'), st('dc', 'bp'))],
  })),
};

export const BASKETWEAVE: Pattern = {
  id: 'basketweave',
  name: 'Basketweave',
  description: 'Blocks of 4 FPdc / 4 BPdc, swapping every 3 rows.',
  foundation: { kind: 'chain', count: 16 },
  multiple: { of: 8, plus: 0 },
  rows: flatRows(10, (n) => {
    if (n === 1) return { turningChain: ch2, ops: [across(st('dc'))] };
    const band = Math.floor((n - 2) / 3) % 2; // rows 2–4, 5–7, 8–10
    const a = band === 0 ? 'fp' : 'bp';
    const b = band === 0 ? 'bp' : 'fp';
    return { turningChain: ch2, ops: [across(st('dc', a, 4), st('dc', b, 4))] };
  }),
};

export const WAFFLE: Pattern = {
  id: 'waffle',
  name: 'Waffle stitch',
  description: 'Post stitches over a dc ground make raised squares. Rows 2 and 3 repeat.',
  foundation: { kind: 'chain', count: 15 },
  multiple: { of: 3, plus: 0 },
  rows: flatRows(9, (n) => {
    if (n === 1) return { turningChain: ch2, ops: [across(st('dc'))] };
    const first = st('dc');
    const ops: Op[] = n % 2 === 0
      ? [first, { kind: 'repeat', times: 'across', body: [st('dc', 'fp'), st('dc', 'both', 2)], remainder: [st('dc', 'fp'), st('dc')] }]
      : [first, { kind: 'repeat', times: 'across', body: [st('dc'), st('dc', 'fp', 2)], remainder: [st('dc', 'both', 2)] }];
    return { turningChain: ch2, ops };
  }),
};

export const GRIDDLE: Pattern = {
  id: 'griddle',
  name: 'Griddle stitch',
  description: 'sc and dc alternate. Over an even count, each dc lands on an sc and each sc on a dc.',
  foundation: { kind: 'chain', count: 12 },
  multiple: { of: 2, plus: 0 },
  rows: flatRows(8, () => ({ turningChain: ch1, ops: [across(st('sc'), st('dc'))] })),
};

export const HERRINGBONE: Pattern = {
  id: 'herringbone',
  name: 'Herringbone hdc',
  description: 'Slanted hdc. Turning flips the lean on every row, which makes the chevrons.',
  foundation: { kind: 'chain', count: 12 },
  rows: flatRows(8, () => ({ turningChain: ch2, ops: [across(st('hhdc'))] })),
};

export const FIXTURES: Pattern[] = [
  SC_BASIC, HDC_BLO, CAMEL, POST_RIB, BASKETWEAVE, WAFFLE, GRIDDLE, HERRINGBONE,
];
