# Crochet stitch preview (working title; lives at `/crochet`)

> **Status (2026-12-31):** v0.1 done, v0.2 mostly done (alpine fixture, per-row color control and the real-swatch comparison remain). See the roadmap checkboxes.
> Code: `lib/crochet/` (pure logic), `components/crochet/` (SVG + UI), `app/crochet/page.tsx`,
> tests in `__tests__/crochet*.test.ts`, styles in `app/styles/crochet.css` (`.crochet-*`, `.cg-*`).

A crochet design tool for flat (and later, round) fabric. You build a swatch row by row out of real stitches, and it renders a **look-alike preview**: clean outlined glyphs with a hint of depth, so you can see roughly how the finished piece will look before you pick up a hook.

Goals:

1. **Visualize** textured, cabled, and (eventually) lacy stitch patterns realistically enough to judge them by eye.
2. **Remember for me.** Every swatch is stored as structure, so the app can write the pattern out in standard notation. Designing a motif once means it's in my library for good.
3. **Develop a signature style.** Combine, tweak, and save motifs as building blocks for headbands first, then other projects.

Scope for now: personal tool, flat work, desktop browser. Architecture is shaped so it can become a portfolio piece later.

---

## Table of contents

- [Core idea: crochet is a graph, not a grid](#core-idea-crochet-is-a-graph-not-a-grid)
- [Glossary](#glossary)
- [Tech stack](#tech-stack)
- [Architecture: the pipeline](#architecture-the-pipeline)
- [Data model](#data-model)
- [The compiler: pattern → fabric](#the-compiler-pattern--fabric)
- [Faces: right side vs wrong side](#faces-right-side-vs-wrong-side)
- [Layout](#layout)
- [Projection (flat now, rounds later)](#projection-flat-now-rounds-later)
- [Glyphs and rendering](#glyphs-and-rendering)
- [Validation and strain hints](#validation-and-strain-hints)
- [Project structure](#project-structure)
- [Testing strategy](#testing-strategy)
- [Roadmap](#roadmap)
- [Portfolio notes](#portfolio-notes)
- [Open questions](#open-questions)

---

## Core idea: crochet is a graph, not a grid

Most charting tools treat crochet like cross-stitch, as a grid of symbols. That breaks down for the stitches that make fabric interesting:

- A **shell** works many stitches into one base, so the fabric fans out.
- A **cluster** or decrease gathers several bases into one top, so it pulls in.
- A **treble** is about 3× taller than a single crochet, so rows aren't uniform height.
- **Post stitches** sit in front of or behind the fabric, not in it.
- **Cables** deliberately work stitches out of order, so they cross.

This app models fabric as a **directed acyclic graph**. Each stitch is a node. Each stitch is worked into one or more **tops** (workable loops) from the row below and produces zero or more tops for the row above. The physical shape (fans, gathers, ripples, crosses) comes out of the layout math rather than being drawn by hand.

```
row n+1:    [dc][dc][dc][dc][dc]        [dc3tog]
               \  \  |  /  /            /  |  \
row n:     [sc] [sc] [sc] [sc] [sc] [sc] [sc] [sc]
                 shell: 1 base → 5 tops   cluster: 3 bases → 1 top
```

---

## Glossary

Terms used throughout the code and this doc.

| Term | Meaning |
|---|---|
| **Stitch def** | The *kind* of stitch (sc, hdc, FPdc, puff…). Static data: height, legs, tops, glyph. |
| **Stitch node** | One actual stitch in the fabric. |
| **Top** | A workable loop (or space) a stitch leaves for the next row. Most stitches leave 1. |
| **Base / leg** | Which top(s) a stitch is worked into. A decrease/cluster has several legs. |
| **Insertion** | *How* the hook enters the base: both loops, FLO, BLO, third loop, front post, back post, into a space. |
| **Work order** | The order stitches are made in a row (right→left for right-handers on RS rows). |
| **Face** | Which side of the fabric the worker is looking at while making a row: RS or WS. |
| **Viewer face** | Which side the *preview* is showing. Can differ from the worker's face. |
| **Closure** | How a row ends: `turn` (flat), `join` (joined rounds), `spiral` (continuous rounds). |
| **Fabric space** | Abstract layout coordinates `(u, v)`: `u` = position along the row, `v` = height. |
| **Projection** | Maps fabric space → screen space. Flat = rectangle; rounds = polar. |
| **Repeat** | A block of ops tiled across a row, e.g. `*FPdc, BPdc* across`. |
| **Motif** | A saved, named swatch pattern (multiple rows + stitch multiple). |

---

## Tech stack

Lives inside the christinascozychaos Next.js site and follows its conventions (see `CLAUDE.md`).

- **TypeScript**, Next.js App Router page (`app/crochet/page.tsx`) with a `"use client"` component.
- **Plain SVG** for rendering (no canvas, no chart libs). It's crisp, inspectable, stylable, and exportable.
- **Vitest** (node environment) for the core. The core is pure functions and is very testable.
- Styling: site tokens from `app/styles/tokens.css`; glyph paint derives light/dark shades from `--yarn` with `color-mix(in oklch, …)`.
- State: `useState` + `useMemo` today; `useReducer` once the builder UI lands (cheap undo/redo).
- Persistence: `localStorage` first (like the demo apps), then JSON import/export. Postgres only if it ever needs to sync.

**The hard rule:** `lib/crochet` has **zero** DOM/React imports. It takes a pattern in and gives a fabric and a layout out. This keeps it testable and portable (a CLI, or a worker, later).

---

## Architecture: the pipeline

```
 Pattern (authoring model)     what I write / click: "R2: ch 2, *FPdc, BPdc* across"
        │  compile()
        ▼
 Fabric (stitch graph)         every stitch expanded, every base/top linked
        │  validate()  ──────▶ warnings: counts, unused tops, flare/cup
        │  layout()
        ▼
 Layout (fabric space)         each stitch at (u, vBase, vTop), lean, z-order
        │  project(projection)
        ▼
 Placed (screen space)         x, y, angle per stitch
        │  render(glyphs, viewerFace)
        ▼
 SVG

 Pattern ──── toWritten() ───▶ written instructions (text)
 Fabric  ──── toChart()   ───▶ standard symbol chart (later)
```

Each arrow is a pure function. The UI only edits the **Pattern** and re-runs the pipeline; everything downstream is derived. At swatch sizes (a few thousand stitches at most) this is fast enough to run on every keystroke. Memoize per row later if needed.

---

## Data model

### Stitch definitions (static data)

```ts
type Insertion =
  | 'both'      // under both top loops (default)
  | 'flo'       // front loop only
  | 'blo'       // back loop only
  | 'third'     // hdc third loop / back bar (camel stitch)
  | 'fp'        // front post
  | 'bp'        // back post
  | 'space'     // into a chain space (lace, v0.7)
  | 'between';  // between stitches (v0.4+ for some textures)

type Family = 'basic' | 'texture' | 'cable' | 'lace';

interface StitchDef {
  id: string;              // 'sc', 'hdc', 'dc', 'tr', 'puff', 'dc3tog', ...
  abbrev: string;          // US terms: 'sc', 'hdc', 'FPdc'
  name: string;            // 'single crochet'
  family: Family;
  height: number;          // in sc-heights: sc=1, hdc=1.5, dc=2, tr=3
  width: number;           // nominal footprint in stitch-widths (puff ≈ 1.4)
  legs: number;            // bases consumed: 1 normal, 2 for sc2tog, 3 for dc3tog
  tops: number;            // tops produced: usually 1; 0 for picots
  allowed: Insertion[];
  glyph: GlyphId;          // which glyph generator draws it
  isChain?: boolean;       // chains lie horizontally and form spaces
}
```

Post stitches are **not** separate defs. `FPdc` is `{ def: 'dc', insertion: 'fp' }`. This keeps the def list small and means every new insertion mode works with every stitch height for free.

Starter def list (v0.1–v0.2): `ch, sl, sc, hdc, dc, tr`. These cover textured patterns when combined with insertions. Added later: `puff, bobble, popcorn, sc2tog, hdc2tog, dc2tog, dc3tog, picot, ...`

### Pattern (authoring model)

This is what gets saved and edited. It reads like a written pattern.

```ts
interface Pattern {
  id: string;
  name: string;
  foundation: Foundation;
  rows: RowSpec[];
  multiple?: { of: number; plus: number };   // "multiple of 4 + 2"
  meta: { created: string; updated: string; notes?: string; tags?: string[] };
}

type Foundation =
  | { kind: 'chain'; count: number }                // flat
  | { kind: 'fsc'; count: number }                  // foundation sc (later)
  | { kind: 'ring'; count: number };                // magic ring (v0.8 rounds)

interface RowSpec {
  label?: string;                 // 'Row 3', 'Rnd 2'
  face: 'RS' | 'WS';              // side facing the worker
  closure: 'turn' | 'join' | 'spiral';
  turningChain?: { count: number; countsAsStitch: boolean };
  color?: string;                 // yarn color for this row
  ops: Op[];
}

type Op =
  | { kind: 'st'; def: string; insertion?: Insertion; count?: number; into?: Target }
      // count > 1 with into:'same' = several stitches in one base (increase/shell)
  | { kind: 'skip'; count: number }
  | { kind: 'repeat'; body: Op[]; times: number | 'across'; remainder?: Op[] }
  | { kind: 'group'; body: Op[]; into: Target }   // "(2 dc, ch 2, 2 dc) in next st"
  | { kind: 'cross'; ... }                       // v0.6, see Cables
  ;

type Target =
  | 'next'                         // each of `count` into its own next stitch (default): "FPdc in next 4"
  | 'one'                          // all of `count` into the single next stitch: "5 dc in next st"
  | 'same'                         // all into the stitch just used: "2 more dc in same st"
  | { space: number };             // nth chain space ahead (v0.7)
```

### Fabric (compiled graph)

```ts
interface Fabric {
  rows: FabricRow[];
  stitches: Record<StitchId, StitchNode>;
  tops: Record<TopId, TopNode>;
}

interface FabricRow {
  index: number;
  face: 'RS' | 'WS';
  closure: 'turn' | 'join' | 'spiral';
  stitchIds: StitchId[];        // in WORK order
  color?: string;
}

interface StitchNode {
  id: StitchId;
  def: string;
  row: number;
  workIndex: number;            // position in work order
  insertion: Insertion;
  bases: TopId[];               // length === def.legs (or 0 for foundation)
  tops: TopId[];                // length === def.tops
  crossing?: 'over' | 'under';  // cables, v0.6
  color?: string;
}

interface TopNode {
  id: TopId;
  stitchId: StitchId;
  kind: 'loop' | 'space';
  usedBy: StitchId[];           // filled during compile; >1 = increase/shell
}
```

---

## The compiler: pattern → fabric

`compile(pattern): { fabric, warnings }`

1. **Foundation.** Make `count` chain nodes. Each produces one top. For flat work, the foundation's tops are listed in the order the first row will consume them, which is the reverse of chaining order since you turn.
2. **For each row:**
   - Build a **cursor** over the previous row's tops *in this row's work order*. Because rows turn, that's the previous row's tops reversed.
   - Handle the turning chain: if `countsAsStitch`, it becomes a stitch node consuming the first top. If not, it's a decorative node with no bases.
   - Walk the ops:
     - `st` / `into:'next'`: take the next top from the cursor, create the node, link base↔top.
     - `st` / `into:'same'` or `count > 1`: reuse the last base.
     - `skip n`: advance the cursor `n` without consuming. Those tops are recorded as skipped, which is not an error.
     - `repeat 'across'`: keep expanding `body` until the remaining tops are fewer than one repeat needs, then run `remainder`.
     - multi-leg stitches (`dc3tog`) consume `legs` consecutive tops.
   - Leftover unconsumed tops at the end of the row produce a **warning** ("2 stitches left unworked"), not an error, because sometimes that's intentional.
3. Return the fabric plus warnings.

The cursor abstraction is the piece that makes rounds easy later. For `join`/`spiral` rows, the cursor just doesn't reverse, and it wraps.

---

## Faces: right side vs wrong side

This is where most texture comes from, and it's the subtle part, so it gets its own module (`lib/crochet/faces.ts`).

The worker always uses insertion terms **relative to the side they're looking at**. The preview shows a fixed viewer face. So each stitch's physical features have to be translated into the viewer's frame.

`resolveFeatures(stitch, rowFace, viewerFace) → { postDepth, leftoverLoop, ... }`

Rules (worker frame → physical):

| Insertion | Physical result |
|---|---|
| `both` | flush; no leftover loop |
| `fp` | stitch body raised on the **worker's** face |
| `bp` | stitch body raised on the **opposite** face |
| `blo` | the unworked *front* loop remains as a horizontal ridge on the **worker's** face |
| `flo` | the unworked *back* loop remains as a ridge on the **opposite** face |
| `third` | the hook goes under the hdc back bar (which faces you after turning), leaving the base's two top loops on the **opposite** face as a knit-like V |
| (any hdc) | its own back bar sits on the face **away from** its worker |

Then for display: a feature "on face X" is **visible** if X === viewerFace and **hidden/recessed** otherwise.

So FPdc on a WS row looks like BPdc from the RS. That's exactly why waffle and basketweave patterns alternate FP/BP on WS rows to keep the texture consistent. The app gets that right automatically, and the written pattern stays in the worker's terms.

> ⚠️ These rules come from how the stitches are constructed. Validate each against a real swatch in v0.2 and adjust. A `faces.test.ts` per rule documents the expected behavior.

The UI has a **RS / WS toggle** so I can check both sides (important for headbands, where the inside shows when stretched).

---

## Layout

`layout(fabric): Layout` produces positions in **fabric space** `(u, v)`, which isn't tied to the screen yet.

```ts
interface LaidStitch {
  id: StitchId;
  u: number;          // horizontal center along the row
  vBase: number;      // where its legs land
  vTop: number;       // vBase + def.height (adjusted)
  legs: { u: number; v: number }[];   // endpoints in the row below
  lean: number;       // slight tilt, radians
  z: number;          // draw order (posts, crosses)
}
```

### Algorithm (flat, v0.1)

1. **Foundation:** chain `i` at `u = i`, `v = 0`.
2. **Per row, per stitch:**
   - `uIdeal` = mean of its bases' `u`.
   - `vBase` = mean of its bases' `vTop`. Rows can have **uneven tops** (an sc next to a dc). Storing heights per stitch rather than per row means ripples and waves come out naturally.
   - `vTop = vBase + def.height`.
   - Posts beside plain stitches are stretched up to the row's level, so mixed rows (waffle) don't drift. Rows made only of posts stay shorter.
3. **Spread siblings.** Stitches sharing a base (shells, increases) are spaced evenly around `uIdeal` by their widths.
4. **Resolve overlaps.** A 1-D pass in spatial order: push stitches apart to keep minimum spacing `(wA + wB) / 2`, then shift the cluster back so its mean stays near the ideal. (Basically isotonic regression. A simple two-pass sweep is fine at first.)
   - In v0.6, crossing stitches (cables) are excluded from overlap resolution with each other. They're *supposed* to overlap.
5. **Lean.** The angle from the mean base point to the stitch's `u` gives natural tilt in fans and clusters.
6. **z-order:** recessed posts < flush < leftover-loop ridges < raised posts < cable-over.

### Post stitch geometry

Post stitches wrap around the *body* of the stitch below, not its top. So `vBase` for an `fp`/`bp` stitch is the **middle** of the base stitch's body, and its glyph is drawn overlapping the row below. That overlap is what makes post textures read correctly.

---

## Projection (flat now, rounds later)

```ts
interface Projection {
  toScreen(u: number, v: number): { x: number; y: number; angle: number };
}
```

- **FlatProjection (v0.1):** `x = u · W`, `y = −v · H`, `angle = 0`.
- **RadialProjection (v0.8):** `r = r0 + v · H`, `θ = 2π · u / circumference(round)`, `angle = θ + π/2`.

Glyphs are always drawn in a local frame (upright, centered at the origin) and then placed with `translate(x, y) rotate(angle + lean)`. **Nothing upstream of projection knows whether the work is flat or round.** That's the main design decision that keeps rounds a contained feature.

Other rounds prep already built in:
- `closure` on rows (`turn | join | spiral`)
- the cursor abstraction in the compiler
- `Foundation` as a union (adding `ring` is additive)

---

## Glyphs and rendering

Style: **clean outlines with a hint of depth.** Not chart symbols, not photoreal. The aim is to read as yarn at a glance.

### Shared visual language

- One **yarn color** per row (`--yarn`), with derived `--yarn-light` (highlight) and `--yarn-dark` (shadow) computed in OKLCH.
- **Light comes from the upper left.** Raised things get a light fill and a short dark offset stroke at the lower right. Recessed things get a darker fill and less opacity.
- Outline stroke ~1px in `--yarn-dark`.
- Every glyph is a function: `(def, features, size) → SVG elements`, drawn upright at the origin, height = `def.height · H`.

### Glyph sketches

| Stitch | Glyph |
|---|---|
| `ch` | Small horizontal oval (a chain link seen from the face). |
| `sl` | Flattened, smaller oval. |
| `sc` | A **V / chevron head** (the two top loops) over a short stubby body. |
| `hdc` | V head + taller body + a faint horizontal **third-loop bar** just below the head (visible on the face the bar lies on). |
| `dc` | V head + tall body with **one diagonal wrap** line across the middle. |
| `tr` | Like dc, but taller with **two** diagonal wraps. |
| raised post (`fp` seen from worker face) | Body drawn *over* the row below, with a highlight fill and drop-shadow offset, so it visibly sits proud. |
| recessed post | Body drawn first (under neighbors), darker, partially hidden. |
| leftover loop (BLO/FLO ridge) | A horizontal half-oval line at the base of the stitch, on the face it belongs to. Rows of these make the familiar ridges. |
| third loop (camel) | The V head rolls forward into a pronounced V, which gives the knit look. |
| puff (v0.4) | A fat lens shape from several parallel strands, gathered at the top. |
| bobble/popcorn (v0.4) | A round bump with a highlight crescent at the upper left. |
| clusters/decreases (v0.4) | Multiple legs converging into one V head. |
| cable cross (v0.6) | The over-stitch is drawn last with a shadow on the under-stitch where they cross. |

Glyphs live in `components/crochet/StitchGlyph.tsx`, and the **glyph gallery** at `/crochet/gallery` shows every stitch × insertion × side. That page is the main tool for tuning the look, and it's a nice portfolio screenshot.

### Views

- **Preview** (default): look-alike glyphs, RS or WS.
- **Graph debug:** dots for tops, lines for base links. Invaluable while building the layout.
- **Chart** (v0.5): standard crochet symbols, generated from the same fabric.

---

## Validation and strain hints

`validate(fabric) → Warning[]`

- **Stitch counts** per row, shown next to each row in the editor.
- **Unworked tops** at row end.
- **Multiple mismatch:** foundation doesn't fit `multiple.of · k + multiple.plus`.
- **Strain** (v0.4): `ratio = (sum of widths in row) / (span of bases in row below)`.
  - `> ~1.25` → "this row will flare/ruffle"
  - `< ~0.8` → "this row will pull in/cup"
  - Shown as a small badge and an optional tint on the row.

Real yarn stretches and compresses in ways this can't capture exactly. The point of these hints is to flag likely problems, not to simulate the fabric.

---

## Project structure

```
lib/crochet/                 pure TS, no DOM
  types.ts
  stitches.ts                StitchDef table, labels
  compile.ts                 Pattern → Fabric, including the top cursor
  faces.ts                   worker frame → viewer frame features
  layout.ts                  Fabric → Layout (u, v)
  projection.ts              Flat (+ Radial later)
  written.ts                 Pattern → written instructions
  fixtures.ts                swatches used by the tests and the page
components/crochet/
  CrochetClient.tsx          swatch picker, controls, written pattern
  SwatchSvg.tsx              Layout + projection → <svg>
  StitchGlyph.tsx            one glyph per stitch kind
  GlyphGallery.tsx           every stitch × insertion × side
app/crochet/page.tsx         route
app/crochet/gallery/page.tsx
__tests__/crochet*.test.ts
app/styles/crochet.css       .crochet-* and .cg-* styles
```

Not built yet: `validate.ts`, the row editor and the motif library.

---

## Testing strategy

- **Core gets real tests.** The fixtures are canonical stitch patterns, each with expected stitch counts per row, expected base links, and expected face features.
- `compile` tests: counts, repeats, `across` + remainder, skips, increases, decreases, turning-chain-counts-as-stitch.
- `faces` tests: one per rule in the table above.
- `layout` tests: invariants rather than exact numbers (no overlaps among non-crossing stitches, shells spread symmetrically, `vTop > vBase`).
- `written` round-trip: the written output for each fixture matches the hand-written pattern.
- **Render** gets visual checks via the glyph gallery and an occasional snapshot. No pixel tests.

---

## Roadmap

Each version is usable on its own. Ordering follows priorities: **textured → cables → lacy**, with rounds after, and portfolio polish last.

### v0.1 — Swatch on screen
*Goal: see a basic swatch rendered from data.*
- [x] Page at `/crochet` in the Next.js site, Vitest tests
- [x] Core types; defs for `ch, sl, sc, hdc, dc, tr`
- [x] `compile` for chain foundation, `next`, `same`, `skip`, `repeat across`, turning chains
- [x] Flat `layout` + `FlatProjection`
- [x] Basic glyphs (outline only), single color
- [x] Graph debug view
- [x] Patterns defined as TS fixtures (no editor yet)
- **Done when:** rows of sc / hdc / dc render with correct counts and heights.

### v0.2 — Texture ⭐ (first real milestone)
*Goal: preview the headband textures accurately.*
- [x] Insertions: `blo`, `flo`, `third`, `fp`, `bp`
- [x] `faces.ts` with RS/WS normalization + tests
- [x] Post-stitch geometry (base at mid-body, overlapping row below)
- [x] Depth styling: highlight/shadow, z-order
- [x] RS/WS viewer toggle
- [ ] Per-row color (rows can carry a color and it renders; no control or swatch uses it yet)
- [x] Glyph gallery dev page
- [ ] Fixtures: BLO hdc, camel stitch, waffle, basketweave, griddle and herringbone hdc* are in. Alpine is left: it needs stitches worked two rows down.
- **Done when:** each fixture reads recognizably like a photo of the real swatch.

\* Herringbone hdc is a variation in how the stitch is made, not in where it's inserted. Model it as its own `StitchDef` with a slanted glyph.

### v0.3 — Builder UI
*Goal: design swatches without editing code.*
- [ ] Row editor: stitch palette (stitch + insertion), add/remove/reorder ops
- [ ] Repeat builder (`*…* across`, `× n`, remainder)
- [ ] Live preview + per-row stitch counts + warnings
- [ ] Foundation chain count, with "fit to multiple" helper
- [ ] Save/load motifs in `localStorage`; Library panel
- [ ] Undo/redo (the reducer makes this cheap)

### v0.4 — Bumps & gathers
- [ ] Defs: `puff, bobble, popcorn, sc2tog, hdc2tog, dc2tog, dc3tog`
- [ ] Multi-leg layout (lean + convergence)
- [ ] Strain hints
- [ ] Fixtures: puff stitch bands, bean stitch, star stitch, ripple (tests uneven tops)

### v0.5 — Pattern out & project mode
- [ ] `written.ts`: generate written instructions (US terms; UK toggle later)
- [ ] Symbol chart view
- [ ] JSON import/export of motifs
- [ ] **Headband mode:** width × length in stitches, tile a motif, add edge borders (e.g. 2 rows sc each side), optional gauge entry → real-world size estimate
- [ ] SVG export of the preview

### v0.6 — Cables
- [ ] `cross` op: e.g. "skip 2, FPtr in next 2, FPtr in skipped 2 (in front)"
  - Compiler: allow bases to be consumed **out of cursor order**, record `crossing: 'over' | 'under'`
  - Layout: exclude crossing pairs from overlap resolution
  - Render: over-stitches drawn last, with a shadow onto under-stitches
- [ ] Fixtures: 2×2 cable, 3×3 cable, braid, honeycomb
- [ ] Combine with v0.2 textures (cable panel on a basketweave or ribbed ground, which is a good headband centerpiece)

### v0.7 — Lace
- [ ] Chains as spaces: `TopNode.kind = 'space'`, `Target = { space: n }`
- [ ] `group` op for "(2 dc, ch 2, 2 dc) in next"
- [ ] Glyphs: chain arcs, open space rendering (background shows through)
- [ ] Defs: `picot`, V-stitch, shell, fan helpers
- [ ] Fixtures: shell stitch, V-stitch, mesh/filet, fan edging

### v0.8 — Rounds
- [ ] `ring` foundation, `join` / `spiral` closures, wrapping cursor
- [ ] `RadialProjection`
- [ ] Increase-distribution helper ("6 increases evenly across the round")
- [ ] Strain hints adapted for rounds (flat-circle rule of thumb)
- [ ] Fixtures: flat circle in sc/hdc/dc, granny square (stretch goal: 4-corner shaping)

### v1.0 — Portfolio
- [ ] Visual polish, responsive layout, keyboard shortcuts
- [ ] Sample gallery of motifs
- [ ] "How it works" page: the graph model, faces, layout (written for a general audience)
- [ ] PNG export, shareable motif links (encode the pattern in the URL)
- [ ] Deploy (Vercel), maybe as a page on the personal site
- [ ] README rewrite as a case study

### Later / maybe
- Parse written patterns into the model (a small DSL, then fuzzy real-world text)
- Tapestry/colorwork per stitch
- Yarn weight presets that adjust glyph proportions
- A 3D drape view (Three.js)
- Tunisian crochet (a whole separate model; probably never)

---

## Portfolio notes

Things to keep in mind now so the case study writes itself later:

- **The interesting engineering story** is the modeling: grid vs graph, worker frame vs viewer frame, layout as constraint resolution, projection as the seam that makes rounds cheap. Keep a `docs/decisions.md` log as I go.
- **Screenshots to capture:** glyph gallery, the same fabric in graph-debug vs preview, RS/WS toggle, a real swatch photo next to its render.
- **Test coverage on core** is part of the pitch, since it shows a domain modeled rigorously.
- Keep `core/` clean enough that it could be published as its own small package.

---

## Open questions

- **Turning-chain conventions:** default to "ch 2 does not count" for hdc rows and "ch 3 counts" for dc rows, or always ask? (Leaning toward a per-row setting with sensible defaults.)
- **US vs UK terms:** US only until v0.5.
- **Stitch width:** fixed per def, or affected by insertion (posts pull narrower)? Start fixed, tweak during v0.2 against real swatches.
- **Edge stitches:** worth rendering the side edges (turning chains as edge loops) for headbands, since the edges show? Probably in v0.5 headband mode.
