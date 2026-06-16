'use client';

import { motion } from 'framer-motion';
import { Check, Compass, Feather, PenTool, Users } from 'lucide-react';
import { BiomeSwatch } from '@/components/BiomeTexture';
import { BIOME_META } from '@/lib/biomes';
import type { TxState } from '@/hooks/useTransaction';

interface Stage {
  key: string;
  label: string;
  icon: typeof Compass;
}

const STAGES: Stage[] = [
  { key: 'submission', label: 'Survey dispatched', icon: Feather },
  { key: 'surveying', label: 'Cartographer surveying', icon: Compass },
  { key: 'validators', label: 'Validators re-running the survey', icon: Users },
  { key: 'inking', label: 'Inking the tile under consensus', icon: PenTool },
];

function activeIndex(tx: TxState): number {
  if (tx.phase === 'wallet') return 0;
  if (tx.phase === 'submitted') return 0;
  if (tx.phase === 'confirmed') return STAGES.length; // all done
  const s = tx.liveStatus;
  if (s === 'PENDING' || s === 'PROPOSING' || s === '') return 1;
  if (s === 'COMMITTING' || s === 'REVEALING') return 2;
  if (s === 'ACCEPTED' || s === 'FINALIZED') return 3;
  return 1;
}

export function SurveyTheater({ tx }: { tx: TxState }) {
  const idx = activeIndex(tx);
  const draft = tx.draft;
  const confirmed = tx.phase === 'confirmed';
  const finalBiome = draft?.biome ?? null;

  return (
    <div className="mt-2">
      <ol className="space-y-2.5">
        {STAGES.map((st, i) => {
          const done = i < idx || confirmed;
          const active = i === idx && !confirmed;
          const Icon = st.icon;
          return (
            <li key={st.key} className="flex items-center gap-3">
              <span
                className="flex h-8 w-8 flex-none items-center justify-center rounded-full border"
                style={{
                  borderColor: done || active ? 'var(--teal)' : 'var(--hairline-strong)',
                  background: done ? 'rgba(31,111,120,0.16)' : 'transparent',
                }}
              >
                {done ? (
                  <Check size={15} color="var(--teal)" aria-hidden="true" />
                ) : (
                  <Icon
                    size={15}
                    color={active ? 'var(--teal)' : 'var(--faded)'}
                    className={active && st.key === 'surveying' ? 'compass-drift' : undefined}
                    aria-hidden="true"
                  />
                )}
              </span>
              <span
                className="font-mono text-[0.82rem]"
                style={{ color: done || active ? 'var(--ink)' : 'var(--faded)' }}
              >
                {st.label}
              </span>
            </li>
          );
        })}
      </ol>

      {/* leader draft peek, labeled as in-flight under consensus */}
      {draft && !confirmed ? (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-4 rounded-md border border-dashed p-3"
          style={{ borderColor: 'var(--gild)', background: 'rgba(169,132,47,0.08)' }}
        >
          <p className="font-mono text-[0.68rem] uppercase tracking-[0.16em] text-gild">
            Cartographer survey, inking under consensus
          </p>
          <div className="mt-2 flex items-center gap-3">
            <BiomeSwatch biome={draft.biome} size={44} />
            <div>
              <p className="font-display text-lg leading-none text-ink">
                {BIOME_META[draft.biome].label}
              </p>
              {draft.name ? <p className="mt-0.5 text-[0.85rem] text-sepia">{draft.name}</p> : null}
            </div>
          </div>
          {draft.note ? <p className="mt-2 text-[0.82rem] italic leading-snug text-sepia">{draft.note}</p> : null}
        </motion.div>
      ) : null}

      {confirmed && finalBiome ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          className="mt-4 flex items-center gap-3 rounded-md border p-3"
          style={{ borderColor: 'var(--teal)', background: 'rgba(31,111,120,0.10)' }}
        >
          <BiomeSwatch biome={finalBiome} size={48} />
          <div>
            <p className="font-mono text-[0.68rem] uppercase tracking-[0.16em] text-teal">Inked under consensus</p>
            <p className="font-display text-xl leading-none text-ink">{BIOME_META[finalBiome].label}</p>
            {draft?.name ? <p className="mt-0.5 text-[0.85rem] text-sepia">{draft.name}</p> : null}
          </div>
        </motion.div>
      ) : null}
    </div>
  );
}
