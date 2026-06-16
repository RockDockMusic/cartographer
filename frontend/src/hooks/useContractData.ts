'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BOUND, fetchAllTiles, fetchStats, Stats, Tile } from '@/lib/contract';

const POLL_MS = 90_000;

interface Classified {
  message: string;
  diagnostic: boolean;
}

function classifyError(e: unknown): Classified {
  const msg = String(e);
  if (/contract not found|execution reverted|no contract/i.test(msg)) {
    return {
      message: 'No atlas exists at the configured address on Bradbury.',
      diagnostic: true,
    };
  }
  if (/rate limit|429|too many/i.test(msg)) {
    return { message: 'The network is rate limiting reads. Retrying shortly.', diagnostic: false };
  }
  return {
    message: 'The atlas is unreachable. Check your connection and retry.',
    diagnostic: false,
  };
}

export function tileKey(x: number, y: number): string {
  return `${x},${y}`;
}

const NEIGHBORS: ReadonlyArray<readonly [number, number]> = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

export interface MapModel {
  tiles: Tile[];
  byKey: Map<string, Tile>;
  // fog cells: unexplored squares orthogonally adjacent to the charted frontier
  frontier: Array<{ x: number; y: number }>;
  bounds: { minX: number; maxX: number; minY: number; maxY: number };
}

// Assemble the flat tile list into a coordinate map plus the scoutable frontier.
export function buildMapModel(tiles: Tile[]): MapModel {
  const byKey = new Map<string, Tile>();
  for (const t of tiles) byKey.set(tileKey(t.x, t.y), t);

  const frontierSet = new Map<string, { x: number; y: number }>();
  for (const t of tiles) {
    for (const [dx, dy] of NEIGHBORS) {
      const nx = t.x + dx;
      const ny = t.y + dy;
      if (Math.abs(nx) > BOUND || Math.abs(ny) > BOUND) continue;
      const k = tileKey(nx, ny);
      if (byKey.has(k)) continue;
      frontierSet.set(k, { x: nx, y: ny });
    }
  }

  let minX = 0;
  let maxX = 0;
  let minY = 0;
  let maxY = 0;
  const consider = (x: number, y: number) => {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  };
  for (const t of tiles) consider(t.x, t.y);
  for (const f of frontierSet.values()) consider(f.x, f.y);

  return {
    tiles,
    byKey,
    frontier: Array.from(frontierSet.values()),
    bounds: { minX, maxX, minY, maxY },
  };
}

export interface AtlasData {
  tiles: Tile[];
  model: MapModel;
  stats: Stats | null;
  loading: boolean;
  error: string | null;
  diagnostic: boolean;
  refresh: () => Promise<void>;
  setBusy: (busy: boolean) => void;
}

export function useAtlasData(): AtlasData {
  const [tiles, setTiles] = useState<Tile[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [diagnostic, setDiagnostic] = useState(false);

  const alive = useRef(true);
  const busy = useRef(false);

  const load = useCallback(async () => {
    try {
      const [ts, st] = await Promise.all([fetchAllTiles(), fetchStats()]);
      if (!alive.current) return;
      setTiles(ts);
      setStats(st);
      setError(null);
      setDiagnostic(false);
    } catch (e) {
      if (!alive.current) return;
      const c = classifyError(e);
      setError(c.message);
      setDiagnostic(c.diagnostic);
    } finally {
      if (alive.current) setLoading(false);
    }
  }, []);

  const refresh = useCallback(async () => {
    await load();
  }, [load]);

  const setBusy = useCallback((b: boolean) => {
    busy.current = b;
  }, []);

  useEffect(() => {
    alive.current = true;
    load();
    const id = setInterval(() => {
      if (busy.current) return; // pause polling entirely while a tx is in flight
      load();
    }, POLL_MS);
    return () => {
      alive.current = false;
      clearInterval(id);
    };
  }, [load]);

  const model = useMemo(() => buildMapModel(tiles), [tiles]);

  return { tiles, model, stats, loading, error, diagnostic, refresh, setBusy };
}
