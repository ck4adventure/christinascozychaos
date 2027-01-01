/**
 * OKLab -> sRGB conversion, written out by hand (Bjorn Ottosson's reference
 * matrices) so the page needs no color library. Pure functions, no DOM.
 *
 * OKLab axes:
 *   L  lightness, 0 (black) to 1 (white)
 *   a  green (-) to red (+)
 *   b  blue (-) to yellow (+)
 *
 * Only part of OKLab can be shown on a screen. A color is "in gamut" when all
 * three linear-light sRGB channels land between 0 and 1.
 */

export interface SrgbResult {
  /** Display-ready (gamma-encoded) sRGB channels, clamped to 0..1. */
  r: number;
  g: number;
  b: number;
  /** False when the color can't be shown on an sRGB screen. */
  inGamut: boolean;
}

// Float noise right on the gamut edge (pure red, for example) can land a hair
// outside 0..1, so allow a tiny tolerance in linear-light units.
const GAMUT_EPSILON = 1e-4;

export function oklabToLinearSrgb(L: number, a: number, b: number): [number, number, number] {
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;

  const l = l_ ** 3;
  const m = m_ ** 3;
  const s = s_ ** 3;

  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

/** Linear light -> gamma-encoded sRGB, clamped to 0..1. */
function encodeSrgb(linear: number): number {
  const c = Math.min(1, Math.max(0, linear));
  return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
}

export function oklabToSrgb(L: number, a: number, b: number): SrgbResult {
  const linear = oklabToLinearSrgb(L, a, b);
  const inGamut = linear.every((c) => c >= -GAMUT_EPSILON && c <= 1 + GAMUT_EPSILON);

  return {
    r: encodeSrgb(linear[0]),
    g: encodeSrgb(linear[1]),
    b: encodeSrgb(linear[2]),
    inGamut,
  };
}
