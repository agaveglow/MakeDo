import type { Block, PaletteKey, World } from './types';

export type ConstructionPieceKind = 'timber-wall' | 'timber-floor' | 'timber-post' | 'scrap-panel';

export interface ConstructionPieceSpec {
  kind: ConstructionPieceKind;
  label: string;
  width: number;
  height: number;
  depth: number;
  color: PaletteKey;
  material: 'timber' | 'scrap';
  cost: number;
}

export const CONSTRUCTION_PIECES: Record<ConstructionPieceKind, ConstructionPieceSpec> = {
  'timber-wall': { kind: 'timber-wall', label: 'Timber wall', width: 2.5, height: 2.4, depth: 0.18, color: 'moor', material: 'timber', cost: 3 },
  'timber-floor': { kind: 'timber-floor', label: 'Timber floor', width: 2.5, height: 0.16, depth: 2.5, color: 'sand', material: 'timber', cost: 4 },
  'timber-post': { kind: 'timber-post', label: 'Timber support', width: 0.18, height: 2.4, depth: 0.18, color: 'moor', material: 'timber', cost: 1 },
  'scrap-panel': { kind: 'scrap-panel', label: 'Salvaged metal panel', width: 2.5, height: 2.1, depth: 0.12, color: 'rust', material: 'scrap', cost: 3 },
};

export interface ConstructionCheck {
  ok: boolean;
  reason?: string;
}

/** Construct a persistent world block from a catalogue piece. Rotation is in radians. */
export function createConstructionBlock(id: string, kind: ConstructionPieceKind, x: number, z: number, rot: number): Block {
  const spec = CONSTRUCTION_PIECES[kind];
  return {
    id, x, z, y: 0, w: spec.width, h: spec.height, d: spec.depth,
    rot, color: spec.color, solid: kind !== 'timber-floor', roof: 'none',
  };
}

/** Keep placement deterministic and reject overlaps before charging the player. */
export function checkConstructionPlacement(world: World, block: Block, player: { x: number; z: number }): ConstructionCheck {
  const bounds = world.bounds;
  const radius = Math.hypot(block.w / 2, block.d / 2);
  if (block.x - radius < bounds.minX || block.x + radius > bounds.maxX ||
      block.z - radius < bounds.minZ || block.z + radius > bounds.maxZ) {
    return { ok: false, reason: 'That piece would be outside the buildable world boundary.' };
  }
  if (Math.hypot(block.x - player.x, block.z - player.z) < 1.15) {
    return { ok: false, reason: 'Move back; the piece would overlap your position.' };
  }
  const overlaps = world.blocks.some((other) => {
    if (other.solid === false || other.shape === 'hill') return false;
    const reach = Math.hypot((other.w + block.w) / 2, (other.d + block.d) / 2);
    return Math.hypot(other.x - block.x, other.z - block.z) < reach * 0.72;
  });
  if (overlaps) return { ok: false, reason: 'There is already a structure in that space.' };
  const nearVehicle = world.vehicles.some((vehicle) => Math.hypot(vehicle.x - block.x, vehicle.z - block.z) < radius + 2.2);
  if (nearVehicle) return { ok: false, reason: 'Keep clear of vehicles and wrecks.' };
  return { ok: true };
}

export function constructionRefund(kind: ConstructionPieceKind): { material: 'timber' | 'scrap'; amount: number } {
  const spec = CONSTRUCTION_PIECES[kind];
  return { material: spec.material, amount: Math.max(1, Math.floor(spec.cost * 0.6)) };
}

/** Resolve a player-built block ID back to its catalogue kind. */
export function constructionKindFromId(id: string): ConstructionPieceKind | undefined {
  if (!id.startsWith('player-build:')) return undefined;
  const kind = id.slice('player-build:'.length).split(':')[0] as ConstructionPieceKind;
  return Object.prototype.hasOwnProperty.call(CONSTRUCTION_PIECES, kind) ? kind : undefined;
}
