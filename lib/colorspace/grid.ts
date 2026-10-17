/**
 * Pure grid math for the Color Space page. No three.js here, so it stays
 * testable in the node-only Vitest environment.
 *
 * Layout: a cube of size x size x size points centered on the origin.
 *   Y (vertical): lightness, DARK AT THE TOP (l = 0 sits at +Y)
 *   X: the "a" axis (green to red)
 *   Z: the "b" axis (blue to yellow)
 * The normalized l/a/b values (0..1) are what later versions will turn into
 * real OKLab colors.
 */
export interface GridPoint {
  x: number;
  y: number;
  z: number;
  l: number;
  a: number;
  b: number;
}

export function buildGrid(size: number, spacing = 1): GridPoint[] {
  if (!Number.isInteger(size) || size < 1) {
    throw new RangeError(`Grid size must be a positive integer, got ${size}`);
  }

  const half = ((size - 1) * spacing) / 2;
  // A single-point grid has nothing to divide by; park it at the midpoint.
  const normalize = (i: number) => (size === 1 ? 0.5 : i / (size - 1));

  const points: GridPoint[] = [];
  for (let l = 0; l < size; l++) {
    for (let a = 0; a < size; a++) {
      for (let b = 0; b < size; b++) {
        points.push({
          x: a * spacing - half,
          y: half - l * spacing,
          z: b * spacing - half,
          l: normalize(l),
          a: normalize(a),
          b: normalize(b),
        });
      }
    }
  }
  return points;
}
