import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({
  configFile: false,
  logLevel: 'error',
  server: { middlewareMode: true },
  appType: 'custom',
});

try {
  const { newCircuitBoard, connectCircuitComponents, testCircuit } =
    await server.ssrLoadModule('/src/sim/data/electronics.ts');
  const { advanceGenerator } = await server.ssrLoadModule('/src/sim/data/generator.ts');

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

  const generator = { running: true, fuelHours: 2 };
  const battery = { id: 'battery', kind: 'battery', condition: 1, charge: 0 };
  advanceGenerator(generator, battery, 1, false);
  assert.equal(battery.charge, 0.5);
  assert.equal(generator.fuelHours, 1);
  assert.equal(generator.running, true);
  advanceGenerator(generator, battery, 1, false);
  assert.equal(battery.charge, 1);
  assert.equal(generator.fuelHours, 0);
  assert.equal(generator.running, false);

  const runningGenerator = { running: true, fuelHours: 2 };
  const liveBattery = { id: 'battery-live', kind: 'battery', condition: 1, charge: 0.5 };
  advanceGenerator(runningGenerator, liveBattery, 1, true);
  assert.equal(liveBattery.charge, 0.85);
  assert.equal(runningGenerator.fuelHours, 1);

  const idleGenerator = { running: false, fuelHours: 2 };
  const drainingBattery = { id: 'battery-draining', kind: 'battery', condition: 1, charge: 0.5 };
  advanceGenerator(idleGenerator, drainingBattery, 1, true);
  assert.equal(drainingBattery.charge, 0.35);
  assert.equal(idleGenerator.fuelHours, 2);

  console.log('Electronics checks passed: circuit continuity, polarity, fuse overload/replacement path, wire removal, generator fuel, charging and powered-load drain.');

} finally {
  await server.close();
}
