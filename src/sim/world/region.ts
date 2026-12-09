// Seeded outer-region pass. Graft stays authored so the opening repair sequence
// remains stable; the surrounding countryside, settlements and people vary by seed.
import { createRng } from '../rng';
import type { Npc, PaletteKey, SettlementSite, SpawnOption, World } from '../types';

const SITE_NAMES = ['Moss End', 'Bracken Fold', 'Low Beck', 'Rookery Cross', 'Ashcombe'];
const PEOPLE: { name: string; profession: string; role: string; color: PaletteKey }[] = [
  { name: 'Mara Venn', profession: 'Mechanic', role: 'Repairs farm and utility rigs', color: 'terracotta' },
  { name: 'Iwan Price', profession: 'Grower', role: 'Keeps a small food plot', color: 'sage' },
  { name: 'Saira Holt', profession: 'Electrician', role: 'Maintains salvaged power systems', color: 'teal' },
  { name: 'Len Barlow', profession: 'Builder', role: 'Repairs roofs and drystone walls', color: 'slate' },
  { name: 'Kit Mercer', profession: 'Scavenger', role: 'Sorts salvage brought in from the moor', color: 'rust' },
  { name: 'Asha Bell', profession: 'Medic', role: 'Runs a first-aid point for travellers', color: 'cream' },
  { name: 'Owen Rigg', profession: 'Haulier', role: 'Moves goods between isolated places', color: 'teal' },
  { name: 'Beth Kaye', profession: 'Radio operator', role: 'Keeps the local relay working', color: 'sage' },
  { name: 'Nico Shaw', profession: 'Fabricator', role: 'Makes useful parts from scrap', color: 'terracotta' },
  { name: 'Ellis Ward', profession: 'Herder', role: 'Looks after a small flock', color: 'slate' },
];

export function addOuterRegion(world: World, seed: number): void {
  const rng = createRng((seed ^ 0x71c4a93d) >>> 0);
  const names = [...SITE_NAMES];
  // Shuffle names deterministically, without changing the fixed Graft tutorial area.
  for (let i = names.length - 1; i > 0; i--) {
    const j = rng.int(0, i); [names[i], names[j]] = [names[j], names[i]];
  }
  const positions = [
    { x: -175, z: -145 },
    { x: 350, z: -135 },
    { x: -175, z: 150 },
    { x: 355, z: 155 },
    { x: 90, z: 225 },
  ];
  const kinds: SettlementSite['kind'][] = ['hamlet', 'farm', 'waystation', 'salvage camp', 'hamlet'];
  const descriptions = [
    'A small stone hamlet with a shared workshop and a few occupied homes.',
    'A working smallholding trading food, wool and repaired equipment.',
    'A roadside stop where travellers exchange news and spare parts.',
    'A rough salvage camp built around a sorted scrap yard.',
    'A scattered upland community linked by old farm tracks.',
  ];
  const settlements: SettlementSite[] = [];
  const spawnOptions: SpawnOption[] = [
    { id: 'graft-yard', name: 'Graft yard', description: 'The established tutorial start beside Graft and its services.', x: 52, z: -10, rot: Math.PI, factors: { safety: 4, resources: 3, access: 5, community: 5 } },
  ];
  const npcPool = [...PEOPLE];
  for (let i = npcPool.length - 1; i > 0; i--) { const j = rng.int(0, i); [npcPool[i], npcPool[j]] = [npcPool[j], npcPool[i]]; }
  let personIndex = 0;

  world.ground.push({ id: 'outer-region-grass', x: 80, z: 25, w: 1000, d: 650, color: 'grass', layer: 0 });
  // Keep broad moorland ridges clear of Graft, settlement footprints and candidate plots.
  const clearZones = [
    { x: 52, z: -10, radius: 62 },
    ...positions.map((point) => ({ ...point, radius: 54 })),
    ...positions.slice(0, 4).map((point) => ({ x: point.x + 30, z: point.z + 18, radius: 30 })),
  ];
  for (let i = 0; i < 24; i++) {
    let point = { x: 0, z: 0 };
    for (let attempt = 0; attempt < 60; attempt++) {
      const candidate = { x: rng.range(-300, 500), z: rng.range(-260, 280) };
      if (clearZones.every((zone) => Math.hypot(candidate.x - zone.x, candidate.z - zone.z) > zone.radius)) {
        point = candidate;
        break;
      }
    }
    world.blocks.push({ id: `region-ridge-${i}`, x: point.x, z: point.z, w: rng.range(32, 85), h: rng.range(8, 22), d: rng.range(24, 70), color: rng.pick(['moor', 'sage'] as PaletteKey[]), shape: 'hill', solid: false });
  }

  positions.forEach((pos, index) => {
    const id = `region-site-${index + 1}`;
    const name = names[index];
    const peopleHere = index === 4 ? 1 : 2;
    const site: SettlementSite = { id, name, kind: kinds[index], x: pos.x, z: pos.z, description: descriptions[index], population: peopleHere + rng.int(1, 4) };
    settlements.push(site);
    world.ground.push({ id: `${id}-ground`, x: pos.x, z: pos.z, w: 44, d: 34, color: index === 3 ? 'moor' : 'gritstone', layer: 1 });
    // A few low-poly structures give each marker a physical presence in the world.
    const buildingCount = index === 0 || index === 4 ? 3 : 2;
    for (let b = 0; b < buildingCount; b++) {
      const bx = pos.x + (b - (buildingCount - 1) / 2) * 13 + rng.range(-2, 2);
      const bz = pos.z + rng.range(-5, 5);
      const width = rng.range(7, 10), depth = rng.range(7, 10), height = rng.range(4.2, 5.6);
      world.blocks.push({ id: `${id}-building-${b}`, x: bx, z: bz, w: width, h: height, d: depth, color: rng.pick(['gritstone', 'sand', 'cream'] as PaletteKey[]), roof: 'gable', roofColor: 'slate' });
    }
    world.places.push({ id, name, x: pos.x, z: pos.z, w: 48, d: 38, sign: { x: pos.x, y: 3.4, z: pos.z - 12, rot: 0, w: 7 } });
    for (let p = 0; p < peopleHere; p++) {
      const person = npcPool[personIndex++];
      // Keep residents in the open common area rather than inside the building footprints.
      const npc: Npc = { id: `regional-${personIndex}`, ...person, x: pos.x + (p ? 4 : -4), z: pos.z + 11 + rng.range(-1.5, 1.5), rot: rng.range(-Math.PI, Math.PI), recruitable: true, settlementId: id };
      world.npcs.push(npc);
    }
    if (index < 4) {
      spawnOptions.push({ id: `plot-${id}`, name: `${name} outskirts`, description: `A candidate plot near ${name}; farther from Graft but close to a small community.`, x: pos.x + 30, z: pos.z + 18, rot: -Math.PI / 2, factors: { safety: index === 3 ? 2 : 3, resources: index === 3 ? 5 : 3, access: 2 + (index % 3), community: 3 + (index % 2) } });
    }
    // A simple track links each site back towards Graft. It is a walkable ground strip.
    const dx = -pos.x, dz = -pos.z;
    const length = Math.hypot(dx, dz);
    world.ground.push({ id: `${id}-track`, x: pos.x / 2, z: pos.z / 2, w: 5, d: length, rot: Math.atan2(dx, dz), color: 'gritstone', layer: 1 });
  });

  // A lone roadside traveller ensures not every recruitable person begins in a settlement.
  const traveller = npcPool[personIndex++];
  world.npcs.push({ id: 'regional-traveller', ...traveller, x: 275, z: 55, rot: Math.PI * 0.75, recruitable: true });
  world.region = { settlements, spawnOptions };
  world.bounds = { minX: -260, maxX: 470, minZ: -230, maxZ: 280 };
}


/** Apply a selected candidate plot to a fresh world. Existing saves are never re-positioned. */
export function applyStartingPlot(world: World, spawnId: string): void {
  const option = world.region?.spawnOptions.find((entry) => entry.id === spawnId);
  if (!option || option.id === 'graft-yard') return;

  world.spawn = { x: option.x, z: option.z, rot: option.rot };
  const plot = world.plots.find((entry) => entry.owner === 'player');
  if (plot) Object.assign(plot, { x: option.x, z: option.z, w: 24, d: 20 });
  const van = world.vehicles.find((entry) => entry.id === 'van');
  if (van) {
    van.x = option.x + 5;
    van.z = option.z + 3;
    van.rot = option.rot;
  }
  world.ground.push(
    { id: `starting-plot-${option.id}`, x: option.x, z: option.z, w: 24, d: 20, color: 'sand', layer: 1 },
    { id: `starting-pad-${option.id}`, x: option.x + 5, z: option.z + 3, w: 9, d: 10, color: 'gritstone', layer: 2 },
  );
  world.places.push({
    id: `your-plot-${option.id}`, name: 'Your starting plot',
    x: option.x, z: option.z, w: 24, d: 20,
  });
}
