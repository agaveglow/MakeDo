// The world generator. Authored Graft remains the tutorial anchor; the surrounding
// region is built from the same seed and populated with independent NPC communities.

import type { World } from '../types';
import { buildGarageStreet } from './garageStreet';
import { addOuterRegion, applyStartingPlot } from './region';

export function generateWorld(seed: number, spawnId = 'graft-yard'): World {
  const world = buildGarageStreet(seed);
  addOuterRegion(world, seed);
  applyStartingPlot(world, spawnId);
  return world;
}
