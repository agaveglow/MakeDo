// Versioned save snapshots. Keep this module independent of the browser so the
// same format can be used by a future desktop build or hosted simulation.

import type { GameState } from './types';

export const SAVE_VERSION = 3;
export const SAVE_KEY = 'makedo.save.v3';

export interface SaveFile {
  version: typeof SAVE_VERSION;
  savedAt: string;
  state: GameState;
}

/** Create a detached snapshot so later simulation steps cannot mutate the save. */
export function createSave(state: GameState, savedAt = new Date().toISOString()): SaveFile {
  return {
    version: SAVE_VERSION,
    savedAt,
    state: JSON.parse(JSON.stringify(state)) as GameState,
  };
}

/** Parse and minimally validate untrusted save text before it reaches the sim. */
export function parseSave(raw: string): SaveFile | undefined {
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== 'object') return undefined;

    const save = value as Partial<SaveFile>;
    const state = save.state;
    if (save.version !== SAVE_VERSION || !state || typeof state !== 'object') return undefined;
    if (typeof save.savedAt !== 'string') return undefined;

    const candidate = state as GameState;
    if (!candidate.world || typeof candidate.world !== 'object') return undefined;
    if (!Number.isFinite(candidate.world.seed) || !Array.isArray(candidate.world.vehicles)) return undefined;
    if (!Array.isArray(candidate.world.blocks) || !Array.isArray(candidate.world.places)) return undefined;
    if (!Array.isArray(candidate.world.ground) || !Array.isArray(candidate.world.plots)) return undefined;
    if (!Array.isArray(candidate.world.stations) || !Array.isArray(candidate.world.npcs)) return undefined;
    if (!Array.isArray(candidate.world.salvage)) return undefined;
    if (!candidate.world.bounds || !candidate.world.spawn) return undefined;
    if (!candidate.player || !Number.isFinite(candidate.player.x) || !Number.isFinite(candidate.player.z)) return undefined;
    const inventory = candidate.player.inventory;
    if (!inventory || !Number.isFinite(inventory.scrap) || !Number.isFinite(inventory.timber) || !Number.isFinite(inventory.components) || !Array.isArray(inventory.parts)) return undefined;
    if (!inventory.parts.every((part) => part && typeof part.def === 'string' && Number.isFinite(part.condition))) return undefined;
    if (!Number.isFinite(candidate.clock)) return undefined;

    return { version: SAVE_VERSION, savedAt: save.savedAt, state: candidate };
  } catch {
    return undefined;
  }
}
