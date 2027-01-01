// Fabric space (u, v) → screen space (x, y, angle).
// Flat now; a RadialProjection for rounds (v0.8) implements the same interface,
// and nothing upstream has to change.

export interface ScreenPoint {
  x: number;
  y: number;
  /** Extra rotation (radians) from the projection itself; 0 for flat work. */
  angle: number;
}

export interface Projection {
  toScreen(u: number, v: number): ScreenPoint;
}

export interface FlatOptions {
  /** Pixels per stitch-width. */
  unitW: number;
  /** Pixels per sc-height. */
  unitH: number;
  /** View from the back: mirror horizontally. */
  mirror?: boolean;
}

export function flatProjection({ unitW, unitH, mirror = false }: FlatOptions): Projection {
  return {
    toScreen(u, v) {
      return { x: (mirror ? -u : u) * unitW, y: -v * unitH, angle: 0 };
    },
  };
}
