'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { SurveyTheater } from '@/components/SurveyTheater';
import { BIOME_META } from '@/lib/biomes';
import { LIMITS, type Biome } from '@/lib/contract';
import { bearing } from '@/lib/format';
import type { TxState } from '@/hooks/useTransaction';

interface Props {
  open: boolean;
  target: { x: number; y: number } | null;
  neighborBiomes: Biome[];
  tx: TxState;
  onSubmit: (intent: string) => void;
  onClose: () => void;
}

export function ScoutOverlay({ open, target, neighborBiomes, tx, onSubmit, onClose }: Props) {
  const [intent, setIntent] = useState('');
  const areaRef = useRef<HTMLTextAreaElement | null>(null);

  const inFlight = tx.phase === 'wallet' || tx.phase === 'submitted' || tx.phase === 'consensus';
  const showTheater = inFlight || tx.phase === 'confirmed';

  useEffect(() => {
    if (open) {
      setIntent('');
      setTimeout(() => areaRef.current?.focus(), 60);
    }
  }, [open, target]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !inFlight) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, inFlight, onClose]);

  const len = intent.trim().length;
  const valid = len >= LIMITS.intent.min && len <= LIMITS.intent.max;

  return (
    <AnimatePresence>
      {open && target ? (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div
            className="absolute inset-0 bg-ink/40 backdrop-blur-[1px]"
            onClick={() => !inFlight && onClose()}
            aria-hidden="true"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="scout-title"
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 300, damping: 28 }}
            className="paper deckle relative z-10 w-[min(94vw,32rem)] rounded-lg p-6 scroll-thin"
            style={{ maxHeight: '88vh', overflowY: 'auto' }}
          >
            {!inFlight ? (
              <button
                type="button"
                onClick={onClose}
                className="absolute right-4 top-4 text-faded hover:text-ink"
                aria-label="Close scout console"
              >
                <X size={18} aria-hidden="true" />
              </button>
            ) : null}

            <p className="font-mono text-[0.7rem] uppercase tracking-[0.2em] text-faded">Scout console</p>
            <h2 id="scout-title" className="mt-1 font-display text-2xl text-ink">
              Unexplored square at {target.x}, {target.y}
            </h2>
            <p className="mt-1 font-mono text-[0.78rem] text-sepia">{bearing(target.x, target.y)}</p>

            {neighborBiomes.length ? (
              <p className="mt-3 text-[0.86rem] leading-snug text-sepia">
                Borders{' '}
                {neighborBiomes.map((b, i) => (
                  <span key={`${b}-${i}`} className="text-ink">
                    {BIOME_META[b].label}
                    {i < neighborBiomes.length - 1 ? ', ' : ''}
                  </span>
                ))}
                . The Cartographer weighs these neighbors against your report.
              </p>
            ) : null}

            {showTheater ? (
              <>
                <SurveyTheater tx={tx} />
                {tx.phase === 'error' ? (
                  <p className="mt-3 text-[0.86rem] text-rust" role="alert">
                    {tx.error}
                  </p>
                ) : null}
                {tx.phase === 'confirmed' || tx.phase === 'error' ? (
                  <button
                    type="button"
                    onClick={onClose}
                    className="mt-5 w-full rounded-md px-4 py-2.5 font-mono text-[0.84rem] text-vellum"
                    style={{ background: 'var(--teal)' }}
                  >
                    {tx.phase === 'confirmed' ? 'Return to the map' : 'Close'}
                  </button>
                ) : null}
              </>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (valid) onSubmit(intent.trim());
                }}
                className="mt-4"
              >
                <label htmlFor="scout-intent" className="font-mono text-[0.78rem] text-sepia">
                  What do you expect to find here?
                </label>
                <textarea
                  id="scout-intent"
                  ref={areaRef}
                  value={intent}
                  onChange={(e) => setIntent(e.target.value)}
                  rows={4}
                  maxLength={LIMITS.intent.max + 40}
                  placeholder="A reed-choked delta where the river spills into shallow brackish water..."
                  className="mt-1.5 w-full resize-none rounded-md border bg-vellum/60 px-3 py-2.5 text-[0.95rem] text-ink placeholder:text-faded focus:outline-none"
                  style={{ borderColor: 'var(--hairline-strong)' }}
                />
                <div className="mt-1 flex items-center justify-between font-mono text-[0.72rem]">
                  <span className={valid || len === 0 ? 'text-faded' : 'text-rust'}>
                    {LIMITS.intent.min}-{LIMITS.intent.max} characters
                  </span>
                  <span className="text-faded tabular">{len}</span>
                </div>
                <button
                  type="submit"
                  disabled={!valid}
                  className="mt-4 w-full rounded-md px-4 py-2.5 font-mono text-[0.84rem] text-vellum disabled:opacity-50"
                  style={{ background: 'var(--rust)' }}
                >
                  Dispatch the survey
                </button>
                <p className="mt-2 text-center font-mono text-[0.7rem] text-faded">
                  Your report guides the Cartographer; it does not command it.
                </p>
              </form>
            )}
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
