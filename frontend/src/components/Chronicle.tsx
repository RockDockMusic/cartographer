'use client';

import { BiomeSwatch } from '@/components/BiomeTexture';
import { CartoucheSkeleton } from '@/components/Skeleton';
import { BIOME_META } from '@/lib/biomes';
import { shortHex, bearing } from '@/lib/format';
import type { Tile } from '@/lib/contract';

// The discoveries chronicle: recent inked tiles as small cartouches, newest
// first. Each opens the full tile detail.
export function Chronicle({
  tiles,
  loading,
  onSelect,
}: {
  tiles: Tile[];
  loading: boolean;
  onSelect: (tile: Tile) => void;
}) {
  const recent = [...tiles].sort((a, b) => b.created - a.created).slice(0, 8);

  return (
    <section aria-labelledby="chronicle-title" className="px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-[1100px]">
        <p className="font-mono text-[0.72rem] uppercase tracking-[0.22em] text-faded">Field log</p>
        <h2 id="chronicle-title" className="mt-1 font-display text-3xl text-ink">
          Discoveries chronicle
        </h2>

        {loading && tiles.length === 0 ? (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <CartoucheSkeleton key={i} />
            ))}
          </div>
        ) : recent.length === 0 ? (
          <p className="mt-6 text-[0.92rem] italic text-sepia">
            The chronicle is empty. Only Origin stands; scout the frontier to write the first entry.
          </p>
        ) : (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {recent.map((t) => {
              const m = BIOME_META[t.biome];
              return (
                <button
                  key={`${t.x},${t.y}`}
                  type="button"
                  onClick={() => onSelect(t)}
                  className="paper deckle group flex items-start gap-3 rounded-lg p-4 text-left transition-transform hover:-translate-y-0.5"
                >
                  <div className="flex-none">
                    <BiomeSwatch biome={t.biome} size={56} />
                  </div>
                  <div className="min-w-0">
                    <p className="font-mono text-[0.66rem] uppercase tracking-[0.14em] text-faded">{m.label}</p>
                    <p className="truncate font-display text-lg text-ink" title={t.name}>
                      {t.name}
                    </p>
                    <p className="mt-0.5 font-mono text-[0.72rem] text-sepia">{bearing(t.x, t.y)}</p>
                    <p className="mt-1 font-mono text-[0.7rem] text-faded">by {shortHex(t.charter_hex)}</p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
