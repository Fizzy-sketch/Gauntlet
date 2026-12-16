// The list of art assets in the levels area. Every folder here is one biome, with its sheets and a manifest, and a map file when the biome is drawn on the world map. Owner: Tony.

export const KINDS = [
  'landmark',
  'ground-tile',
  'water-tile',
  'stamp',
  'overlay',
  'marker',
  'actor',
  'backdrop',
  'terrain',
  'areas',
] as const;
export type AssetKind = (typeof KINDS)[number];

export interface AssetEntry {
  readonly id: string;
  readonly file: string;
  readonly kind: string;
  readonly frameW: number;
  readonly frameH: number;
  readonly frames: number;
  readonly fps: number;
  readonly anchor: readonly number[];
  readonly holds?: readonly number[];
  readonly on?: string;
  readonly notes?: string;
}

export interface Asset extends AssetEntry {
  readonly biome: string;
  readonly url: string;
}

export interface Placed {
  readonly asset: string;
  readonly at: readonly number[];
  readonly flip?: boolean;
}

export interface RoamerFile {
  readonly walk: string;
  readonly idle: string;
  readonly turn: string;
  readonly beats: number;
  readonly pace: number;
  readonly seed: number;
  readonly visits: number;
  readonly spots: readonly { readonly at: readonly number[]; readonly acts: readonly string[] }[];
}

export interface MapFile {
  readonly at: readonly number[];
  readonly terrain: string;
  readonly areas: {
    readonly asset: string;
    readonly ground: string;
    readonly shallow: string;
    readonly deep: string;
    readonly deck: string;
  };
  readonly label: { readonly at: readonly number[]; readonly box: readonly number[] };
  readonly plants: readonly string[];
  readonly words?: readonly { readonly text: string; readonly at: readonly number[] }[];
  readonly things: readonly Placed[];
  readonly roamer?: RoamerFile;
  readonly cover?: string;
  // The picture of the world boss's building, lit, drawn over the map picture while the world boss stop is highlighted.
  readonly boss?: { readonly asset: string; readonly at: readonly number[] };
}

interface ManifestFile {
  readonly assets: readonly AssetEntry[];
}

const manifests = import.meta.glob<ManifestFile>('./*/manifest.json', { eager: true, import: 'default' });
const urls = import.meta.glob<string>('./*/*.png', { eager: true, query: '?url', import: 'default' });
const maps = import.meta.glob<MapFile>('./*/map.json', { eager: true, import: 'default' });

const folderOf = (path: string): string => path.split('/')[1] ?? '';

export const ASSETS: readonly Asset[] = Object.entries(manifests).flatMap(([path, file]) => {
  const biome = folderOf(path);
  return file.assets.map((entry) => ({ ...entry, biome, url: urls[`./${biome}/${entry.file}`] ?? '' }));
});

export const SHEET_PATHS: readonly string[] = Object.keys(urls);

export function assetsOf(biome: string, kind?: AssetKind): readonly Asset[] {
  return ASSETS.filter((asset) => asset.biome === biome && (kind === undefined || asset.kind === kind));
}

export function biomes(): readonly string[] {
  return [...new Set(ASSETS.map((asset) => asset.biome))];
}

export function mapOf(biome: string): MapFile | undefined {
  return maps[`./${biome}/map.json`];
}
