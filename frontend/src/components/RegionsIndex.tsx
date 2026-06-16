'use client';

import { BiomeSwatch } from '@/components/BiomeTexture';
import { BIOME_LIST } from '@/lib/biomes';
import type { Tile } from '@/lib/contract';

// The regions index: every biome in the fixed palette as an engraved cartouche
// card, annotated with how many of that biome have been charted so far.
export function RegionsIndex({ tiles }: { tiles: Tile[] }) {
  const counts = new Map<string, number>();
  for (const t of tiles) counts.set(t.biome, (counts.get(t.biome) ?? 0) + 1);

  return (
    <section
      aria-labelledby="regions-title"
      className="paper border-t px-4 py-10 sm:px-6"
      style={{ borderColor: 'var(--hairline-strong)' }}
    >
      <div className="mx-auto max-w-[1100px]">
        <p className="font-mono text-[0.72rem] uppercase tracking-[0.22em] text-faded">The legend</p>
        <h2 id="regions-title" className="mt-1 font-display text-3xl text-ink">
          Regions index
        </h2>
        <p className="mt-1 max-w-2xl text-[0.9rem] leading-relaxed text-sepia">
          The ten terrains the Cartographer may ink. Each is drawn with its own hand-struck texture.
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {BIOME_LIST.map((b) => (
            <div
              key={b.key}
              className="rounded-lg border p-4"
              style={{ borderColor: 'var(--hairline-strong)' }}
            >
              <div className="flex items-center gap-3">
                <BiomeSwatch biome={b.key} size={52} />
                <div>
                  <p className="font-display text-lg leading-none text-ink">{b.label}</p>
                  <p className="mt-1 font-mono text-[0.7rem] text-faded">
                    {counts.get(b.key) ?? 0} charted
                  </p>
                </div>
              </div>
              <p className="mt-3 text-[0.84rem] leading-snug text-sepia">{b.blurb}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
