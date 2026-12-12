// The path of a run: every stop in order, from the first battle to the world boss. Owner: Tony.
import { BOSS } from '../boss';
import levelsFile from './levels.json';

export type Level = (typeof levelsFile.levels)[number];
export type StopKind = 'battle' | 'mini-boss' | 'boss';

export interface Stop {
  readonly id: string;
  readonly kind: StopKind;
  readonly name: string;
  readonly field: string;
  readonly placeholder: boolean;
  readonly level: number | null;
  readonly battle: number | null;
}

export const LEVELS: readonly Level[] = levelsFile.levels;

function battleKind(kind: string, id: string): StopKind {
  if (kind === 'battle' || kind === 'mini-boss') return kind;
  throw new Error(`Unknown battle kind "${kind}" on ${id}`);
}

export function runPath(): readonly Stop[] {
  const battles = LEVELS.flatMap((level, levelIndex) =>
    level.battles.map(
      (battle, battleIndex): Stop => ({
        id: battle.id,
        kind: battleKind(battle.kind, battle.id),
        name: battle.name,
        field: level.field,
        placeholder: battle.placeholder,
        level: levelIndex + 1,
        battle: battleIndex + 1,
      }),
    ),
  );
  const boss: Stop = {
    id: BOSS.id,
    kind: 'boss',
    name: BOSS.name,
    field: BOSS.field,
    placeholder: BOSS.placeholder,
    level: null,
    battle: null,
  };
  return [...battles, boss];
}

export function nextStop(id: string): Stop | null {
  const path = runPath();
  const at = path.findIndex((stop) => stop.id === id);
  if (at === -1) throw new Error(`Unknown stop ${id}`);
  return path[at + 1] ?? null;
}
