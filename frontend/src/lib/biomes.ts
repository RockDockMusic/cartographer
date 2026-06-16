import type { Biome } from '@/lib/contract';

export interface BiomeMeta {
  key: Biome;
  label: string;
  // base fill drawn under the hand-drawn texture
  fill: string;
  ink: string;
  blurb: string;
}

// Each biome carries its own palette within the antique-atlas family. The
// hand-drawn SVG texture for each is rendered by <BiomeTexture/>.
export const BIOME_META: Record<Biome, BiomeMeta> = {
  OCEAN: {
    key: 'OCEAN',
    label: 'Ocean',
    fill: '#cfe0db',
    ink: '#1f6f78',
    blurb: 'Open water, stippled in fine sea dots, where the known world dissolves into blue.',
  },
  COAST: {
    key: 'COAST',
    label: 'Coast',
    fill: '#dcdcc4',
    ink: '#2f7a6b',
    blurb: 'The inked seam where land meets sea, drawn with a feathered shoreline.',
  },
  PLAINS: {
    key: 'PLAINS',
    label: 'Plains',
    fill: '#e3d8b4',
    ink: '#7a6a32',
    blurb: 'Open grassland, marked with sparse tufts and a calm, level hand.',
  },
  FOREST: {
    key: 'FOREST',
    label: 'Forest',
    fill: '#cdd6ad',
    ink: '#3f5a2c',
    blurb: 'Dense woodland, charted with small clustered tree glyphs.',
  },
  DESERT: {
    key: 'DESERT',
    label: 'Desert',
    fill: '#eddcaf',
    ink: '#b58a3e',
    blurb: 'Arid dunes, scored with dotted ridgelines and drifting sand.',
  },
  MOUNTAIN: {
    key: 'MOUNTAIN',
    label: 'Mountain',
    fill: '#ddd2bd',
    ink: '#6a5740',
    blurb: 'High relief, raised with contour hatching and chevroned peaks.',
  },
  MARSH: {
    key: 'MARSH',
    label: 'Marsh',
    fill: '#d3d8bf',
    ink: '#4f6b58',
    blurb: 'Low wetland, drawn with broken reed strokes and standing water.',
  },
  TUNDRA: {
    key: 'TUNDRA',
    label: 'Tundra',
    fill: '#dfe2dd',
    ink: '#5d6b74',
    blurb: 'Frozen flatland, stippled pale with a thin, cold hatch.',
  },
  VOLCANIC: {
    key: 'VOLCANIC',
    label: 'Volcanic',
    fill: '#e0c6b4',
    ink: '#b5532e',
    blurb: 'Scorched ground, inked with cracked fissures and rising heat.',
  },
  RUINS: {
    key: 'RUINS',
    label: 'Ruins',
    fill: '#ddd3bd',
    ink: '#7a5a4a',
    blurb: 'Old works half-swallowed by the land, sketched as broken walls.',
  },
};

export const BIOME_LIST = Object.values(BIOME_META);
