import { getDef } from './stitches';
import type {
  CompileWarning,
  Fabric,
  FabricRow,
  Insertion,
  Op,
  Pattern,
  RowSpec,
  StitchDef,
  StitchId,
  StitchNode,
  TopId,
  TopNode,
  TurningChain,
} from './types';

interface RowContext {
  fabric: Fabric;
  row: FabricRow;
  spec: RowSpec;
  /** Previous row's tops, in THIS row's work order. */
  cursor: TopId[];
  pos: number;
  lastBases: TopId[] | null;
  halted: boolean;
  warnings: CompileWarning[];
}

/**
 * Pattern → Fabric. Expands repeats, links every stitch to the tops it is
 * worked into, and collects warnings instead of throwing.
 */
export function compile(pattern: Pattern): { fabric: Fabric; warnings: CompileWarning[] } {
  const fabric: Fabric = { rows: [], stitches: {}, tops: {} };
  const warnings: CompileWarning[] = [];

  // Row 0: foundation chain, made in +u order.
  const foundation: FabricRow = {
    index: 0,
    face: 'RS',
    closure: 'turn',
    isFoundation: true,
    label: 'Foundation',
    color: pattern.rows[0]?.color,
    stitchIds: [],
  };
  fabric.rows.push(foundation);
  for (let i = 0; i < pattern.foundation.count; i++) {
    addStitch(fabric, foundation, 'ch', 'both', [], getDef('ch')!.tops);
  }

  pattern.rows.forEach((spec, i) => {
    const prev = fabric.rows[fabric.rows.length - 1];
    const prevTops = topsInWorkOrder(fabric, prev);
    // Turning reverses which end you start from. Rounds (join/spiral) keep order.
    const cursor = spec.closure === 'turn' ? [...prevTops].reverse() : prevTops;

    const row: FabricRow = {
      index: i + 1,
      face: spec.face,
      closure: spec.closure,
      label: spec.label ?? `Row ${i + 1}`,
      color: spec.color,
      stitchIds: [],
    };
    fabric.rows.push(row);

    const ctx: RowContext = {
      fabric, row, spec, cursor, pos: 0, lastBases: null, halted: false, warnings,
    };

    if (spec.turningChain) addTurningChain(ctx, spec.turningChain);
    runOps(ctx, spec.ops);

    const remaining = ctx.cursor.length - ctx.pos;
    if (!ctx.halted && remaining > 0) {
      warn(ctx, 'unworked', `${remaining} stitch${remaining === 1 ? '' : 'es'} left unworked at the end of the row`);
    }
  });

  return { fabric, warnings };
}

export function topsInWorkOrder(fabric: Fabric, row: FabricRow): TopId[] {
  return row.stitchIds.flatMap((id) => fabric.stitches[id].tops);
}

/** Stitch count as a pattern would state it: tops this row leaves for the next. */
export function rowStitchCount(fabric: Fabric, row: FabricRow): number {
  return topsInWorkOrder(fabric, row).length;
}

/**
 * How many previous-row tops a list of ops consumes. NaN for ops whose
 * consumption can't be known ahead of time (a nested 'across').
 */
export function consumption(ops: Op[]): number {
  let total = 0;
  for (const op of ops) {
    switch (op.kind) {
      case 'st': {
        const legs = getDef(op.def)?.legs ?? 1;
        const into = op.into ?? 'next';
        if (into === 'next') total += legs * (op.count ?? 1);
        else if (into === 'one') total += legs;
        break;
      }
      case 'skip':
        total += op.count;
        break;
      case 'repeat':
        if (op.times === 'across') return NaN;
        total += op.times * consumption(op.body) + consumption(op.remainder ?? []);
        break;
    }
  }
  return total;
}

// ---------- internals ----------

function addStitch(
  fabric: Fabric,
  row: FabricRow,
  def: string,
  insertion: Insertion,
  bases: TopId[],
  topCount: number,
  extra: Partial<StitchNode> = {},
): StitchNode {
  const id: StitchId = `s${row.index}-${row.stitchIds.length}`;
  const tops: TopId[] = [];
  for (let k = 0; k < topCount; k++) {
    const topId: TopId = `t${row.index}-${row.stitchIds.length}-${k}`;
    const top: TopNode = { id: topId, stitchId: id, kind: 'loop', usedBy: [] };
    fabric.tops[topId] = top;
    tops.push(topId);
  }
  const node: StitchNode = {
    id, def, row: row.index, workIndex: row.stitchIds.length, insertion, bases, tops,
    color: row.color, ...extra,
  };
  for (const b of bases) fabric.tops[b].usedBy.push(id);
  fabric.stitches[id] = node;
  row.stitchIds.push(id);
  return node;
}

function warn(ctx: RowContext, kind: CompileWarning['kind'], message: string) {
  ctx.warnings.push({ row: ctx.row.index, kind, message });
}

function take(ctx: RowContext, n: number): TopId[] | null {
  if (ctx.pos + n > ctx.cursor.length) {
    warn(ctx, 'ran-out', 'Ran out of stitches to work into before the row was finished');
    ctx.halted = true;
    return null;
  }
  const bases = ctx.cursor.slice(ctx.pos, ctx.pos + n);
  ctx.pos += n;
  return bases;
}

function addTurningChain(ctx: RowContext, tch: TurningChain) {
  if (tch.countsAsStitch) {
    // Stands in for the first stitch: sits over (and uses up) the first base.
    const bases = take(ctx, 1);
    if (!bases) return;
    addStitch(ctx.fabric, ctx.row, 'tch', 'both', bases, 1, { chainCount: tch.count });
  } else {
    // Decorative only: no bases, no tops.
    addStitch(ctx.fabric, ctx.row, 'tch', 'both', [], 0, { chainCount: tch.count });
  }
}

function runOps(ctx: RowContext, ops: Op[]) {
  for (const op of ops) {
    if (ctx.halted) return;
    switch (op.kind) {
      case 'st':
        runStitch(ctx, op);
        break;
      case 'skip':
        if (ctx.pos + op.count > ctx.cursor.length) {
          warn(ctx, 'ran-out', 'Ran out of stitches while skipping');
          ctx.halted = true;
          return;
        }
        ctx.pos += op.count;
        break;
      case 'repeat':
        runRepeat(ctx, op);
        break;
    }
  }
}

function runStitch(ctx: RowContext, op: Extract<Op, { kind: 'st' }>) {
  const def: StitchDef | undefined = getDef(op.def);
  if (!def) {
    warn(ctx, 'unknown-stitch', `Unknown stitch "${op.def}"`);
    return;
  }
  const insertion = op.insertion ?? 'both';
  if (!def.allowed.includes(insertion)) {
    warn(ctx, 'bad-insertion', `${def.abbrev} can't be worked with insertion "${insertion}"`);
  }
  const count = op.count ?? 1;
  const into = op.into ?? 'next';
  for (let k = 0; k < count; k++) {
    let bases: TopId[] | null;
    if (into === 'next' || (into === 'one' && k === 0)) {
      bases = take(ctx, def.legs);
    } else {
      // Several stitches in one base: an increase or a shell.
      if (!ctx.lastBases) {
        warn(ctx, 'ran-out', `"${def.abbrev} in same stitch" has no previous stitch to share`);
        ctx.halted = true;
        return;
      }
      bases = ctx.lastBases;
    }
    if (!bases) return;
    ctx.lastBases = bases;
    addStitch(ctx.fabric, ctx.row, def.id, insertion, bases, def.tops);
  }
}

function runRepeat(ctx: RowContext, op: Extract<Op, { kind: 'repeat' }>) {
  if (op.times !== 'across') {
    for (let n = 0; n < op.times && !ctx.halted; n++) runOps(ctx, op.body);
    if (!ctx.halted) runOps(ctx, op.remainder ?? []);
    return;
  }
  const need = consumption(op.body);
  const remNeed = consumption(op.remainder ?? []);
  if (!(need > 0) || Number.isNaN(remNeed)) {
    warn(ctx, 'bad-repeat', 'A repeat "across" must use up at least one stitch per repeat and cannot contain another "across"');
    ctx.halted = true;
    return;
  }
  while (!ctx.halted && ctx.cursor.length - ctx.pos - remNeed >= need) {
    runOps(ctx, op.body);
  }
  if (!ctx.halted) runOps(ctx, op.remainder ?? []);
}
