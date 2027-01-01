import { getDef } from './stitches';
import type { Face, Insertion, StitchNode } from './types';

// Insertion terms are always relative to the side facing the WORKER.
// The preview shows a fixed VIEWER face. This module translates between them.
//
// Physical rules (worker frame):
//   fp     body raised on the worker's face
//   bp     body raised on the opposite face
//   blo    unworked front loop stays as a ridge on the worker's face
//   flo    unworked back loop stays as a ridge on the opposite face
//   third  hook goes under the hdc back bar (which faces you after turning);
//          the base's top loops are left on the opposite face as a knit-like V
//   hhdc   leans left on the worker's face, so right when seen from the other side
//   hdc    every hdc has its own back bar on the face away from its worker
//
// ⚠️ Verify each rule against a real swatch and adjust; faces.test.ts pins them.

export type PostDepth = 'flush' | 'raised' | 'recessed';

export interface StitchFeatures {
  post: PostDepth;
  /** Leftover loop from BLO/FLO visible as a horizontal ridge at the base. */
  ridge: boolean;
  /** Leftover top loops from third-loop work visible as a V at the base. */
  knitV: boolean;
  /** This stitch's own hdc back bar is visible. */
  backBar: boolean;
  /** Which way a slanted stitch leans, as the viewer sees it. */
  slant?: 'left' | 'right';
}

export function opposite(face: Face): Face {
  return face === 'RS' ? 'WS' : 'RS';
}

type Side = 'worker' | 'opposite';

function onViewer(side: Side, rowFace: Face, viewerFace: Face): boolean {
  const physical = side === 'worker' ? rowFace : opposite(rowFace);
  return physical === viewerFace;
}

export function resolveFeatures(
  def: string,
  insertion: Insertion,
  rowFace: Face,
  viewerFace: Face,
): StitchFeatures {
  const f: StitchFeatures = { post: 'flush', ridge: false, knitV: false, backBar: false };

  switch (insertion) {
    case 'fp':
      f.post = onViewer('worker', rowFace, viewerFace) ? 'raised' : 'recessed';
      break;
    case 'bp':
      f.post = onViewer('opposite', rowFace, viewerFace) ? 'raised' : 'recessed';
      break;
    case 'blo':
      f.ridge = onViewer('worker', rowFace, viewerFace);
      break;
    case 'flo':
      f.ridge = onViewer('opposite', rowFace, viewerFace);
      break;
    case 'third':
      f.knitV = onViewer('opposite', rowFace, viewerFace);
      break;
    case 'both':
      break;
  }

  if (getDef(def)?.hasBackBar && insertion !== 'fp' && insertion !== 'bp') {
    f.backBar = onViewer('opposite', rowFace, viewerFace);
  }
  if (getDef(def)?.slanted) {
    f.slant = onViewer('worker', rowFace, viewerFace) ? 'left' : 'right';
  }
  return f;
}

export function featuresFor(node: StitchNode, rowFace: Face, viewerFace: Face): StitchFeatures {
  return resolveFeatures(node.def, node.insertion, rowFace, viewerFace);
}
