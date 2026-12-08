// The world generator. Everything loads through here.
// The current prototype keeps authored landmarks but uses the seed for district dressing,
// object condition and component variants. Full regional generation is a later phase.

import type { World } from '../types';
import { buildGarageStreet } from './garageStreet';

export function generateWorld(seed: number): World {
  return buildGarageStreet(seed);
}
