import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({
  configFile: false,
  logLevel: 'error',
  server: { middlewareMode: true },
  appType: 'custom',
});

try {
  const [{ WORLD_OBJECTS, instantiateWorldObject }, { createRng }] = await Promise.all([
    server.ssrLoadModule('/src/sim/data/worldObjects.ts'),
    server.ssrLoadModule('/src/sim/rng.ts'),
  ]);

  assert.ok(Object.keys(WORLD_OBJECTS).length >= 5, 'object catalogue should cover several families');
  assert.equal(WORLD_OBJECTS.portableRadio.family, 'gadget');
  assert.equal(WORLD_OBJECTS.cordlessDrill.family, 'tool');
  assert.equal(WORLD_OBJECTS.desktopComputer.family, 'computer');
  assert.equal(WORLD_OBJECTS.securityCamera.family, 'security');
  assert.equal(WORLD_OBJECTS.fieldSidearm.family, 'weapon');

  const a = instantiateWorldObject('portableRadio', 'radio-a', createRng(12345));
  const b = instantiateWorldObject('portableRadio', 'radio-a', createRng(12345));
  assert.deepEqual(a, b, 'same seed and instance ID must produce the same object');
  assert.ok(a.components.length >= 5, 'radio should contain its required physical components');
  assert.ok(a.components.every((part) => part.id.startsWith('radio-a:component:')));
  assert.ok(a.components.every((part) => part.condition >= 0 && part.condition <= 1));
  assert.ok(a.components.every((part) => Array.isArray(part.interfaces) && Array.isArray(part.faults)));
  assert.equal(a.components.some((part) => part.recovered), false);

  const drill = instantiateWorldObject('cordlessDrill', 'drill-b', createRng(6789));
  assert.ok(drill.components.some((part) => part.slot === 'motor'));
  assert.ok(drill.components.some((part) => part.slot === 'gearbox'));

  const computer = instantiateWorldObject('desktopComputer', 'computer-c', createRng(9876));
  assert.ok(computer.components.some((part) => part.slot === 'motherboard'));
  assert.ok(computer.components.some((part) => part.slot === 'power-supply'));

  assert.throws(() => instantiateWorldObject('not-an-object', 'bad', createRng(1)), /Unknown world object archetype/);
  console.log('World object checks passed: archetype families, seeded determinism, component identity, condition, faults and invalid archetypes.');
} finally {
  await server.close();
}
