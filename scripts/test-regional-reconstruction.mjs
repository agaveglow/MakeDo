import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({ configFile: false, logLevel: 'error', server: { middlewareMode: true }, appType: 'custom' });
try {
  const { planRegionalOperation } = await server.ssrLoadModule('/src/sim/regionalReconstruction.ts');
  const { createSurveyTargets } = await server.ssrLoadModule('/src/sim/survey.ts');
  const { buildGarageStreet } = await server.ssrLoadModule('/src/sim/world/garageStreet.ts');
  const machine = { maxRadius: 20, powerCapacity: 2000, surveyResolution: 0.5, controlStability: 0.9, capabilities: ['survey', 'reconstruct', 'clear'] };
  const entities = [
    { id: 'old-shed', kind: 'building', x: 2, z: 1, provenance: 'generated' },
    { id: 'player-workshop', kind: 'building', x: 3, z: 2, provenance: 'player' },
    { id: 'story-gate', kind: 'object', x: 4, z: 2, provenance: 'authored' },
    { id: 'outside', kind: 'resource', x: 40, z: 40, provenance: 'generated' },
    { id: 'protected-cable', kind: 'utility', x: 1, z: 1, provenance: 'generated', protected: true },
  ];
  const base = { center: { x: 0, z: 0 }, radius: 10, preservePlayerBuilds: true, preserveAuthored: true, requestedResolution: 1, availablePower: 2000, availableMaterials: 1000 };

  const survey = planRegionalOperation({ ...base, mode: 'survey' }, machine, entities);
  assert.equal(survey.feasible, true);
  assert.ok(survey.changes.every((change) => change.action === 'preserve'));
  assert.ok(!survey.affectedEntityIds.includes('outside'));

  const rebuild = planRegionalOperation({ ...base, mode: 'reconstruct', targetProfile: 'light-industrial' }, machine, entities);
  assert.equal(rebuild.feasible, true);
  assert.equal(rebuild.changes.find((x) => x.entityId === 'old-shed').action, 'modify');
  assert.equal(rebuild.changes.find((x) => x.entityId === 'player-workshop').action, 'preserve');
  assert.equal(rebuild.changes.find((x) => x.entityId === 'story-gate').action, 'preserve');
  assert.equal(rebuild.changes.find((x) => x.entityId === 'protected-cable').action, 'preserve');

  const clear = planRegionalOperation({ ...base, mode: 'clear', preservePlayerBuilds: false, preserveAuthored: false }, machine, entities);
  assert.equal(clear.changes.find((x) => x.entityId === 'player-workshop').action, 'remove');
  assert.equal(clear.changes.find((x) => x.entityId === 'protected-cable').action, 'preserve');

  const authoredWorld = buildGarageStreet(551);
  authoredWorld.blocks.push(
    { id: 'player-build:test-wall', x: 0, z: 0, w: 1, h: 2, d: 0.2, color: 'teal' },
    { id: 'legacy-unclassified-wall', x: 1, z: 0, w: 1, h: 2, d: 0.2, color: 'teal' },
    { id: 'procedural-rock', x: 2, z: 0, w: 1, h: 1, d: 1, color: 'moor', regionalProvenance: 'generated' },
    { id: 'sealed-landmark', x: 3, z: 0, w: 1, h: 2, d: 0.2, color: 'gritstone', regionalProvenance: 'protected' },
  );
  authoredWorld.ground.push({ id: 'procedural-terrain-cell', x: 0, z: 0, w: 2, d: 2, color: 'moor', layer: 0, regionalProvenance: 'generated' });
  const indexed = createSurveyTargets(authoredWorld);
  assert.equal(indexed.find((entity) => entity.id === 'player-build:test-wall').provenance, 'player',
    'player construction must be protected from regional operations');
  assert.equal(indexed.find((entity) => entity.id === 'legacy-unclassified-wall').provenance, 'authored',
    'legacy and unclassified map blocks must default to authored, never disposable');
  assert.equal(indexed.find((entity) => entity.id === 'procedural-rock').provenance, 'generated',
    'only explicitly marked procedural blocks may be regenerated');
  assert.equal(indexed.find((entity) => entity.id === 'sealed-landmark').provenance, 'protected',
    'explicitly protected map blocks remain protected');
  assert.equal(indexed.find((entity) => entity.id === 'procedural-terrain-cell').provenance, 'generated',
    'terrain is regenerable only when its builder explicitly marks it generated');
  assert.equal(indexed.find((entity) => entity.id === 'cafe').provenance, 'authored',
    'named story landmarks must be protected from regional operations');
  assert.equal(indexed.find((entity) => entity.id === 'yard-radio-001').provenance, 'authored',
    'tutorial and authored world objects must be protected');
  assert.equal(indexed.find((entity) => entity.id === 'yard-workbench').provenance, 'authored',
    'fixed workshop stations must be protected');
  assert.equal(indexed.find((entity) => entity.id === 'salvage-timber-lean-to').provenance, 'generated',
    'generated salvage remains eligible for regional operations');
  assert.equal(indexed.find((entity) => entity.id === 'road').provenance, 'authored',
    'hand-authored ground patches must be preserved until terrain cells have explicit provenance');

  const impossible = planRegionalOperation({ ...base, mode: 'reconstruct', radius: 50, targetProfile: '', availablePower: 1, availableMaterials: 0 }, machine, entities);
  assert.equal(impossible.feasible, false);
  assert.ok(impossible.diagnostics.length >= 4);
  assert.equal(entities[0].x, 2, 'planning must not mutate world state');
  console.log('Regional reconstruction checks passed: radius, capabilities, preview, provenance protection, costs, diagnostics and non-mutating plans.');
} finally {
  await server.close();
}
