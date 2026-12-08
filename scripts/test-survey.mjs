import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({ configFile: false, logLevel: 'error', server: { middlewareMode: true }, appType: 'custom' });
try {
  const { performSurvey } = await server.ssrLoadModule('/src/sim/survey.ts');
  const instrument = {
    id: 'hand-scanner-01', range: 30, resolution: 1,
    detection: { terrain: 0.9, structure: 1, utility: 0.8, object: 0.95, resource: 0.5 },
  };
  const entities = [
    { id: 'workshop', kind: 'building', x: 2, z: 0, provenance: 'generated' },
    { id: 'cable-run', kind: 'utility', x: 5, z: 0, provenance: 'generated' },
    { id: 'distant-store', kind: 'building', x: 80, z: 0, provenance: 'generated' },
  ];
  const request = { id: 'scan-yard-001', instrumentId: instrument.id, centre: { x: 0, z: 0 }, radius: 20, resolution: 2, gameTime: 12.5 };
  const record = performSurvey(request, instrument, entities);
  assert.equal(record.diagnostics.length, 0);
  assert.deepEqual(record.findings.map((finding) => finding.entityId), ['workshop', 'cable-run']);
  assert.ok(record.findings[0].confidence > record.findings[1].confidence);
  assert.equal(record.findings[0].kind, 'structure');
  assert.equal(entities[0].x, 2, 'survey must not mutate the world');

  const invalid = performSurvey({ ...request, radius: 40 }, instrument, entities);
  assert.equal(invalid.findings.length, 0);
  assert.ok(invalid.diagnostics.some((message) => message.includes('range')));
  const blind = performSurvey(request, { ...instrument, detection: { object: 1 } }, entities);
  assert.equal(blind.findings.length, 0, 'unsupported categories should not be reported');
  console.log('Survey checks passed: range, detection, confidence, sorting, diagnostics and non-mutating scans.');
} finally {
  await server.close();
}
