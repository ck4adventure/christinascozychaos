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
    isPrivate: true,
    demoHref: "/blossom-demo",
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
    isPrivate: true,
    demoHref: "/writing-demo",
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
    isPrivate: true,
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

          <ul className="home-cards">
            {FEATURES.map((feature) => (
              <li key={feature.href}>
                <div className="home-card">
                  {/* Placeholder until each feature has its own image */}
                  <span className="home-card-image" aria-hidden="true">{feature.emoji}</span>
                  <div className="home-card-body">
                    <h2 className="home-card-name">
                      {/* Stretched over the whole card in CSS */}
                      <Link href={feature.href} className="home-card-link">{feature.name}</Link>
                    </h2>
                    <p className="home-card-description">{feature.description}</p>
                    {feature.isPrivate && (
                      <div className="home-card-footer">
                        <span className="home-card-label">Private</span>
                        {feature.demoHref && (
                          <Link href={feature.demoHref} className="home-card-demo">
                            Try the demo<span className="sr-only"> of {feature.name}</span>
                          </Link>
                        )}
                      </div>
                    )}
                  </div>
                </div>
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
