// The list of art assets in the levels area. Every folder here is one biome, with its sheets and a manifest. Owner: Tony.

export const KINDS = ['landmark', 'ground-tile', 'water-tile', 'stamp', 'overlay', 'marker', 'backdrop'] as const;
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

interface ManifestFile {
  readonly assets: readonly AssetEntry[];
}

const manifests = import.meta.glob<ManifestFile>('./*/manifest.json', { eager: true, import: 'default' });
const urls = import.meta.glob<string>('./*/*.png', { eager: true, query: '?url', import: 'default' });

const folderOf = (path: string): string => path.split('/')[1] ?? '';

export const ASSETS: readonly Asset[] = Object.entries(manifests).flatMap(([path, file]) =>
  file.assets.map((entry) => ({
    ...entry,
    biome: folderOf(path),
    url: urls[`./${folderOf(path)}/${entry.file}`] ?? '',
  })),
);

export const SHEET_PATHS: readonly string[] = Object.keys(urls);

export function assetsOf(biome: string, kind?: AssetKind): readonly Asset[] {
  return ASSETS.filter((asset) => asset.biome === biome && (kind === undefined || asset.kind === kind));
}

export function biomes(): readonly string[] {
  return [...new Set(ASSETS.map((asset) => asset.biome))];
}
