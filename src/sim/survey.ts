/**
 * Survey instrument data model.
 *
 * Converts a local scan into durable, reviewable intelligence. The module is
 * deliberately independent of rendering and storage so scans can later be
 * issued by handheld tools, drones, vehicles or fixed survey arrays.
 */

import type { RegionEntity } from './regionalReconstruction';

export type SurveyFindingKind = 'terrain' | 'structure' | 'utility' | 'object' | 'resource';

export interface SurveyInstrument {
  id: string;
  range: number;
  resolution: number;
  detection: Partial<Record<SurveyFindingKind, number>>;
}

export interface SurveyRequest {
  instrumentId: string;
  centre: { x: number; z: number };
  radius: number;
  resolution: number;
  gameTime: number;
}

export interface SurveyFinding {
  entityId: string;
  kind: SurveyFindingKind;
  distance: number;
  confidence: number;
  detailLevel: 'trace' | 'outline' | 'identified' | 'detailed';
}

export interface SurveyRecord {
  id: string;
  instrumentId: string;
  centre: { x: number; z: number };
  radius: number;
  resolution: number;
  surveyedAt: number;
  findings: SurveyFinding[];
  diagnostics: string[];
}

const KIND_MAP: Record<RegionEntity['kind'], SurveyFindingKind> = {
  terrain: 'terrain',
  building: 'structure',
  utility: 'utility',
  object: 'object',
  resource: 'resource',
};

/** Create a stable scan result. This function never changes the surveyed world. */
export function performSurvey(
  request: SurveyRequest,
  instrument: SurveyInstrument,
  entities: readonly RegionEntity[],
): SurveyRecord {
  const diagnostics: string[] = [];
  if (!request.id?.trim()) diagnostics.push('A survey record ID is required.');
  if (!request.instrumentId || request.instrumentId !== instrument.id) diagnostics.push('Survey instrument identity does not match the request.');
  if (!Number.isFinite(request.centre.x) || !Number.isFinite(request.centre.z)) diagnostics.push('Survey centre must contain valid coordinates.');
  if (!Number.isFinite(request.radius) || request.radius <= 0 || request.radius > instrument.range) diagnostics.push('Requested radius is outside the instrument range.');
  if (!Number.isFinite(request.resolution) || request.resolution <= 0 || request.resolution < instrument.resolution) diagnostics.push('Requested resolution is finer than the instrument can provide.');
  if (!Number.isFinite(request.gameTime) || request.gameTime < 0) diagnostics.push('Survey time must be a non-negative game-time value.');

  const valid = diagnostics.length === 0;
  const findings: SurveyFinding[] = [];
  if (valid) {
    for (const entity of entities) {
      const distance = Math.hypot(entity.x - request.centre.x, entity.z - request.centre.z);
      if (distance > request.radius) continue;
      const kind = KIND_MAP[entity.kind];
      const capability = instrument.detection[kind] ?? 0;
      if (capability <= 0) continue;
      const distanceFactor = Math.max(0, 1 - distance / (request.radius * 1.35));
      const resolutionFactor = Math.min(1, instrument.resolution / request.resolution);
      const confidence = Math.round(Math.min(1, capability * distanceFactor * resolutionFactor) * 100) / 100;
      if (confidence < 0.15) continue;
      const detailLevel: SurveyFinding['detailLevel'] =
        confidence >= 0.85 ? 'detailed' : confidence >= 0.6 ? 'identified' : confidence >= 0.35 ? 'outline' : 'trace';
      findings.push({ entityId: entity.id, kind, distance: Math.round(distance * 100) / 100, confidence, detailLevel });
    }
    findings.sort((a, b) => a.distance - b.distance || a.entityId.localeCompare(b.entityId));
  }

  return {
    id: request.id,
    instrumentId: instrument.id,
    centre: { ...request.centre },
    radius: Number.isFinite(request.radius) ? request.radius : 0,
    resolution: Number.isFinite(request.resolution) ? request.resolution : 0,
    surveyedAt: Number.isFinite(request.gameTime) ? request.gameTime : 0,
    findings,
    diagnostics,
  };
}
