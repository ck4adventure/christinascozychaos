import { buildGrid, type GridPoint } from './grid';
import { oklabToSrgb } from './oklab';

/**
 * How far the a and b axes reach in each direction. The sRGB gamut spans
 * roughly a in [-0.23, 0.28] and b in [-0.31, 0.20], so +/-0.32 holds all of it.
 */
export const AB_RANGE = 0.32;

export interface ColorPoint extends GridPoint {
  /** Display-ready sRGB color found at this coordinate, channels 0..1. */
  srgb: { r: number; g: number; b: number };
}

/**
 * Same grid as buildGrid, but every point is looked up in OKLab and painted
 * with the color found there. Points a screen can't show are skipped, so what
 * remains is the shape of the sRGB gamut.
 *
 * Normalized l runs 0 (black) to 1 (white) and maps straight onto OKLab L.
 * Normalized a and b (0..1) map onto -abRange..+abRange.
 */
export function buildColorGrid(size: number, spacing = 1, abRange = AB_RANGE): ColorPoint[] {
  const points: ColorPoint[] = [];

  for (const p of buildGrid(size, spacing)) {
    const color = oklabToSrgb(p.l, (p.a * 2 - 1) * abRange, (p.b * 2 - 1) * abRange);
    if (!color.inGamut) continue;
    points.push({ ...p, srgb: { r: color.r, g: color.g, b: color.b } });
  }

  return points;
}
