# Color Space (/colorspace)

An interactive 3D map of color. Instead of looking at a chart of colors, you float *inside* the color space: every dot is a point in perceptual color space, painted with the exact color found at that coordinate. Zoom out to see the whole shape, or drift into the middle until a single sphere fills a third of the screen.

Public page (not in the middleware matcher), linked from the landing page.

## The idea

Human color vision is trichromatic, so any color can be described with three numbers. This page lays those three numbers out as a 3D grid of spheres and lets you navigate it.

| Axis | Meaning |
|------|---------|
| Vertical (Y) | **Lightness**, with dark at the top and light at the bottom |
| Horizontal (X) | **a**: green to red |
| Depth (Z) | **b**: blue to yellow |

The color space is **OKLab**, a modern perceptually uniform model. Distance from the central vertical gray axis is **chroma** (saturation), and the angle around it is **hue**.

The visible shape is not a cube. Only part of the OKLab grid can be shown on a screen (the sRGB gamut), so the displayable colors form a lumpy blob inside the grid.

## Design principles

1. **Honest color.** Spheres are unlit and unshaded, so what you see is exactly the color at that coordinate. No lighting, no tone mapping.
2. **Smooth everywhere.** Later versions draw dots as camera-facing quads with a shader-carved circle, so they stay perfectly round at any zoom and cost very little to draw.
3. **Mobile-aware.** Cost comes from pixels, not dot count. Cap the pixel ratio (1.5 now), avoid transparency and post-processing on mobile, and render every dot in a single instanced draw call.
4. **Neutral surroundings.** Color perception depends on context, so the backdrop is a fixed mid-gray (`#808080`) that deliberately ignores the site's light/dark theme. This is the one place the "never use raw hex" rule is intentionally broken.

## Where things live

```
app/colorspace/page.tsx                    route, metadata
components/colorspace/ColorSpaceClient.tsx next/dynamic wrapper (ssr: false), same pattern as chord-machine
components/colorspace/ColorSpaceScene.tsx  three.js scene, camera, controls, render loop
lib/colorspace/grid.ts                     pure grid math (testable without a DOM)
lib/colorspace/oklab.ts                    OKLab to sRGB conversion and gamut check
lib/colorspace/colorGrid.ts                grid plus a color per point, out-of-gamut points dropped
__tests__/colorspace*.test.ts              Vitest tests for the grid, the OKLab math and the color grid
app/styles/colorspace.css                  .colorspace-* styles
```

Keep testable logic in `lib/colorspace/` as pure functions. Only the scene component touches three.js.

## Roadmap

Each version is a small chunk that can be checked on its own.

- [x] **v0.1: Skeleton.** 10×10×10 grid of plain dots, orbit controls, gray background, running inside Next.
- [x] **v0.2: Real colors.** OKLab grid converted to sRGB, rendered unlit. Out-of-gamut points are skipped (about 106 of 1,000 dots survive at 10³). The conversion is hand-written in `lib/colorspace/oklab.ts`, so no color library is needed yet.
- [ ] **v0.3: Impostor spheres.** Camera-facing quads with a shader-drawn circle, plus a user-controlled radius slider.
- [ ] **v0.4: Floating navigation.** Fly-through camera (touch drag and pinch on mobile, mouse and WASD on desktop), smooth zoom, live coordinate readout, depth fog.
- [ ] **v0.5: Polish.** Overlap clamp (spheres touch but never overlap), adaptive background, out-of-gamut ghost dots.
- [ ] **v0.6: Resolution and performance.** Adjustable grid resolution, FPS counter, device-tier presets.
- [ ] **v0.7: Color-space toggle.** Switch between RGB, HSL, CIELAB, and OKLab layouts, with an animated morph between them.

### Desktop and mobile

Both share the same core through v0.4. Mobile uses touch controls only, with capped grid resolution and pixel ratio. Desktop gets keyboard flight, higher resolution, and the morphing color-space toggle first.

## Notes

- Dependencies: `three` and `@types/three`. `culori` is optional later, for the v0.7 color-space toggle (HSL, Lab).
- No WebGL: the page shows a short message instead of a blank canvas.
- Baseline grid of 10³ (1,000 dots), to be raised once the render path is profiled.
