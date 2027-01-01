# Christina's Cozy Chaos

A personal site and a growing collection of small apps, built with Next.js and hosted on Vercel.

**Live at [christinascozychaos.com](http://www.christinascozychaos.com)**

## Apps

| App | Route | What it does | Access |
|---|---|---|---|
| [Blossom](#blossom) | `/blossom` | Self-care and chore tracker | Login, or [demo](http://www.christinascozychaos.com/blossom-demo) |
| [Writing Tool](#writing-tool) | `/writing` | Drafting tool for novels and short stories | Login, or [demo](http://www.christinascozychaos.com/writing-demo) |
| [Hourly](#hourly) | `/hourly` | Activity log that works out how long things took | Login |
| [Infinitely Repeatable Bowl](#infinitely-repeatable-bowl) | `/repeatable-bowl` | Meal-prep bowl and calorie calculator | Public |
| [Cascades](#cascades) | `/cascades` | Match-3 puzzle game | Public |
| [Chord Machine](#chord-machine) | `/chord-machine` | Chord progression generator | Public |
| [Color Space](#color-space) | `/colorspace` | 3D map of color | Public |
| [Crochet](#crochet) | `/crochet` | Crochet stitch preview | Public |

## Tech Stack

- **Framework:** Next.js (App Router), React and TypeScript
- **Data:** Postgres (Neon) through Prisma
- **Auth:** single-user login with iron-session
- **Styling:** a Material 3–inspired design system with a deep purple accent, Inter type, and light and dark themes that follow the system preference until toggled. Shared tokens and primitives live in `app/styles/`, alongside one stylesheet per app.
- **Libraries:** Tiptap (editor), dnd-kit (drag to reorder), three.js (Color Space), Tone.js (Chord Machine)
- **Testing:** Vitest

Apps that store data also keep it simple to try: Blossom and the Writing Tool each have a **demo mode** that runs entirely in the browser, saving to `localStorage` and never touching the server.

## Running It Locally

You need Node.js 20.9 or newer.

```bash
git clone https://github.com/ck4adventure/christinascozychaos.git
cd christinascozychaos
npm install
npm run dev
```

Then open http://localhost:3000. The public apps and the two demos work with no further setup.

### Enabling the apps that need a login

Blossom, the Writing Tool and Hourly need a Postgres database and login credentials.

1. Copy the example environment file and fill in its four values:
   ```bash
   cp .env.local.example .env.local
   ```
2. Create the database tables:
   ```bash
   npx dotenv -e .env.local -- prisma migrate deploy
   ```
3. Restart `npm run dev` and sign in at `/login`.

### Commands

| Command | Does |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Production build |
| `npm test` | Run the tests |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Check types |
| `npm run db:studio` | Browse the database in Prisma Studio |

## Project Layout

```
app/          pages, API routes and global styles
components/   UI, with a folder for most apps
lib/          app logic, kept free of UI code where possible
prisma/       database schema and migrations
__tests__/    unit tests
design/       plans and notes
```

---

## Blossom
Self-care and chore tracker: daily, weekly and monthly tasks, a Today view with streak-style progress, a full Schedule view, and History. Completing a task blooms an animated flower. A Quick Log sheet covers one-off tasks, and History allows filling in the past week.

## Writing Tool
A lightweight tool for novels and short-story collections: chapters or stories with a rich-text editor, autosave, drag-to-reorder and notes per section.

## Hourly
A mobile-first activity log. Log a short message as you finish something ("did the dishes", "made dinner") and see where the day goes without tracking start and stop times: each entry's duration is the gap since the previous one, so the first entry of a day has none. Days start at 4am, so late-night entries count toward the previous day.

- **Quick-add chips:** one-tap logging of common activities, which you can add to or remove
- **Tags:** pick from presets or your own, filter the day by tag, and see time totals per tag
- **Editing:** change an entry's message, tags or finish time; earlier versions are kept and shown as a word-level diff
- **Browse days:** step back through previous days

Durations are computed when a day is viewed rather than stored, so editing or deleting an entry corrects its neighbors automatically. The logic lives in `lib/hourly.ts`.

**Up next:** multi-day charts of time per tag, CSV export, and an offline queue for spotty connections.

## Infinitely Repeatable Bowl
A meal-prep bowl calculator: build a bowl, then get the shopping list, prep-day steps, calorie breakdown and storage guidance.

## Cascades
A match-3 game where falling tiles can set off further matches. The grid logic is a pure module in `lib/cascades/`.

**Up next:** fix matching on the first switch on mobile and desktop, then custom board sizes and color counts.

## Chord Machine
Builds triads and sevenths across major, natural minor and Phrygian, plays them with Tone.js, and draws them as SVG staff notation beside a highlighted keyboard. It includes several recurring minor-key progressions with loop and pedal or moving bass options.

## Color Space
A 3D grid of dots in the OKLab color space, each painted with the color found at that point. Lightness runs vertically (dark at the top), with green to red and blue to yellow on the other two axes. Colors a screen can't show are skipped, so the dots trace the shape of the sRGB gamut. Drag to orbit, pinch or scroll to zoom.

Design and roadmap: [`design/colorspace-plan.md`](design/colorspace-plan.md).

**Up next:** shader-drawn spheres with a radius slider, and fly-through navigation.

## Crochet
Pick a swatch and see roughly how the fabric will look before picking up a hook. Swatches include single crochet, back loop hdc, camel stitch, post rib, basketweave, waffle, griddle and herringbone, each with its written pattern in US terms. Flip between right and wrong side, change the yarn color, or show what each stitch is worked into. `/crochet/gallery` shows every stitch from both sides.

Design and roadmap: [`design/crochet-plan.md`](design/crochet-plan.md). Stitch and project ideas: [`design/crochet-ideas.md`](design/crochet-ideas.md).

**Up next:** an alpine swatch, a per-row color control, checking swatches against real ones, and a builder for designing them without code.

---

Version history is in the [CHANGELOG](CHANGELOG.md).
