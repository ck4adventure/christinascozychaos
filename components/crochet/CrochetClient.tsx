'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { compile } from '@/lib/crochet/compile';
import { FIXTURES } from '@/lib/crochet/fixtures';
import { layout } from '@/lib/crochet/layout';
import type { Face } from '@/lib/crochet/types';
import { writtenPattern } from '@/lib/crochet/written';
import SwatchSvg from './SwatchSvg';

const DEFAULT_YARN = '#c9b6ee';

export default function CrochetClient() {
  const [patternId, setPatternId] = useState(FIXTURES[1].id);
  const [viewerFace, setViewerFace] = useState<Face>('RS');
  const [showGraph, setShowGraph] = useState(false);
  const [yarn, setYarn] = useState(DEFAULT_YARN);

  const pattern = FIXTURES.find((p) => p.id === patternId) ?? FIXTURES[0];
  const { fabric, warnings } = useMemo(() => compile(pattern), [pattern]);
  const laid = useMemo(() => layout(fabric), [fabric]);
  const written = useMemo(() => writtenPattern(pattern), [pattern]);

  return (
    <main className="crochet-page">
      <p className="crochet-eyebrow">Stitch preview</p>
      <h1 className="crochet-title">Crochet swatches</h1>
      <p className="crochet-desc">
        Stack rows of stitches and see roughly how the fabric will look before picking up a hook.
      </p>
      <Link href="/crochet/gallery" className="btn btn--link">Glyph gallery</Link>

      <div className="crochet-chips" role="radiogroup" aria-label="Swatch">
        {FIXTURES.map((p) => (
          <button
            key={p.id}
            type="button"
            role="radio"
            aria-checked={p.id === patternId}
            className={`chip crochet-chip${p.id === patternId ? ' chip--active' : ''}`}
            onClick={() => setPatternId(p.id)}
          >
            {p.name}
          </button>
        ))}
      </div>

      <div className="crochet-toolbar">
        <div className="crochet-chips crochet-chips--tight" role="radiogroup" aria-label="Side shown">
          {(['RS', 'WS'] as const).map((f) => (
            <button
              key={f}
              type="button"
              role="radio"
              aria-checked={viewerFace === f}
              className={`chip crochet-chip${viewerFace === f ? ' chip--active' : ''}`}
              onClick={() => setViewerFace(f)}
            >
              {f === 'RS' ? 'Right side' : 'Wrong side'}
            </button>
          ))}
        </div>
        <label className="crochet-check">
          <input type="checkbox" checked={showGraph} onChange={(e) => setShowGraph(e.target.checked)} />
          Show stitch graph
        </label>
        <label className="crochet-color">
          Yarn
          <input type="color" value={yarn} onChange={(e) => setYarn(e.target.value)} aria-label="Yarn color" />
        </label>
      </div>

      <div className="card crochet-swatch">
        <SwatchSvg fabric={fabric} layout={laid} viewerFace={viewerFace} yarn={yarn} showGraph={showGraph} />
      </div>
      {pattern.description && <p className="crochet-note">{pattern.description}</p>}

      {warnings.length > 0 && (
        <ul className="crochet-warnings">
          {warnings.map((w, i) => (
            <li key={i}>Row {w.row}: {w.message}</li>
          ))}
        </ul>
      )}

      <section className="card crochet-written" aria-label="Written pattern">
        <h2 className="card-title">Pattern</h2>
        <p className="crochet-written-foundation">{written.foundation}</p>
        <ol className="crochet-rows">
          {written.rows.map((r) => (
            <li key={r.label}>
              <span className="crochet-row-label">
                {r.label} <span className="crochet-face">({r.face})</span>
              </span>
              <span className="crochet-row-text">{r.text}</span>
              <span className="crochet-row-count">{r.stitchCount} sts</span>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}
