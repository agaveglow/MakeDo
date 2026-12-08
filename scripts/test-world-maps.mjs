import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({ configFile: false, logLevel: 'error', server: { middlewareMode: true }, appType: 'custom' });
try {
  const { generateWorld } = await server.ssrLoadModule('/src/sim/world/generate.ts');
  const graft = generateWorld(41021);
  const moor = generateWorld(41021, [], 'moorland-depot');
  const moorAgain = generateWorld(41021, [], 'moorland-depot');
  const { getStartingLocations } = await server.ssrLoadModule('/src/sim/world/startLocations.ts');
  const { recruitSurvivor, updateRecruitedSurvivors, MAX_RECRUITED_SURVIVORS } = await server.ssrLoadModule('/src/sim/world/population.ts');
  assert.equal(getStartingLocations('graft').length, 3, 'Graft exposes three starting sites');
  assert.equal(getStartingLocations('moorland-depot').length, 3, 'Moorland exposes three starting sites');
  assert.deepEqual(generateWorld(41021).startLocation, generateWorld(41021).startLocation, 'generator-selected starts are deterministic');
  const alternateStart = generateWorld(41021, [], 'graft', 'graft-east-road');
  assert.notDeepEqual(alternateStart.spawn, graft.spawn, 'changing the start does not silently retain the preset spawn');
  assert.deepEqual(alternateStart.objects, graft.objects, 'start selection does not change the seed-generated world objects');
  assert.equal(generateWorld(41021, [], 'graft', 'graft-east-road').startLocation.id, 'graft-east-road', 'manual Graft site selection is honoured');
  assert.equal(generateWorld(41021, [], 'moorland-depot', 'moor-wreck-yard').startLocation.id, 'moor-wreck-yard', 'manual Moorland site selection is honoured');

  assert.equal(graft.mapId, 'graft');
  assert.equal(graft.name, 'Garage Street, Graft');
  assert.equal(graft.generationVersion, 1);
  assert.equal(graft.startLocation.id, 'graft-yard');
  assert.deepEqual(graft.spawn, { x: graft.startLocation.x, z: graft.startLocation.z, rot: Math.PI });
  assert.equal(moor.mapId, 'moorland-depot');
  assert.equal(moor.name, 'Moorland Service Depot');
  assert.equal(moor.startLocation.id, 'moor-depot-yard');
  assert.notDeepEqual(moor.bounds, graft.bounds, 'map presets should have distinct world bounds');
  assert.notDeepEqual(moor.places.map((place) => place.id), graft.places.map((place) => place.id));
  assert.ok(moor.stations.some((station) => station.kind === 'deviceWorkbench'));
  assert.ok(moor.stations.some((station) => station.kind === 'electronicsBench'));
  assert.ok(moor.vehicles.some((vehicle) => vehicle.id === 'van' && vehicle.owner === 'player'));
  assert.ok(moor.vehicles.filter((vehicle) => vehicle.wreck).length >= 4);
  assert.ok(moor.salvage.length >= 4);
  assert.ok(moor.objects.length >= 6);
  for (const world of [graft, moor]) {
    const survivors = world.npcs.filter((npc) => npc.populationOrigin === 'generated');
    const groups = new Set(survivors.map((npc) => npc.groupId));
    assert.ok(survivors.length >= 4, 'each preset has generated survivor characters');
    assert.equal(groups.size, 4, 'survivors are distributed across four separate groups');
    assert.ok(survivors.every((npc) => npc.recruitmentStatus === 'unrecruited' && npc.groupId && npc.groupName), 'generated survivors retain recruitment and group metadata');
    assert.equal(world.places.filter((place) => place.id.startsWith('survivor-camp-')).length, 4, 'each group has a discoverable camp landmark');
  }
  const recruitmentWorld = generateWorld(41021);
  const recruitable = recruitmentWorld.npcs.find((npc) => npc.populationOrigin === 'generated');
  assert.ok(recruitable, 'generated population provides a recruitable survivor');
  const recruitPlayer = { x: recruitable.x, z: recruitable.z, rot: 0 };
  const recruited = recruitSurvivor(recruitmentWorld, recruitPlayer, recruitable.id);
  assert.equal(recruited.ok, true, 'nearby generated survivor can be recruited');
  assert.equal(recruitable.recruitmentStatus, 'recruited');
  assert.equal(recruitable.recruitmentOrder, 1, 'first recruited survivor receives first follow order');
  assert.equal(recruitSurvivor(recruitmentWorld, recruitPlayer, recruitable.id).ok, false, 'same survivor cannot be recruited twice');
  const oldPosition = { x: recruitable.x, z: recruitable.z };
  recruitPlayer.x += 12;
  updateRecruitedSurvivors(recruitmentWorld, recruitPlayer, 1);
  assert.notDeepEqual({ x: recruitable.x, z: recruitable.z }, oldPosition, 'recruited survivor follows the moving player');
  assert.ok(Math.hypot(recruitPlayer.x - recruitable.x, recruitPlayer.z - recruitable.z) < 4, 'follower catches up to the travelling group');
  for (let index = 1; index < MAX_RECRUITED_SURVIVORS; index++) {
    const extra = { ...recruitable, id: 'test-recruit-' + index, recruitmentStatus: 'unrecruited', recruitmentOrder: undefined };
    recruitmentWorld.npcs.push(extra);
    assert.equal(recruitSurvivor(recruitmentWorld, recruitPlayer, extra.id).ok, true, 'group accepts recruits until its capacity is reached');
  }
  const overflow = { ...recruitable, id: 'test-recruit-overflow', recruitmentStatus: 'unrecruited', recruitmentOrder: undefined };
  recruitmentWorld.npcs.push(overflow);
  assert.equal(recruitSurvivor(recruitmentWorld, recruitPlayer, overflow.id).ok, false, 'travelling group cannot exceed its capacity');
  assert.equal(overflow.recruitmentStatus, 'unrecruited', 'failed recruitment does not mutate survivor state');
  const tooFar = { ...recruitable, id: 'test-recruit-too-far', recruitmentStatus: 'unrecruited', recruitmentOrder: undefined, x: recruitPlayer.x + 20 };
  recruitmentWorld.npcs.push(tooFar);
  assert.equal(recruitSurvivor(recruitmentWorld, recruitPlayer, tooFar.id).ok, false, 'recruitment requires the player to be nearby');
  const populationFor = (seed) => generateWorld(seed).npcs.filter((npc) => npc.populationOrigin === 'generated').map((npc) => ({ id: npc.id, x: npc.x, z: npc.z, name: npc.name, groupId: npc.groupId }));
  assert.deepEqual(populationFor(41021), populationFor(41021), 'survivor distribution is deterministic for a world seed');
  assert.notDeepEqual(populationFor(41021), populationFor(41022), 'different seeds vary survivor placement and group composition');
  assert.ok(moor.objects.some((object) => object.archetypeId === 'networkRecorder'), 'Moorland includes a recoverable network recorder');
  const relaySwitch = moor.objects.find((object) => object.archetypeId === 'networkSwitch');
  const relayCamera = moor.objects.find((object) => object.archetypeId === 'securityCamera');
  assert.ok(relaySwitch?.deployedSwitch?.powered, 'Moorland includes a powered, deployed network switch');
  assert.ok(relayCamera && Math.hypot(relayCamera.x - relaySwitch.x, relayCamera.z - relaySwitch.z) <= relaySwitch.deployedSwitch.relayRangeMetres, 'Moorland relay camera is inside the switch bridge coverage');
  assert.deepEqual(
    moor.objects.map((object) => ({ id: object.id, condition: object.condition, components: object.components.map((part) => part.def) })),
    moorAgain.objects.map((object) => ({ id: object.id, condition: object.condition, components: object.components.map((part) => part.def) })),
    'the same map preset and seed must reproduce the same object state',
  );
  console.log('World map checks passed: presets, starting sites, seeded survivor groups, camp landmarks and deterministic population.');
} finally {
  await server.close();
}
