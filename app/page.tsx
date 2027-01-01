"use client";
import Link from "next/link";

import { useMounted } from "@/app/hooks/useMounted";

const FEATURES = [
  {
    href: "/repeatable-bowl",
    emoji: "🥣",
    name: "Infinitely Repeatable Meal",
    description: "Build a meal-prep bowl, then get the shopping list, prep steps and calories.",
  },
  {
    href: "/blossom",
    emoji: "🌸",
    name: "Blossom Chore Tracker",
    description: "Keep up with chores and self-care, with a flower for each task you finish.",
  },
  {
    href: "/cascades",
    emoji: "🟪",
    name: "Cascades Game",
    description: "A match-3 puzzle: line up tiles and watch the chain reactions.",
  },
  {
    href: "/writing",
    emoji: "🖋️",
    name: "Writing Tool for Authors",
    description: "Organize writing projects into sections, with notes alongside your draft.",
  },
  {
    href: "/chord-machine",
    emoji: "🎹",
    name: "Chord Machine",
    description: "Generate chord progressions and hear them played back.",
  },
  {
    href: "/colorspace",
    emoji: "🌈",
    name: "Color Space",
    description: "Float through an interactive 3D map of color.",
  },
  {
    href: "/hourly",
    emoji: "⏱️",
    name: "Hourly Log",
    description: "Log what you just finished and see where the day went.",
  },
  {
    href: "/crochet",
    emoji: "🧶",
    name: "Crochet Swatches",
    description: "Stack rows of stitches and preview how the fabric will look.",
  },
];

export default function Home() {
  const mounted = useMounted();

  return (
    <div className="page page--home">
        <div className={`content ${mounted ? "visible" : ""}`}>
          <p className="eyebrow">Welcome to</p>

          <h1 className="title">
            Christina&apos;s<br />
            <em>Cozy Chaos</em>
          </h1>

          <div className="divider" />

          <p className="tagline">
            A personal little corner of the internet,<br />
            somewhat organized and wonderfully random.
          </p>

          <p className="subtext">Apps, recipes & everyday chaos — coming together</p>

          <ul className="home-cards">
            {FEATURES.map((feature) => (
              <li key={feature.href}>
                <Link href={feature.href} className="home-card">
                  {/* Placeholder until each feature has its own image */}
                  <span className="home-card-image" aria-hidden="true">{feature.emoji}</span>
                  <span className="home-card-body">
                    <h2 className="home-card-name">{feature.name}</h2>
                    <span className="home-card-description">{feature.description}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>

          <p className="signature">
            Built with love & <span>more than a few detours</span> by Christina
          </p>
        </div>
      </div>
  );
}
