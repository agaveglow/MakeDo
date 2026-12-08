import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({ configFile: false, logLevel: 'error', server: { middlewareMode: true }, appType: 'custom' });
try {
  const { CONSTRUCTION_PIECES, checkConstructionPlacement, constructionKindFromId, constructionRefund, createConstructionBlock } =
    await server.ssrLoadModule('/src/sim/construction.ts');
  const world = {
    bounds: { minX: -20, maxX: 20, minZ: -20, maxZ: 20 },
    blocks: [], vehicles: [],
  };
  const player = { x: 0, z: 0 };
  const wall = createConstructionBlock('player-build:timber-wall:1:1', 'timber-wall', 0, 4, 0);

  assert.equal(wall.w, 2.5);
  assert.equal(wall.h, 2.4);
  assert.equal(wall.solid, true);
  assert.deepEqual(checkConstructionPlacement(world, wall, player), { ok: true });

  world.blocks.push(wall);
  const overlapping = createConstructionBlock('player-build:timber-post:1:2', 'timber-post', 0.2, 4, 0);
  assert.equal(checkConstructionPlacement(world, overlapping, player).ok, false);

  const outside = createConstructionBlock('player-build:timber-wall:1:3', 'timber-wall', 19.5, 0, 0);
  assert.equal(checkConstructionPlacement(world, outside, player).ok, false);

  const tooClose = createConstructionBlock('player-build:timber-post:1:4', 'timber-post', 0.5, 0, 0);
  assert.equal(checkConstructionPlacement(world, tooClose, player).ok, false);

  const floor = createConstructionBlock('player-build:timber-floor:1:5', 'timber-floor', 5, 5, 0);
  assert.equal(floor.solid, false, 'floor panels should not block walking');
  assert.equal(constructionKindFromId(wall.id), 'timber-wall');
  assert.equal(constructionKindFromId('old-world-wall'), undefined);
  assert.deepEqual(constructionRefund('timber-wall'), { material: 'timber', amount: 1 });
  assert.equal(CONSTRUCTION_PIECES['scrap-panel'].cost, 3);

  console.log('Construction tests passed: catalogue, block creation, placement boundaries, overlap, player clearance, floor collision and dismantle refunds.');
} finally {
  await server.close();
}
