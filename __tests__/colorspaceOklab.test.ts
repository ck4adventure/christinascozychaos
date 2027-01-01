import { describe, it, expect } from 'vitest';
import { oklabToSrgb } from '@/lib/colorspace/oklab';

// Reference values for the sRGB primaries in OKLab (Ottosson's published figures).
describe('oklabToSrgb', () => {
  it('maps black and white', () => {
    const black = oklabToSrgb(0, 0, 0);
    const white = oklabToSrgb(1, 0, 0);

    expect([black.r, black.g, black.b]).toEqual([0, 0, 0]);
    expect(black.inGamut).toBe(true);

    expect(white.r).toBeCloseTo(1, 3);
    expect(white.g).toBeCloseTo(1, 3);
    expect(white.b).toBeCloseTo(1, 3);
    expect(white.inGamut).toBe(true);
  });

  it('maps the sRGB primaries', () => {
    const red = oklabToSrgb(0.62795536, 0.22486306, 0.1258463);
    expect([red.r, red.g, red.b].map((v) => Math.round(v * 255))).toEqual([255, 0, 0]);
    expect(red.inGamut).toBe(true);

    const green = oklabToSrgb(0.86643962, -0.23388758, 0.17949848);
    expect([green.r, green.g, green.b].map((v) => Math.round(v * 255))).toEqual([0, 255, 0]);
    expect(green.inGamut).toBe(true);

    const blue = oklabToSrgb(0.45201371, -0.03245698, -0.31152815);
    expect([blue.r, blue.g, blue.b].map((v) => Math.round(v * 255))).toEqual([0, 0, 255]);
    expect(blue.inGamut).toBe(true);
  });

  it('gives neutral grays when a and b are zero', () => {
    const gray = oklabToSrgb(0.5, 0, 0);
    expect(gray.r).toBeCloseTo(gray.g, 5);
    expect(gray.g).toBeCloseTo(gray.b, 5);
    expect(gray.inGamut).toBe(true);
  });

  it('flags colors a screen cannot show', () => {
    expect(oklabToSrgb(0.5, 0.4, 0.4).inGamut).toBe(false);
    expect(oklabToSrgb(0, 0.1, 0.1).inGamut).toBe(false);
    expect(oklabToSrgb(1, -0.2, 0.2).inGamut).toBe(false);
  });

  it('always returns channels within 0..1, even out of gamut', () => {
    for (const [L, a, b] of [
      [0.5, 0.4, 0.4],
      [0, 0.3, -0.3],
      [1, -0.3, 0.3],
    ]) {
      const c = oklabToSrgb(L, a, b);
      for (const v of [c.r, c.g, c.b]) {
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThanOrEqual(1);
      }
    }
  });
});
