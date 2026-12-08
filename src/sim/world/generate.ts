// The world generator. Everything loads through here.
// The current prototype keeps authored landmarks but uses the seed for district dressing,
// object condition and component variants. Full regional generation is a later phase.

import type { World } from '../types';
import type { WorldObjectArchetype } from '../data/worldObjects';
import { buildGarageStreet } from './garageStreet';
import { buildMoorlandDepot } from './moorlandDepot';
import type { WorldMapId } from '../types';

export function generateWorld(seed: number, modArchetypes: WorldObjectArchetype[] = [], mapId: WorldMapId = 'graft'): World {
  return mapId === 'moorland-depot'
    ? buildMoorlandDepot(seed, modArchetypes)
    : buildGarageStreet(seed, modArchetypes);
}
