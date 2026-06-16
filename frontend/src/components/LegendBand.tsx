'use client';

import { Crosshair, GitBranch, PenTool } from 'lucide-react';

const STEPS = [
  {
    icon: Crosshair,
    title: 'Scout the frontier',
    body: 'Every new tile must border land already charted. Pick a hatched square touching the known world and report what you expect to find.',
  },
  {
    icon: PenTool,
    title: 'The Cartographer inks it',
    body: 'An on-chain AI weighs the neighboring biomes against your report and generates the terrain that truly lies there. It draws the land; it does not grade you.',
  },
  {
    icon: GitBranch,
    title: 'Consensus settles the tile',
    body: 'Validators independently re-survey and must agree on the biome exactly before it is inked. The map grows as one connected landmass.',
  },
];

export function LegendBand() {
  return (
    <section
      aria-labelledby="legend-title"
      className="paper border-y px-4 py-10 sm:px-6"
      style={{ borderColor: 'var(--hairline-strong)' }}
    >
      <div className="mx-auto max-w-[1100px]">
        <p className="text-center font-mono text-[0.72rem] uppercase tracking-[0.22em] text-faded">
          How the frontier grows
        </p>
        <h2 id="legend-title" className="mt-1 text-center font-display text-3xl text-ink">
          One adjacent square at a time
        </h2>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {STEPS.map((s, i) => {
            const Icon = s.icon;
            return (
              <div key={s.title} className="rounded-lg border p-5" style={{ borderColor: 'var(--hairline-strong)' }}>
                <div className="flex items-center gap-3">
                  <span
                    className="flex h-9 w-9 items-center justify-center rounded-full"
                    style={{ background: 'rgba(31,111,120,0.14)' }}
                  >
                    <Icon size={17} color="var(--teal)" aria-hidden="true" />
                  </span>
                  <span className="font-mono text-[0.74rem] text-faded">0{i + 1}</span>
                </div>
                <h3 className="mt-3 font-display text-xl text-ink">{s.title}</h3>
                <p className="mt-1.5 text-[0.9rem] leading-relaxed text-sepia">{s.body}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
