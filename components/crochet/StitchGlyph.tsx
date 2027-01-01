import type { StitchFeatures } from '@/lib/crochet/faces';
import type { GlyphId } from '@/lib/crochet/types';

// Glyphs are drawn upright in a local frame: the base (where the legs land)
// is at (0, 0) and the top is at (0, -h). SwatchSvg positions and rotates them.
// Paint comes from the .cg-* classes in app/styles/crochet.css, driven by --yarn.

interface Props {
  glyph: GlyphId;
  w: number;
  h: number;
  features: StitchFeatures;
  chainCount?: number;
}

export default function StitchGlyph({ glyph, w, h, features, chainCount = 1 }: Props) {
  switch (glyph) {
    case 'chain':
      return (
        <>
          <ellipse className="cg-chain" cx={0} cy={-h / 2} rx={w * 0.45} ry={h * 0.42} />
          <ellipse className="cg-hole" cx={0} cy={-h / 2} rx={w * 0.2} ry={h * 0.14} />
        </>
      );
    case 'slip':
      return <ellipse className="cg-chain" cx={0} cy={-h / 2} rx={w * 0.38} ry={h * 0.4} />;
    case 'turning': {
      const n = Math.max(1, chainCount);
      const seg = h / n;
      return (
        <>
          {Array.from({ length: n }, (_, i) => (
            <ellipse key={i} className="cg-chain" cx={0} cy={-seg * (i + 0.5)} rx={w * 0.3} ry={seg * 0.46} />
          ))}
        </>
      );
    }
    default:
      if (!features.slant) return <TallStitch glyph={glyph} w={w} h={h} features={features} />;
      // Skewing about the base: a positive angle carries the top to the left.
      return (
        <g transform={`skewX(${features.slant === 'left' ? 16 : -16})`}>
          <TallStitch glyph={glyph} w={w} h={h} features={features} />
        </g>
      );
  }
}

function TallStitch({ glyph, w, h, features }: Omit<Props, 'chainCount'>) {
  const raised = features.post === 'raised';
  const headH = Math.min(8, h * 0.45);
  // Wide enough that neighbors touch, so rows read as fabric rather than a ladder.
  const bw = w * (raised ? 0.8 : 0.7);
  const bodyTop = -h + headH * 0.6;
  const bodyH = h - headH * 0.6;
  const r = Math.min(bw / 4, 4);
  const wraps = glyph === 'tr' ? 2 : glyph === 'dc' ? 1 : 0;

  return (
    <>
      {raised && (
        <rect className="cg-shadow" x={-bw / 2 + 2} y={bodyTop + 2} width={bw} height={bodyH} rx={r} />
      )}
      <rect className="cg-body" x={-bw / 2} y={bodyTop} width={bw} height={bodyH} rx={r} />
      {/* Light comes from the upper left. */}
      <line className="cg-hi" x1={-bw / 2 + 2.2} y1={bodyTop + headH * 0.6} x2={-bw / 2 + 2.2} y2={-2} />

      {Array.from({ length: wraps }, (_, i) => {
        const y = bodyTop + headH * 0.5 + ((bodyH - headH * 0.5) * (i + 1)) / (wraps + 1);
        return <line key={i} className="cg-detail" x1={-bw / 2 + 1} y1={y + 2.5} x2={bw / 2 - 1} y2={y - 2.5} />;
      })}

      {features.backBar && (
        <line className="cg-bar" x1={-w * 0.4} y1={-h + headH + 1.5} x2={w * 0.4} y2={-h + headH + 1.5} />
      )}

      <ellipse className="cg-head" cx={0} cy={-h + headH / 2} rx={w * 0.5} ry={headH / 2} />
      <ellipse className="cg-hole" cx={0} cy={-h + headH / 2} rx={w * 0.2} ry={headH / 6} />

      {features.ridge && (
        <>
          <path className="cg-ridge" d={`M ${-w * 0.5} -0.5 Q 0 3 ${w * 0.5} -0.5`} />
          <path className="cg-ridge-hi" d={`M ${-w * 0.42} -1.2 Q 0 2 ${w * 0.42} -1.2`} />
        </>
      )}

      {features.knitV && (
        <>
          <ellipse className="cg-v" cx={-w * 0.16} cy={-2} rx={w * 0.2} ry={3.2} transform={`rotate(32 ${-w * 0.16} -2)`} />
          <ellipse className="cg-v" cx={w * 0.16} cy={-2} rx={w * 0.2} ry={3.2} transform={`rotate(-32 ${w * 0.16} -2)`} />
        </>
      )}
    </>
  );
}
