import { compile, rowStitchCount } from './compile';
import { stitchLabel } from './stitches';
import type { Op, Pattern, RowSpec } from './types';

// Pattern → written instructions (US terms). First pass: one line per row.

export function describeOp(op: Op): string {
  switch (op.kind) {
    case 'st': {
      const label = stitchLabel(op.def, op.insertion);
      const n = op.count ?? 1;
      const into = op.into ?? 'next';
      if (into === 'one') return `${n} ${label} in next st`;
      if (into === 'same') return `${n} ${label} in same st`;
      return n === 1 ? label : `${label} in next ${n} sts`;
    }
    case 'skip':
      return `sk ${op.count} st${op.count === 1 ? '' : 's'}`;
    case 'repeat': {
      const single = op.body.length === 1 && op.body[0].kind === 'st' && (op.body[0].count ?? 1) === 1;
      const body = op.body.map(describeOp).join(', ');
      const head =
        op.times === 'across'
          ? single ? `${body} across` : `*${body}* across`
          : single ? `${body} ${op.times} times` : `*${body}* ${op.times} times`;
      const rem = op.remainder?.length ? `, ${op.remainder.map(describeOp).join(', ')}` : '';
      return head + rem;
    }
  }
}

export function describeRow(spec: RowSpec): string {
  const parts: string[] = [];
  if (spec.turningChain) {
    const { count, countsAsStitch } = spec.turningChain;
    parts.push(`ch ${count}${countsAsStitch ? ' (counts as st)' : ''}`);
  }
  parts.push(...spec.ops.map(describeOp));
  if (spec.closure === 'turn') parts.push('turn');
  return parts.join(', ') + '.';
}

export interface WrittenRow {
  label: string;
  face: RowSpec['face'];
  text: string;
  stitchCount: number;
}

export function writtenPattern(pattern: Pattern): { foundation: string; rows: WrittenRow[] } {
  const { fabric } = compile(pattern);
  return {
    foundation: `Ch ${pattern.foundation.count} (plus turning chain).`,
    rows: pattern.rows.map((spec, i) => ({
      label: spec.label ?? `Row ${i + 1}`,
      face: spec.face,
      text: describeRow(spec),
      stitchCount: fabric.rows[i + 1] ? rowStitchCount(fabric, fabric.rows[i + 1]) : 0,
    })),
  };
}
