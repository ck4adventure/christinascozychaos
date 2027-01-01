import type { CSSProperties } from 'react';
import Link from 'next/link';
import { resolveFeatures } from '@/lib/crochet/faces';
import { STITCH_DEFS, stitchLabel, turningChainHeight } from '@/lib/crochet/stitches';
import type { Face, Insertion, StitchDef } from '@/lib/crochet/types';
import StitchGlyph from './StitchGlyph';

// Every stitch x insertion x side, drawn at swatch proportions and scaled up.
const UNIT_W = 18; // keep in step with SwatchSvg
const UNIT_H = 16;
const ZOOM = 3;

const SIDES: { viewer: Face; label: string }[] = [
  { viewer: 'RS', label: 'Facing you' },
  { viewer: 'WS', label: 'From behind' },
];

function Cell({ def, insertion, viewer }: { def: StitchDef; insertion: Insertion; viewer: Face }) {
  // The stitch is worked on an RS row, so viewing RS is the worker's own view.
  const features = resolveFeatures(def.id, insertion, 'RS', viewer);
  const chains = def.id === 'tch' ? 3 : undefined;
  const h = (chains ? turningChainHeight(chains) : def.height) * UNIT_H;
  const boxW = UNIT_W * 2;
  const boxH = 3 * UNIT_H + 12;
  return (
    <svg
      width={boxW * ZOOM}
      height={boxH * ZOOM}
      viewBox={`${-boxW / 2} ${6 - boxH} ${boxW} ${boxH}`}
      role="img"
      aria-label={`${stitchLabel(def.id, insertion)}, ${viewer === 'RS' ? 'facing you' : 'from behind'}`}
    >
      <g className={`cg cg--${features.post}`} style={{ '--yarn': '#c9b6ee' } as CSSProperties}>
        <StitchGlyph glyph={def.glyph} w={def.width * UNIT_W} h={h} features={features} chainCount={chains} />
      </g>
    </svg>
  );
}

export default function GlyphGallery() {
  return (
    <main className="crochet-page">
      <p className="crochet-eyebrow">Stitch preview</p>
      <h1 className="crochet-title">Glyph gallery</h1>
      <p className="crochet-desc">
        Every stitch and insertion, seen from the side you work it on and from behind.
      </p>
      <Link href="/crochet" className="btn btn--link">Back to swatches</Link>

      {Object.values(STITCH_DEFS).map((def) => (
        <section key={def.id} className="card crochet-gallery-stitch" aria-label={def.name}>
          <h2 className="card-title">{def.name}</h2>
          <div className="crochet-gallery">
            {def.allowed.map((insertion) => (
              <figure key={insertion} className="crochet-gallery-item">
                <div className="crochet-gallery-pair">
                  {SIDES.map((s) => (
                    <div key={s.viewer}>
                      <Cell def={def} insertion={insertion} viewer={s.viewer} />
                      <span className="crochet-gallery-side">{s.label}</span>
                    </div>
                  ))}
                </div>
                <figcaption>{stitchLabel(def.id, insertion)}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}
