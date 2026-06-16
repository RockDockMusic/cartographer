'use client';

import { useCallback, useMemo, useRef, useState } from 'react';
import { GrainCanvas } from '@/components/GrainCanvas';
import { Masthead } from '@/components/Masthead';
import { WorldMap } from '@/components/WorldMap';
import { LegendBand } from '@/components/LegendBand';
import { ScoutConsoleSection } from '@/components/ScoutConsoleSection';
import { Chronicle } from '@/components/Chronicle';
import { RegionsIndex } from '@/components/RegionsIndex';
import { Footer } from '@/components/Footer';
import { ScoutOverlay } from '@/components/ScoutOverlay';
import { TileCartouche, type NeighborInfo } from '@/components/TileCartouche';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Toasts, type ToastItem } from '@/components/Toasts';
import { ErrorState } from '@/components/ErrorState';
import { MapSkeleton } from '@/components/Skeleton';
import { DataErrorBoundary } from '@/components/DataErrorBoundary';
import { useWallet } from '@/hooks/useWallet';
import { useAtlasData, tileKey } from '@/hooks/useContractData';
import { useTransaction } from '@/hooks/useTransaction';
import { chartTile, type Biome, type Tile } from '@/lib/contract';

const DIRS: ReadonlyArray<{ dir: string; dx: number; dy: number }> = [
  { dir: 'North', dx: 0, dy: 1 },
  { dir: 'East', dx: 1, dy: 0 },
  { dir: 'South', dx: 0, dy: -1 },
  { dir: 'West', dx: -1, dy: 0 },
];

export default function Page() {
  const wallet = useWallet();
  const atlas = useAtlasData();
  const tx = useTransaction();

  const [selected, setSelected] = useState<Tile | null>(null);
  const [scoutTarget, setScoutTarget] = useState<{ x: number; y: number } | null>(null);
  const [scoutOpen, setScoutOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingIntent, setPendingIntent] = useState('');
  const [justInked, setJustInked] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const mapRef = useRef<HTMLDivElement | null>(null);
  const toastSeq = useRef(0);

  const pushToast = useCallback((t: Omit<ToastItem, 'id'>, ttl = 6000) => {
    const id = ++toastSeq.current;
    setToasts((cur) => [...cur, { ...t, id }]);
    if (ttl > 0) setTimeout(() => setToasts((cur) => cur.filter((x) => x.id !== id)), ttl);
    return id;
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((cur) => cur.filter((x) => x.id !== id));
  }, []);

  // ---- neighbor biomes for the scout target -------------------------------
  const scoutNeighbors = useMemo<Biome[]>(() => {
    if (!scoutTarget) return [];
    const out: Biome[] = [];
    for (const d of DIRS) {
      const t = atlas.model.byKey.get(tileKey(scoutTarget.x + d.dx, scoutTarget.y + d.dy));
      if (t) out.push(t.biome);
    }
    return out;
  }, [scoutTarget, atlas.model]);

  const selectedNeighbors = useMemo<NeighborInfo[]>(() => {
    if (!selected) return [];
    return DIRS.map((d) => ({
      dir: d.dir,
      x: selected.x + d.dx,
      y: selected.y + d.dy,
      tile: atlas.model.byKey.get(tileKey(selected.x + d.dx, selected.y + d.dy)) ?? null,
    }));
  }, [selected, atlas.model]);

  // ---- scouting flow ------------------------------------------------------
  const openScout = useCallback(
    (x: number, y: number) => {
      setSelected(null);
      setScoutTarget({ x, y });
      setScoutOpen(true);
      tx.reset();
    },
    [tx],
  );

  const onScoutSubmit = useCallback(
    (intent: string) => {
      if (!wallet.address) {
        pushToast({ kind: 'error', title: 'Connect your instrument', body: 'A wallet is needed to chart a tile.' });
        wallet.connect();
        return;
      }
      if (!wallet.onChain) {
        pushToast({ kind: 'error', title: 'Wrong network', body: 'Switch to Bradbury Testnet to chart.' });
        return;
      }
      setPendingIntent(intent);
      setConfirmOpen(true);
    },
    [wallet, pushToast],
  );

  const runChart = useCallback(async () => {
    setConfirmOpen(false);
    const target = scoutTarget;
    const account = wallet.address;
    if (!target || !account) return;
    const key = tileKey(target.x, target.y);

    const pendingId = pushToast(
      { kind: 'pending', title: 'Survey dispatched', body: `Charting ${target.x}, ${target.y} under consensus.` },
      0,
    );

    await tx.run({
      account,
      send: (client) => chartTile(client, target.x, target.y, pendingIntent),
      onBusy: atlas.setBusy,
      onConfirmed: async (_status, draft) => {
        dismissToast(pendingId);
        setJustInked(key);
        setTimeout(() => setJustInked(null), 2600);
        pushToast({
          kind: 'success',
          title: 'Tile inked',
          body: draft?.biome ? `The Cartographer charted ${draft.biome.toLowerCase()}.` : 'A new tile joined the map.',
        });
        await atlas.refresh();
      },
    });
  }, [scoutTarget, wallet.address, pendingIntent, tx, atlas, pushToast, dismissToast]);

  // surface tx errors as a toast (once, on transition handled by phase check)
  const lastErr = useRef<string | null>(null);
  if (tx.state.phase === 'error' && tx.state.error && tx.state.error !== lastErr.current) {
    lastErr.current = tx.state.error;
    pushToast({ kind: 'error', title: 'Survey failed', body: tx.state.error });
  }
  if (tx.state.phase !== 'error') lastErr.current = null;

  const closeScout = useCallback(() => {
    setScoutOpen(false);
    setScoutTarget(null);
    tx.reset();
  }, [tx]);

  const jumpToMap = useCallback(() => {
    mapRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const tilesCharted = atlas.stats?.tiles ?? (atlas.tiles.length || null);

  return (
    <main className="relative min-h-full">
      <GrainCanvas />

      <div className="relative z-10">
        <Masthead
          wallet={wallet}
          tilesCharted={tilesCharted}
          frontierCount={atlas.model.frontier.length}
          loading={atlas.loading}
        />

        {/* full-bleed live map hero */}
        <section ref={mapRef} aria-label="Live world map" className="relative">
          <div className="h-[68vh] min-h-[420px] w-full border-b" style={{ borderColor: 'var(--hairline-strong)' }}>
            {atlas.error && atlas.tiles.length === 0 ? (
              <div className="flex h-full items-center justify-center p-6">
                <ErrorState message={atlas.error} diagnostic={atlas.diagnostic} onRetry={atlas.refresh} />
              </div>
            ) : atlas.loading && atlas.tiles.length === 0 ? (
              <div className="flex h-full items-center justify-center">
                <div className="w-full max-w-2xl">
                  <MapSkeleton />
                  <p className="text-center font-mono text-[0.8rem] text-faded">Unrolling the atlas...</p>
                </div>
              </div>
            ) : (
              <WorldMap
                model={atlas.model}
                onScout={openScout}
                onSelect={setSelected}
                selectedKey={selected ? tileKey(selected.x, selected.y) : null}
                justInked={justInked}
              />
            )}
          </div>
        </section>

        <LegendBand />

        <DataErrorBoundary>
          <ScoutConsoleSection
            wallet={wallet}
            frontierCount={atlas.model.frontier.length}
            onJumpToMap={jumpToMap}
          />
          <Chronicle tiles={atlas.tiles} loading={atlas.loading} onSelect={setSelected} />
          <RegionsIndex tiles={atlas.tiles} />
        </DataErrorBoundary>

        <Footer />
      </div>

      <ScoutOverlay
        open={scoutOpen}
        target={scoutTarget}
        neighborBiomes={scoutNeighbors}
        tx={tx.state}
        onSubmit={onScoutSubmit}
        onClose={closeScout}
      />

      <TileCartouche
        tile={selected}
        neighbors={selectedNeighbors}
        onClose={() => setSelected(null)}
        onScout={openScout}
      />

      <ConfirmDialog
        open={confirmOpen}
        title="Dispatch this survey?"
        body="This submits a transaction on Bradbury Testnet. Network fees apply. Continue?"
        confirmLabel="Dispatch survey"
        onConfirm={runChart}
        onCancel={() => setConfirmOpen(false)}
      />

      <Toasts items={toasts} onDismiss={dismissToast} />
    </main>
  );
}
