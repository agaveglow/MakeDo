import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({
  configFile: './vite.config.ts',
  logLevel: 'error',
  server: { middlewareMode: true },
  appType: 'custom',
});

try {
  const { newCircuitBoard, connectCircuitComponents, testCircuit } =
    await server.ssrLoadModule('/src/sim/data/electronics.ts');

  function buildBoard({ closed = true, resistance = 470, reversedLed = false } = {}) {
    const board = newCircuitBoard();
    board.components = [
      { id: 'battery', kind: 'battery', condition: 1, charge: 1 },
      { id: 'switch', kind: 'switch', condition: 1, closed },
      { id: 'fuse', kind: 'fuse', condition: 1 },
      { id: 'resistor', kind: 'resistor', condition: 1, resistanceOhms: resistance },
      { id: 'led', kind: 'led', condition: 1 },
    ];
    const connect = (from, to) => {
      board.sourceIndex = board.components.findIndex((part) => part.id === from);
      board.targetIndex = board.components.findIndex((part) => part.id === to);
      assert.equal(connectCircuitComponents(board), true, `could not connect ${from} to ${to}`);
    };
    connect('battery', 'switch');
    connect('switch', 'fuse');
    connect('fuse', 'resistor');
    if (reversedLed) {
      connect('led', 'battery');
      connect('resistor', 'led');
    } else {
      connect('resistor', 'led');
      connect('led', 'battery');
    }
    return board;
  }

  const live = testCircuit(buildBoard(), 8);
  assert.equal(live.status, 'powered');
  assert.match(live.message, /21\.3 mA/);

  const openSwitch = testCircuit(buildBoard({ closed: false }), 8);
  assert.equal(openSwitch.status, 'open');
  assert.match(openSwitch.message, /Switch is open/);

  const reversed = testCircuit(buildBoard({ reversedLed: true }), 8);
  assert.equal(reversed.status, 'reversed');

  const overloadBoard = buildBoard({ resistance: 47 });
  const overload = testCircuit(overloadBoard, 8);
  assert.equal(overload.status, 'open');
  assert.equal(overloadBoard.components.find((part) => part.kind === 'fuse').condition, 0);
  assert.match(overload.message, /fuse has blown/);

  const missingWireBoard = buildBoard();
  missingWireBoard.connections.pop();
  assert.equal(testCircuit(missingWireBoard, 8).status, 'open');

  const incomplete = testCircuit(newCircuitBoard(), 8);
  assert.equal(incomplete.status, 'incomplete');

  const disconnectBoard = buildBoard();
  disconnectBoard.sourceIndex = 0;
  disconnectBoard.targetIndex = 1;
  assert.equal(connectCircuitComponents(disconnectBoard), true);
  assert.equal(disconnectBoard.connections.length, 4);
  assert.equal(testCircuit(disconnectBoard, 8).status, 'open');

  console.log('Electronics simulation checks passed: live loop, open switch, reversed LED, fuse overload, open wire, incomplete board and wire removal.');
} finally {
  await server.close();
}
