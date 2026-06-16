import { createClient } from 'genlayer-js';
import { testnetBradbury } from 'genlayer-js/chains';

// Live CARTOGRAPHER contract on GenLayer Bradbury Testnet.
// The parent build wires the real address and deploy hash in place of these.
export const CONTRACT_ADDRESS =
  '0xFb7374B96020bC818Af63fAE90d4066b71eDEfc1' as const;
export const DEPLOY_TX =
  '0x9f43803e05b09ff824b258473c4265af5efc442d69bae155d88b2b28735861f6' as const;
export const EXPLORER = 'https://explorer-bradbury.genlayer.com';
export const FAUCET = 'https://testnet-faucet.genlayer.foundation/';

export const readClient = createClient({ chain: testnetBradbury });

export const makeWalletClient = (account: `0x${string}`) =>
  createClient({ chain: testnetBradbury, account });

export type WalletClient = ReturnType<typeof makeWalletClient>;

const ADDRESS = CONTRACT_ADDRESS as `0x${string}`;

// ---- char limits mirrored from the contract -----------------------------

export const LIMITS = {
  intent: { min: 3, max: 200 },
} as const;

export const BOUND = 64;

// The canonical, fixed palette of biomes the Cartographer is allowed to ink.
// Order mirrors the contract.
export const BIOMES = [
  'OCEAN',
  'COAST',
  'PLAINS',
  'FOREST',
  'DESERT',
  'MOUNTAIN',
  'MARSH',
  'TUNDRA',
  'VOLCANIC',
  'RUINS',
] as const;

export type Biome = (typeof BIOMES)[number];

export function asBiome(v: unknown): Biome {
  const s = String(v ?? '').trim().toUpperCase();
  return (BIOMES as readonly string[]).includes(s) ? (s as Biome) : 'PLAINS';
}

// ---- shapes returned by the contract views -------------------------------

export interface Tile {
  x: number;
  y: number;
  biome: Biome;
  name: string;
  charter_hex: string;
  note: string;
  created: number;
}

export interface Stats {
  tiles: number;
}

// ---- resilient reads -----------------------------------------------------

export async function withRpcRetry<T>(fn: () => Promise<T>, tries = 4): Promise<T> {
  let last: unknown;
  for (let i = 0; i < tries; i++) {
    try {
      return await fn();
    } catch (e) {
      last = e;
      if (!/rate limit|429|timeout|network|fetch|too many/i.test(String(e))) throw e;
      // backoff: 2.5s, 5s, 10s, 20s
      await new Promise((r) => setTimeout(r, 2500 * 2 ** i));
    }
  }
  throw last;
}

function toRecord<T>(value: unknown): T {
  if (value instanceof Map) {
    const obj: Record<string, unknown> = {};
    for (const [k, v] of value.entries()) obj[String(k)] = normalize(v);
    return obj as T;
  }
  return value as T;
}

function normalize(value: unknown): unknown {
  if (value instanceof Map) return toRecord(value);
  if (Array.isArray(value)) return value.map(normalize);
  if (typeof value === 'bigint') return value.toString();
  return value;
}

function num(v: unknown): number {
  if (typeof v === 'number') return v;
  if (typeof v === 'bigint') return Number(v);
  const n = Number(String(v ?? '0'));
  return Number.isFinite(n) ? n : 0;
}

function str(v: unknown): string {
  return String(v ?? '');
}

function asTile(raw: unknown): Tile {
  const r = toRecord<Record<string, unknown>>(raw);
  return {
    x: num(r.x),
    y: num(r.y),
    biome: asBiome(r.biome),
    name: str(r.name),
    charter_hex: str(r.charter_hex),
    note: str(r.note),
    created: num(r.created),
  };
}

function isEmptyTile(raw: unknown): boolean {
  if (raw == null) return true;
  if (raw instanceof Map) return raw.size === 0;
  if (typeof raw === 'object') return Object.keys(raw as object).length === 0;
  return false;
}

const PAGE = 20;

// Pull every charted tile, paging through get_tiles until a short page lands.
export async function fetchAllTiles(): Promise<Tile[]> {
  const all: Tile[] = [];
  let start = 0;
  for (let guard = 0; guard < 500; guard++) {
    const raw = await withRpcRetry(() =>
      readClient.readContract({ address: ADDRESS, functionName: 'get_tiles', args: [start] }),
    );
    const arr = (normalize(raw) as unknown[]) ?? [];
    for (const t of arr) all.push(asTile(t));
    if (arr.length < PAGE) break;
    start += arr.length;
  }
  return all;
}

export async function fetchTile(x: number, y: number): Promise<Tile | null> {
  const raw = await withRpcRetry(() =>
    readClient.readContract({ address: ADDRESS, functionName: 'get_tile', args: [x, y] }),
  );
  const norm = normalize(raw);
  if (isEmptyTile(norm)) return null;
  return asTile(norm);
}

export async function fetchStats(): Promise<Stats> {
  const raw = await withRpcRetry(() =>
    readClient.readContract({ address: ADDRESS, functionName: 'get_stats', args: [] }),
  );
  const r = toRecord<Record<string, unknown>>(normalize(raw));
  return { tiles: num(r.tiles) };
}

// ---- writes --------------------------------------------------------------

export function chartTile(client: WalletClient, x: number, y: number, intent: string) {
  return client.writeContract({
    address: ADDRESS,
    functionName: 'chart',
    args: [x, y, intent],
    value: 0n,
  });
}

// ---- transaction polling -------------------------------------------------

const STATUS_NAME: Record<string, string> = {
  '1': 'PENDING',
  '2': 'PROPOSING',
  '3': 'COMMITTING',
  '4': 'REVEALING',
  '5': 'ACCEPTED',
  '6': 'UNDETERMINED',
  '7': 'FINALIZED',
  '8': 'CANCELED',
  '12': 'VALIDATORS_TIMEOUT',
  '13': 'LEADER_TIMEOUT',
};

export const statusName = (s: unknown): string =>
  STATUS_NAME[String(s)] ?? String(s ?? 'PENDING').toUpperCase();

// LEADER_TIMEOUT / VALIDATORS_TIMEOUT are intentionally absent: the network
// rotates the leader and retries, so keep polling through them.
const TERMINAL = new Set(['ACCEPTED', 'FINALIZED', 'UNDETERMINED', 'CANCELED']);

export interface LeaderDraft {
  biome: Biome;
  name?: string;
  note?: string;
}

function pick(obj: unknown, key: string): unknown {
  if (obj instanceof Map) return obj.get(key);
  if (obj && typeof obj === 'object') return (obj as Record<string, unknown>)[key];
  return undefined;
}

export function extractLeaderDraft(tx: unknown): LeaderDraft | null {
  try {
    const receipts = pick(pick(tx, 'consensus_data'), 'leader_receipt');
    const first = Array.isArray(receipts) ? receipts[0] : receipts;
    const b64 = pick(pick(first, 'eq_outputs'), '0');
    if (typeof b64 !== 'string' || b64.length === 0) return null;
    const text = atob(b64);
    for (let i = text.length - 1; i >= 0; i--) {
      if (text[i] !== '{') continue;
      try {
        const obj = JSON.parse(text.slice(i)) as Record<string, unknown>;
        if (obj && typeof obj === 'object' && 'biome' in obj) {
          return {
            biome: asBiome(obj.biome),
            name: obj.name !== undefined ? str(obj.name) : undefined,
            note: obj.note !== undefined ? str(obj.note) : undefined,
          };
        }
      } catch {
        /* keep scanning toward the start for a parseable object */
      }
    }
    return null;
  } catch {
    return null;
  }
}

export async function pollUntilDecided(
  client: WalletClient,
  hash: `0x${string}`,
  onUpdate?: (status: string, draft: LeaderDraft | null) => void,
): Promise<{ status: string; draft: LeaderDraft | null }> {
  let draft: LeaderDraft | null = null;
  for (let i = 0; i < 150; i++) {
    const tx = await client
      .getTransaction({ hash } as Parameters<typeof client.getTransaction>[0])
      .catch(() => null);
    const status = statusName(tx ? (tx as { status?: unknown }).status : 'PENDING');
    draft = extractLeaderDraft(tx) ?? draft;
    onUpdate?.(status, draft);
    if (TERMINAL.has(status)) return { status, draft };
    await new Promise((r) => setTimeout(r, 8000));
  }
  return { status: 'TIMEOUT', draft };
}
