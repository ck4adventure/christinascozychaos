// Core types for the crochet stitch model.
// See design/crochet-plan.md for the full design.
//
// Pipeline: Pattern (authoring) → compile → Fabric (stitch graph)
//           → layout → Layout (fabric space u/v) → projection → screen.

/** How the hook enters the base stitch, relative to the side facing the worker. */
export type Insertion =
  | 'both' // under both top loops (default)
  | 'flo' // front loop only
  | 'blo' // back loop only
  | 'third' // hdc third loop / back bar (camel stitch)
  | 'fp' // front post
  | 'bp'; // back post
// Later: 'space' (lace, v0.7), 'between'.

export type Face = 'RS' | 'WS';

/** How a row ends. Flat work turns; rounds join or spiral (v0.8). */
export type Closure = 'turn' | 'join' | 'spiral';

export type Family = 'basic' | 'texture' | 'cable' | 'lace';

export type GlyphId = 'chain' | 'slip' | 'turning' | 'sc' | 'hdc' | 'dc' | 'tr';

export interface StitchDef {
  id: string;
  abbrev: string;
  name: string;
  family: Family;
  /** Height in sc-heights: sc = 1, hdc = 1.5, dc = 2, tr = 3. */
  height: number;
  /** Nominal footprint in stitch-widths. */
  width: number;
  /** Bases consumed (1 normal; 2 for sc2tog; 0 for chains). */
  legs: number;
  /** Tops produced for the next row (usually 1). */
  tops: number;
  allowed: Insertion[];
  glyph: GlyphId;
  /** hdc-style horizontal bar behind the top loops, on the face away from the worker. */
  hasBackBar?: boolean;
  /** Herringbone-style lean: to the left as its worker sees it. */
  slanted?: boolean;
}

// ---------- Authoring model ----------

export type Foundation = { kind: 'chain'; count: number };
// Later: { kind: 'fsc'; count } and { kind: 'ring'; count } for rounds.

export interface TurningChain {
  count: number;
  countsAsStitch: boolean;
}

/**
 * Where a `count` of stitches go:
 *   'next'  each into its own next stitch      ("FPdc in next 4 sts")
 *   'one'   all into the single next stitch    ("5 dc in next st": shells, increases)
 *   'same'  all into the stitch just used      ("2 more dc in same st")
 */
export type Target = 'next' | 'one' | 'same';

export type Op =
  | { kind: 'st'; def: string; insertion?: Insertion; count?: number; into?: Target }
  | { kind: 'skip'; count: number }
  | { kind: 'repeat'; body: Op[]; times: number | 'across'; remainder?: Op[] };

export interface RowSpec {
  label?: string;
  /** Side facing the worker while making this row. */
  face: Face;
  closure: Closure;
  turningChain?: TurningChain;
  color?: string;
  ops: Op[];
}

export interface Pattern {
  id: string;
  name: string;
  description?: string;
  foundation: Foundation;
  rows: RowSpec[];
  multiple?: { of: number; plus: number };
}

// ---------- Compiled graph ----------

export type StitchId = string;
export type TopId = string;

export interface StitchNode {
  id: StitchId;
  def: string;
  row: number;
  /** Position in the row's work order. */
  workIndex: number;
  insertion: Insertion;
  bases: TopId[];
  tops: TopId[];
  /** Turning chains: how many chains (sets their height). */
  chainCount?: number;
  color?: string;
}

export interface TopNode {
  id: TopId;
  stitchId: StitchId;
  kind: 'loop';
  usedBy: StitchId[];
}

export interface FabricRow {
  index: number;
  face: Face;
  closure: Closure;
  isFoundation?: boolean;
  label?: string;
  color?: string;
  /** In work order. */
  stitchIds: StitchId[];
}

export interface Fabric {
  rows: FabricRow[];
  stitches: Record<StitchId, StitchNode>;
  tops: Record<TopId, TopNode>;
}

export type WarningKind = 'unworked' | 'ran-out' | 'unknown-stitch' | 'bad-insertion' | 'bad-repeat';

export interface CompileWarning {
  row: number;
  kind: WarningKind;
  message: string;
}

// ---------- Layout ----------

export interface Point {
  u: number;
  v: number;
}

export interface LaidStitch {
  id: StitchId;
  row: number;
  /** Horizontal center along the row, in stitch-widths. */
  u: number;
  /** Where the legs land, in sc-heights. */
  vBase: number;
  vTop: number;
  width: number;
  /** Leg endpoints in the row below (for the graph view). */
  legs: Point[];
  /** Tilt in radians; positive leans toward +u. */
  lean: number;
}

export interface Layout {
  stitches: Record<StitchId, LaidStitch>;
  tops: Record<TopId, Point>;
  /** Direction of work per row: +1 = toward +u, -1 = toward -u. */
  rowDir: number[];
  bounds: { uMin: number; uMax: number; vMin: number; vMax: number };
}
