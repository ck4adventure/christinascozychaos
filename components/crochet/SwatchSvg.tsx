import type { CSSProperties } from 'react';
import { featuresFor, type StitchFeatures } from '@/lib/crochet/faces';
import { flatProjection } from '@/lib/crochet/projection';
import { getDef } from '@/lib/crochet/stitches';
import type { Fabric, Face, Layout } from '@/lib/crochet/types';
import StitchGlyph from './StitchGlyph';

const UNIT_W = 18; // px per stitch-width
const UNIT_H = 16; // px per sc-height
const PAD = 14;

interface Props {
  fabric: Fabric;
  layout: Layout;
  viewerFace: Face;
  yarn: string;
  showGraph?: boolean;
}

interface Item {
  id: string;
  z: number;
  order: number;
  x: number;
  y: number;
  deg: number;
  w: number;
  h: number;
  glyph: ReturnType<typeof glyphOf>;
  features: StitchFeatures;
  chainCount?: number;
  color: string;
}

function glyphOf(def: string) {
  return getDef(def)?.glyph ?? 'sc';
}

export default function SwatchSvg({ fabric, layout, viewerFace, yarn, showGraph = false }: Props) {
  // Seen from the back, left and right swap.
  const mirror = viewerFace === 'WS';
  const proj = flatProjection({ unitW: UNIT_W, unitH: UNIT_H, mirror });

  const items: Item[] = [];
  fabric.rows.forEach((row) => {
    for (const id of row.stitchIds) {
      const node = fabric.stitches[id];
      const laid = layout.stitches[id];
      const features = featuresFor(node, row.face, viewerFace);
      const p = proj.toScreen(laid.u, laid.vBase);
      const lean = (mirror ? -laid.lean : laid.lean) + p.angle;
      items.push({
        id,
        // Recessed posts sit behind, raised posts in front.
        z: features.post === 'recessed' ? 0 : features.post === 'raised' ? 2 : 1,
        order: items.length,
        x: p.x,
        y: p.y,
        deg: (lean * 180) / Math.PI,
        w: laid.width * UNIT_W,
        h: (laid.vTop - laid.vBase) * UNIT_H,
        glyph: glyphOf(node.def),
        features,
        chainCount: node.chainCount,
        color: node.color ?? yarn,
      });
    }
  });
  items.sort((a, b) => a.z - b.z || a.order - b.order);

  const { uMin, uMax, vMin, vMax } = layout.bounds;
  const xs = [proj.toScreen(uMin, 0).x, proj.toScreen(uMax, 0).x];
  const minX = Math.min(...xs) - PAD;
  const width = Math.max(...xs) - Math.min(...xs) + PAD * 2;
  const minY = proj.toScreen(0, vMax).y - PAD;
  const height = (vMax - vMin) * UNIT_H + PAD * 2;

  return (
    <svg
      className="crochet-svg"
      viewBox={`${minX} ${minY} ${width} ${height}`}
      width={width}
      height={height}
      role="img"
      aria-label={`Swatch preview, ${viewerFace === 'RS' ? 'right' : 'wrong'} side`}
    >
      {items.map((it) => (
        <g
          key={it.id}
          className={`cg cg--${it.features.post}`}
          transform={`translate(${it.x} ${it.y}) rotate(${it.deg})`}
          style={{ '--yarn': it.color } as CSSProperties}
        >
          <StitchGlyph glyph={it.glyph} w={it.w} h={it.h} features={it.features} chainCount={it.chainCount} />
        </g>
      ))}

      {showGraph && (
        <g className="crochet-graph">
          {Object.values(layout.stitches).flatMap((s) =>
            s.legs.map((leg, i) => {
              const a = proj.toScreen(s.u, s.vBase);
              const b = proj.toScreen(leg.u, leg.v);
              return <line key={`${s.id}-${i}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />;
            }),
          )}
          {Object.entries(layout.tops).map(([id, t]) => {
            const p = proj.toScreen(t.u, t.v);
            return <circle key={id} cx={p.x} cy={p.y} r={1.8} />;
          })}
        </g>
      )}
    </svg>
  );
}
