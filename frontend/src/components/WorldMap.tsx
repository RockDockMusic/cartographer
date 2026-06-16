'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Crosshair, Hand } from 'lucide-react';
import { BiomeDefs, patternId } from '@/components/BiomeTexture';
import { CompassRose } from '@/components/CompassRose';
import { BIOME_META } from '@/lib/biomes';
import type { MapModel } from '@/hooks/useContractData';
import type { Tile } from '@/lib/contract';

const CELL = 72;
const PAD = 1; // extra ring of empty parchment around the model bounds

interface Props {
  model: MapModel;
  onScout: (x: number, y: number) => void;
  onSelect: (tile: Tile) => void;
  selectedKey: string | null;
  justInked: string | null;
}

export function WorldMap({ model, onScout, onSelect, selectedKey, justInked }: Props) {
  const { byKey, frontier, bounds } = model;

  const minX = bounds.minX - PAD;
  const maxX = bounds.maxX + PAD;
  const minY = bounds.minY - PAD;
  const maxY = bounds.maxY + PAD;
  const cols = maxX - minX + 1;
  const rows = maxY - minY + 1;
  const width = cols * CELL;
  const height = rows * CELL;

  const sx = (x: number) => (x - minX) * CELL;
  const sy = (y: number) => (maxY - y) * CELL; // flip: north is up

  // ---- pan state -----------------------------------------------------------
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const drag = useRef<{ active: boolean; startX: number; startY: number; ox: number; oy: number }>({
    active: false,
    startX: 0,
    startY: 0,
    ox: 0,
    oy: 0,
  });
  const surfaceRef = useRef<HTMLDivElement | null>(null);

  // Center the map on first layout / when bounds grow a lot.
  const centeredRef = useRef(false);
  useEffect(() => {
    if (centeredRef.current) return;
    const el = surfaceRef.current;
    if (!el) return;
    const vw = el.clientWidth;
    const vh = el.clientHeight;
    setPan({ x: (vw - width) / 2, y: (vh - height) / 2 });
    centeredRef.current = true;
  }, [width, height]);

  const onPointerDown = useCallback(
    (e: React.PointerEvent) => {
      if ((e.target as HTMLElement).closest('[data-cell]')) return; // let cells handle clicks
      drag.current = { active: true, startX: e.clientX, startY: e.clientY, ox: pan.x, oy: pan.y };
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    },
    [pan],
  );

  const onPointerMove = useCallback((e: React.PointerEvent) => {
    if (!drag.current.active) return;
    setPan({
      x: drag.current.ox + (e.clientX - drag.current.startX),
      y: drag.current.oy + (e.clientY - drag.current.startY),
    });
  }, []);

  const onPointerUp = useCallback((e: React.PointerEvent) => {
    drag.current.active = false;
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
  }, []);

  const STEP = 96;
  const onKeyDown = useCallback((e: React.KeyboardEvent) => {
    const map: Record<string, [number, number]> = {
      ArrowUp: [0, STEP],
      ArrowDown: [0, -STEP],
      ArrowLeft: [STEP, 0],
      ArrowRight: [-STEP, 0],
    };
    const d = map[e.key];
    if (d) {
      e.preventDefault();
      setPan((p) => ({ x: p.x + d[0], y: p.y + d[1] }));
    }
  }, []);

  return (
    <div
      ref={surfaceRef}
      className="map-canvas relative h-full w-full overflow-hidden paper"
      role="application"
      aria-label="Pannable world map. Drag to pan, or focus and use arrow keys. Tab to reach charted tiles and unexplored squares."
      tabIndex={0}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onKeyDown={onKeyDown}
    >
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{ transform: `translate(${pan.x}px, ${pan.y}px)`, transformOrigin: '0 0' }}
        className="select-none"
      >
        <BiomeDefs />

        {/* faint graticule */}
        <g opacity="0.5">
          {Array.from({ length: cols + 1 }).map((_, i) => (
            <line
              key={`v${i}`}
              x1={i * CELL}
              y1={0}
              x2={i * CELL}
              y2={height}
              stroke="var(--hairline)"
              strokeWidth="1"
            />
          ))}
          {Array.from({ length: rows + 1 }).map((_, i) => (
            <line
              key={`h${i}`}
              x1={0}
              y1={i * CELL}
              x2={width}
              y2={i * CELL}
              stroke="var(--hairline)"
              strokeWidth="1"
            />
          ))}
        </g>

        {/* unexplored fog frontier (scoutable) */}
        {frontier.map((f) => {
          const key = `${f.x},${f.y}`;
          return (
            <g
              key={`fog-${key}`}
              data-cell="fog"
              role="button"
              tabIndex={0}
              aria-label={`Scout the unexplored square at ${f.x}, ${f.y}`}
              transform={`translate(${sx(f.x)}, ${sy(f.y)})`}
              style={{ cursor: 'pointer' }}
              onClick={() => onScout(f.x, f.y)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onScout(f.x, f.y);
                }
              }}
              className="group"
            >
              <rect x={3} y={3} width={CELL - 6} height={CELL - 6} fill="url(#fog-hatch)" opacity="0.7" />
              <rect
                x={3}
                y={3}
                width={CELL - 6}
                height={CELL - 6}
                fill="transparent"
                stroke="var(--hairline-strong)"
                strokeWidth="1"
                strokeDasharray="3 3"
                className="transition-all group-hover:fill-[rgba(31,111,120,0.12)] group-focus:fill-[rgba(31,111,120,0.12)]"
              />
              <Crosshair
                x={CELL / 2 - 7}
                y={CELL / 2 - 7}
                width={14}
                height={14}
                className="opacity-0 transition-opacity group-hover:opacity-70 group-focus:opacity-70"
                color="var(--teal)"
              />
            </g>
          );
        })}

        {/* charted biome tiles */}
        {Array.from(byKey.values()).map((t) => {
          const key = `${t.x},${t.y}`;
          const meta = BIOME_META[t.biome];
          const isSel = selectedKey === key;
          const isNew = justInked === key;
          return (
            <g
              key={`tile-${key}`}
              data-cell="tile"
              role="button"
              tabIndex={0}
              aria-label={`${meta.label} tile, ${t.name}, at ${t.x}, ${t.y}`}
              transform={`translate(${sx(t.x)}, ${sy(t.y)})`}
              style={{ cursor: 'pointer' }}
              onClick={() => onSelect(t)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelect(t);
                }
              }}
              className={isNew ? 'ink-in' : undefined}
            >
              <rect x={1} y={1} width={CELL - 2} height={CELL - 2} fill={meta.fill} />
              <rect x={1} y={1} width={CELL - 2} height={CELL - 2} fill={`url(#${patternId(t.biome)})`} />
              <rect
                x={1}
                y={1}
                width={CELL - 2}
                height={CELL - 2}
                fill="none"
                stroke={isSel ? 'var(--rust)' : 'var(--ink)'}
                strokeWidth={isSel ? 2.4 : 1}
                opacity={isSel ? 0.9 : 0.4}
              />
              <text
                x={CELL / 2}
                y={CELL - 8}
                textAnchor="middle"
                fontSize="8.5"
                fill="var(--ink)"
                fontFamily="var(--font-mono), monospace"
                opacity="0.75"
              >
                {t.name.length > 13 ? `${t.name.slice(0, 12)}\u2026` : t.name}
              </text>
            </g>
          );
        })}
      </svg>

      {/* drawn compass rose, anchored to the frame corner */}
      <div className="pointer-events-none absolute bottom-4 right-4 opacity-90">
        <CompassRose size={92} drift />
      </div>

      {/* offset title cartouche with inline scout CTA */}
      <div className="pointer-events-none absolute left-4 top-4 max-w-xs">
        <div className="paper deckle pointer-events-auto rounded-md px-4 py-3">
          <p className="font-display text-lg text-ink">The Known World</p>
          <p className="mt-1 text-[0.84rem] leading-snug text-sepia">
            Click a hatched square at the frontier to scout it. The Cartographer inks what truly lies there.
          </p>
        </div>
      </div>

      {/* pan hint */}
      <div className="pointer-events-none absolute bottom-4 left-4 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[0.7rem] text-faded" style={{ background: 'rgba(241,231,207,0.7)' }}>
        <Hand size={12} aria-hidden="true" />
        Drag to pan
      </div>
    </div>
  );
}
