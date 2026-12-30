export const PLAYER_SLOT_COUNT = 5;

export interface PlayerSlot<T> {
  number: number;
  source: T | null;
}

export function buildPlayerSlots<T>(sources: readonly T[]): PlayerSlot<T>[] {
  return Array.from({ length: PLAYER_SLOT_COUNT }, (_, index) => ({
    number: index + 1,
    source: sources[index] ?? null,
  }));
}
