'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useEffect } from 'react';
import { X } from 'lucide-react';
import { BiomeSwatch } from '@/components/BiomeTexture';
import { Copyable } from '@/components/Copyable';
import { BIOME_META } from '@/lib/biomes';
import { bearing } from '@/lib/format';
import type { Biome, Tile } from '@/lib/contract';

export interface NeighborInfo {
  dir: string;
  x: number;
  y: number;
  tile: Tile | null;
}

export function TileCartouche({
  tile,
  neighbors,
  onClose,
  onScout,
}: {
  tile: Tile | null;
  neighbors: NeighborInfo[];
  onClose: () => void;
  onScout: (x: number, y: number) => void;
}) {
  useEffect(() => {
    if (!tile) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tile, onClose]);

  const meta = tile ? BIOME_META[tile.biome] : null;

  return (
    <AnimatePresence>
      {tile && meta ? (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="absolute inset-0 bg-ink/40 backdrop-blur-[1px]" onClick={onClose} aria-hidden="true" />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="cartouche-title"
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 300, damping: 28 }}
            className="paper deckle relative z-10 w-[min(94vw,34rem)] rounded-lg p-6 scroll-thin"
            style={{ maxHeight: '88vh', overflowY: 'auto' }}
          >
            <button
              type="button"
              onClick={onClose}
              className="absolute right-4 top-4 text-faded hover:text-ink"
              aria-label="Close tile detail"
            >
              <X size={18} aria-hidden="true" />
            </button>

            {/* ornate cartouche head */}
            <div className="flex items-start gap-4">
              <div className="flex-none">
                <BiomeSwatch biome={tile.biome} size={84} />
              </div>
              <div className="min-w-0">
                <p className="font-mono text-[0.7rem] uppercase tracking-[0.2em] text-faded">{meta.label}</p>
                <h2 id="cartouche-title" className="font-display text-3xl leading-tight text-ink">
                  {tile.name}
                </h2>
                <p className="mt-1 font-mono text-[0.78rem] text-sepia">
                  {tile.x}, {tile.y} {'\u00b7'} {bearing(tile.x, tile.y)}
                </p>
              </div>
            </div>

            <div className="ink-rule my-4" />

            {tile.note ? (
              <p className="text-[0.96rem] italic leading-relaxed text-ink">&ldquo;{tile.note}&rdquo;</p>
            ) : (
              <p className="text-[0.9rem] italic text-faded">No field note was recorded for this tile.</p>
            )}

            <div className="mt-4 grid grid-cols-2 gap-3 font-mono text-[0.78rem]">
              <div>
                <p className="uppercase tracking-[0.14em] text-faded">Charted by</p>
                <Copyable value={tile.charter_hex} label={`${tile.charter_hex.slice(0, 8)}\u2026${tile.charter_hex.slice(-4)}`} className="mt-0.5" />
              </div>
              <div>
                <p className="uppercase tracking-[0.14em] text-faded">Survey order</p>
                <p className="mt-0.5 text-ink tabular">#{tile.created}</p>
              </div>
            </div>

            <div className="mt-4">
              <p className="font-mono text-[0.74rem] uppercase tracking-[0.14em] text-faded">Neighbors</p>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {neighbors.map((n) => (
                  <NeighborCell key={n.dir} info={n} onScout={onScout} onClose={onClose} />
                ))}
              </div>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

function NeighborCell({
  info,
  onScout,
  onClose,
}: {
  info: NeighborInfo;
  onScout: (x: number, y: number) => void;
  onClose: () => void;
}) {
  if (info.tile) {
    const m = BIOME_META[info.tile.biome as Biome];
    return (
      <div className="rounded-md border p-2 text-center" style={{ borderColor: 'var(--hairline-strong)' }}>
        <p className="font-mono text-[0.66rem] uppercase tracking-[0.12em] text-faded">{info.dir}</p>
        <p className="mt-0.5 truncate font-display text-[0.95rem] text-ink" title={info.tile.name}>
          {m.label}
        </p>
      </div>
    );
  }
  return (
    <button
      type="button"
      onClick={() => {
        onClose();
        onScout(info.x, info.y);
      }}
      className="rounded-md border border-dashed p-2 text-center transition-colors hover:bg-teal/10"
      style={{ borderColor: 'var(--hairline-strong)' }}
    >
      <p className="font-mono text-[0.66rem] uppercase tracking-[0.12em] text-faded">{info.dir}</p>
      <p className="mt-0.5 font-mono text-[0.78rem] text-teal">Unexplored</p>
    </button>
  );
}

// NeighborInfo is exported above for use by the page when assembling neighbors.
