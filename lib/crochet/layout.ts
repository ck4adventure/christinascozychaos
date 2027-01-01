import { getDef, turningChainHeight } from './stitches';
import type { Fabric, LaidStitch, Layout, Point, StitchNode } from './types';

const MAX_LEAN = 0.6; // radians

/**
 * Fabric → positions in fabric space.
 *   u: along the row, in stitch-widths
 *   v: up the fabric, in sc-heights
 * Nothing here knows whether the work is flat or round; that's projection's job.
 */
export function layout(fabric: Fabric): Layout {
  const stitches: Record<string, LaidStitch> = {};
  const tops: Record<string, Point> = {};
  const rowDir: number[] = [];

  fabric.rows.forEach((row, ri) => {
    // Foundation is chained toward +u. Each turn flips direction; rounds keep it.
    const dir = ri === 0 ? 1 : row.closure === 'turn' ? -rowDir[ri - 1] : rowDir[ri - 1];
    rowDir.push(dir);

    if (row.isFoundation) {
      row.stitchIds.forEach((id, i) => {
        const node = fabric.stitches[id];
        const h = heightOf(node);
        stitches[id] = { id, row: ri, u: i, vBase: 0, vTop: h, width: widthOf(node), legs: [], lean: 0 };
      });
      placeTops(fabric, row.stitchIds, stitches, tops);
      return;
    }

    const based = row.stitchIds.map((id) => fabric.stitches[id]).filter((n) => n.bases.length > 0);
    const unbased = row.stitchIds.map((id) => fabric.stitches[id]).filter((n) => n.bases.length === 0);

    // Spatial order (increasing u) = work order, reversed when working toward -u.
    const spatial = dir === 1 ? based : [...based].reverse();

    const legsOf = (n: StitchNode): Point[] =>
      n.bases.map((b) => {
        const top = tops[b];
        if (n.insertion === 'fp' || n.insertion === 'bp') {
          // Posts wrap the body of the stitch below, not its top.
          const base = stitches[fabric.tops[b].stitchId];
          return { u: top.u, v: (base.vBase + base.vTop) / 2 };
        }
        return top;
      });

    const ideal = spatial.map((n) => mean(legsOf(n).map((p) => p.u)));
    const widths = spatial.map(widthOf);
    const solved = spaceOut(ideal, widths);

    spatial.forEach((n, i) => {
      const legs = legsOf(n);
      const vBase = mean(legs.map((p) => p.v));
      const h = heightOf(n);
      const u = solved[i];
      const legU = mean(legs.map((p) => p.u));
      const lean = clamp(Math.atan2(u - legU, h), -MAX_LEAN, MAX_LEAN);
      stitches[n.id] = { id: n.id, row: ri, u, vBase, vTop: vBase + h, width: widths[i], legs, lean };
    });

    // A post starts lower than its neighbors but is drawn up to meet them, so a
    // mixed row stays level. A row made only of posts stays shorter.
    const isPost = (n: StitchNode) => n.insertion === 'fp' || n.insertion === 'bp';
    const plainTops = based.filter((n) => !isPost(n) && n.def !== 'tch').map((n) => stitches[n.id].vTop);
    if (plainTops.length > 0) {
      for (const n of based.filter(isPost)) stitches[n.id].vTop = mean(plainTops);
    }

    // Non-counting turning chains sit just past the row's starting edge.
    for (const n of unbased) {
      const first = based[0] ? stitches[based[0].id] : undefined;
      const w = widthOf(n);
      const u = first ? first.u - dir * (first.width + w) / 2 : 0;
      const vBase = first ? first.vBase : 0;
      stitches[n.id] = { id: n.id, row: ri, u, vBase, vTop: vBase + heightOf(n), width: w, legs: [], lean: 0 };
    }

    placeTops(fabric, row.stitchIds, stitches, tops);
  });

  return { stitches, tops, rowDir, bounds: boundsOf(Object.values(stitches)) };
}

/**
 * Keep stitches as close to their ideal u as possible while never closer than
 * half their combined widths: least squares subject to u[i+1] - u[i] >= gap[i].
 * Substituting w[i] = u[i] - offset[i] turns this into isotonic regression,
 * solved with the pool-adjacent-violators algorithm.
 */
export function spaceOut(ideal: number[], widths: number[]): number[] {
  const offsets: number[] = [];
  let acc = 0;
  for (let i = 0; i < ideal.length; i++) {
    if (i > 0) acc += (widths[i - 1] + widths[i]) / 2;
    offsets.push(acc);
  }
  const fitted = isotonic(ideal.map((x, i) => x - offsets[i]));
  return fitted.map((x, i) => x + offsets[i]);
}

/** Pool-adjacent-violators: closest non-decreasing sequence (equal weights). */
export function isotonic(y: number[]): number[] {
  const blocks: { sum: number; n: number }[] = [];
  for (const value of y) {
    blocks.push({ sum: value, n: 1 });
    while (blocks.length > 1) {
      const b = blocks[blocks.length - 1];
      const a = blocks[blocks.length - 2];
      if (a.sum / a.n <= b.sum / b.n) break;
      blocks.splice(blocks.length - 2, 2, { sum: a.sum + b.sum, n: a.n + b.n });
    }
  }
  return blocks.flatMap((b) => Array<number>(b.n).fill(b.sum / b.n));
}

function placeTops(
  fabric: Fabric,
  ids: string[],
  stitches: Record<string, LaidStitch>,
  tops: Record<string, Point>,
) {
  for (const id of ids) {
    const s = stitches[id];
    const t = fabric.stitches[id].tops;
    t.forEach((topId, k) => {
      tops[topId] = { u: s.u + (k - (t.length - 1) / 2) * 0.5, v: s.vTop };
    });
  }
}

function heightOf(n: StitchNode): number {
  if (n.def === 'tch') return turningChainHeight(n.chainCount ?? 1);
  return getDef(n.def)?.height ?? 1;
}

function widthOf(n: StitchNode): number {
  return getDef(n.def)?.width ?? 1;
}

function boundsOf(all: LaidStitch[]): Layout['bounds'] {
  if (all.length === 0) return { uMin: 0, uMax: 0, vMin: 0, vMax: 0 };
  return {
    uMin: Math.min(...all.map((s) => s.u - s.width / 2)),
    uMax: Math.max(...all.map((s) => s.u + s.width / 2)),
    vMin: Math.min(...all.map((s) => s.vBase)),
    vMax: Math.max(...all.map((s) => s.vTop)),
  };
}

function mean(xs: number[]): number {
  return xs.length === 0 ? 0 : xs.reduce((a, b) => a + b, 0) / xs.length;
}

function clamp(x: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, x));
}
