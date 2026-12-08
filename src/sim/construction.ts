import type { Block, ConstructionSubcomponent, PaletteKey, World } from './types';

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

const SUBCOMPONENTS: Record<ConstructionPieceKind, Omit<ConstructionSubcomponent, 'condition'>[]> = {
  'timber-wall': [
    { id: 'frame', label: 'Timber frame', material: 'timber' },
    { id: 'cladding', label: 'Wall boards', material: 'timber' },
    { id: 'fixings', label: 'Nails and brackets', material: 'scrap' },
  ],
  'timber-floor': [
    { id: 'joists', label: 'Floor joists', material: 'timber' },
    { id: 'boards', label: 'Floor boards', material: 'timber' },
    { id: 'fixings', label: 'Joist fixings', material: 'scrap' },
  ],
  'timber-post': [
    { id: 'post', label: 'Support post', material: 'timber' },
    { id: 'base-fixing', label: 'Base fixing', material: 'scrap' },
  ],
  'scrap-panel': [
    { id: 'sheet', label: 'Salvaged metal sheet', material: 'scrap' },
    { id: 'mounts', label: 'Mounting brackets', material: 'scrap' },
  ],
};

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
    construction: { kind, condition: 100, connections: [], supported: true, components: SUBCOMPONENTS[kind].map((part) => ({ ...part, condition: 100 })) },
  };
}

type Point = { x: number; z: number };

function footprint(block: Block): Point[] {
  const angle = block.rot ?? 0;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [
    [-block.w / 2, -block.d / 2], [block.w / 2, -block.d / 2],
    [block.w / 2, block.d / 2], [-block.w / 2, block.d / 2],
  ].map(([lx, lz]) => ({ x: block.x + lx! * c + lz! * s, z: block.z - lx! * s + lz! * c }));
}

function project(points: Point[], axis: Point): [number, number] {
  const values = points.map((point) => point.x * axis.x + point.z * axis.z);
  return [Math.min(...values), Math.max(...values)];
}

/** Separating-axis test for two rotated rectangular footprints. */
function footprintsOverlap(a: Block, b: Block): boolean {
  const pa = footprint(a);
  const pb = footprint(b);
  for (const polygon of [pa, pb]) {
    for (let i = 0; i < polygon.length; i++) {
      const p = polygon[i]!;
      const q = polygon[(i + 1) % polygon.length]!;
      const edge = { x: q.x - p.x, z: q.z - p.z };
      const axis = { x: -edge.z, z: edge.x };
      const [amin, amax] = project(pa, axis);
      const [bmin, bmax] = project(pb, axis);
      if (amax <= bmin + 0.015 || bmax <= amin + 0.015) return false;
    }
  }
  return true;
}

function pointSegmentDistance(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const lengthSq = dx * dx + dz * dz;
  const t = lengthSq === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / lengthSq));
  return Math.hypot(p.x - (a.x + t * dx), p.z - (a.z + t * dz));
}

function edgeDistance(a: Block, b: Block): number {
  const pa = footprint(a);
  const pb = footprint(b);
  let best = Infinity;
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      best = Math.min(best,
        pointSegmentDistance(pa[i]!, pb[j]!, pb[(j + 1) % 4]!),
        pointSegmentDistance(pb[j]!, pa[i]!, pa[(i + 1) % 4]!));
    }
  }
  return best;
}

/** Local collision solids for each installed construction subcomponent. Coordinates are relative to the block centre in X/Z and its bottom in Y. */
export interface ConstructionCollisionPart { componentId: string; x: number; y: number; z: number; w: number; h: number; d: number }

export function constructionCollisionParts(block: Block): ConstructionCollisionPart[] {
  const kind = constructionKindFromId(block.id);
  if (!kind || block.construction?.collapsed) return [];
  const state = block.construction;
  const installed = (id: string) => {
    const part = state?.components?.find((candidate) => candidate.id === id);
    return part?.installed !== false && (part?.condition ?? state?.condition ?? 100) > 0;
  };
  const parts: ConstructionCollisionPart[] = [];
  const add = (componentId: string, x: number, y: number, z: number, w: number, h: number, d: number) => {
    if (installed(componentId)) parts.push({ componentId, x, y, z, w, h, d });
  };
  const hw = block.w / 2, hd = block.d / 2;
  switch (kind) {
    case 'timber-wall': {
      // Cladding boards are individually collidable; the frame remains as narrow members when boards are stripped.
      for (const x of [-hw + 0.09, 0, hw - 0.09]) add('frame', x, block.h / 2, 0, 0.12, block.h, 0.12);
      add('frame', 0, 0.06, 0, block.w, 0.12, 0.14);
      add('frame', 0, block.h - 0.06, 0, block.w, 0.12, 0.14);
      for (let i = 0; i < 6; i++) add('cladding', 0, 0.2 + i * ((block.h - 0.4) / 5), 0, block.w - 0.08, 0.16, block.d);
      break;
    }
    case 'timber-floor':
      // Floors remain walkable surface geometry, not a ground-plane movement obstacle.
      break;
    case 'timber-post':
      add('post', 0, block.h / 2, 0, block.w * 0.72, block.h - 0.12, block.d * 0.72);
      break;
    case 'scrap-panel':
      add('sheet', 0, block.h / 2, 0, block.w, block.h, block.d * 0.65);
      for (const x of [-hw + 0.09, hw - 0.09]) add('mounts', x, block.h / 2, 0, 0.11, block.h, block.d);
      break;
  }
  return parts;
}

/** The installed members that physically transfer attachment forces between pieces. */
const connectionMembers: Record<ConstructionPieceKind, string[]> = {
  'timber-wall': ['frame', 'fixings'],
  'timber-floor': ['joists', 'fixings'],
  'timber-post': ['post', 'base-fixing'],
  'scrap-panel': ['sheet', 'mounts'],
};

function canTransferConnection(block: Block): boolean {
  const kind = constructionKindFromId(block.id);
  if (!kind || block.construction?.collapsed) return false;
  const components = block.construction?.components;
  return connectionMembers[kind].every((id) => {
    const part = components?.find((candidate) => candidate.id === id);
    return part ? part.installed !== false && part.condition >= 20 : (block.construction?.condition ?? 100) >= 20;
  });
}

/** Rebuild physical attachments and propagate support from ground-contact foundations. */
export function refreshConstructionConnections(blocks: Block[]): void {
  const built = blocks.filter((block) => constructionKindFromId(block.id));
  const connections = new Map<string, string[]>();
  for (const block of built) {
    const linked = built.filter((other) => {
      if (other.id === block.id) return false;
      const blockBottom = block.y ?? 0;
      const otherBottom = other.y ?? 0;
      const verticalOverlap = Math.min(blockBottom + block.h, otherBottom + other.h) -
        Math.max(blockBottom, otherBottom);
      const verticalGap = Math.max(otherBottom - (blockBottom + block.h), blockBottom - (otherBottom + other.h), 0);
      // Geometric proximity alone is not a structural joint: both assemblies need
      // their load-transfer members and fixings installed and serviceable.
      if (!canTransferConnection(block) || !canTransferConnection(other)) return false;
      const sideContact = verticalOverlap > 0.05 && edgeDistance(block, other) <= 0.24;
      const stackedContact = verticalGap <= 0.16 && footprintsOverlap(block, other);
      return sideContact || stackedContact;
    }).map((other) => other.id).sort();
    connections.set(block.id, linked);
  }

  const supported = new Set<string>();
  const structuralCore: Record<ConstructionPieceKind, string> = {
    'timber-wall': 'frame',
    'timber-floor': 'joists',
    'timber-post': 'post',
    'scrap-panel': 'sheet',
  };
  const isSound = (block: Block) => {
    if (block.construction?.collapsed || (block.construction?.condition ?? 100) < 20) return false;
    const kind = constructionKindFromId(block.id);
    const core = kind ? block.construction?.components?.find((part) => part.id === structuralCore[kind]) : undefined;
    return !core || (core.installed !== false && core.condition >= 20);
  };
  const queue = built.filter((block) => (block.y ?? 0) <= 0.05 && isSound(block)).map((block) => block.id);
  for (const id of queue) supported.add(id);
  while (queue.length) {
    const current = queue.shift()!;
    for (const next of connections.get(current) ?? []) {
      const nextBlock = built.find((block) => block.id === next);
      if (nextBlock && isSound(nextBlock) && !supported.has(next)) {
        supported.add(next);
        queue.push(next);
      }
    }
  }

  for (const block of built) {
    block.construction = {
      kind: constructionKindFromId(block.id)!,
      condition: block.construction?.components?.length
        ? block.construction.components.reduce((sum, part) => sum + part.condition, 0) / block.construction.components.length
        : block.construction?.condition ?? 100,
      connections: connections.get(block.id) ?? [],
      components: block.construction?.components,
      supported: supported.has(block.id),
      unsupportedSeconds: block.construction?.unsupportedSeconds ?? 0,
      collapsed: block.construction?.collapsed ?? false,
    };
  }
}

/** Advance unsupported construction towards collapse. Returns newly collapsed piece IDs. */
export function advanceConstructionStability(blocks: Block[], dt: number, collapseAfterSeconds = 3): string[] {
  const collapsed: string[] = [];
  for (const block of blocks) {
    if (!constructionKindFromId(block.id) || block.construction?.collapsed) continue;
    const state = block.construction;
    if (!state || state.supported) {
      if (state) state.unsupportedSeconds = 0;
      continue;
    }
    state.unsupportedSeconds = (state.unsupportedSeconds ?? 0) + Math.max(0, dt);
    if (state.unsupportedSeconds >= collapseAfterSeconds) {
      state.collapsed = true;
      block.solid = false;
      collapsed.push(block.id);
    }
  }
  return collapsed;
}

/** Keep placement deterministic and reject true rotated-footprint overlaps before charging the player. */
export function checkConstructionPlacement(world: World, block: Block, player: { x: number; z: number }): ConstructionCheck {
  const bounds = world.bounds;
  const angle = block.rot ?? 0;
  const extentX = Math.abs(Math.cos(angle)) * block.w / 2 + Math.abs(Math.sin(angle)) * block.d / 2;
  const extentZ = Math.abs(Math.sin(angle)) * block.w / 2 + Math.abs(Math.cos(angle)) * block.d / 2;
  if (block.x - extentX < bounds.minX || block.x + extentX > bounds.maxX ||
      block.z - extentZ < bounds.minZ || block.z + extentZ > bounds.maxZ) {
    return { ok: false, reason: 'That piece would be outside the buildable world boundary.' };
  }
  if (Math.hypot(block.x - player.x, block.z - player.z) < 1.15) {
    return { ok: false, reason: 'Move back; the piece would overlap your position.' };
  }
  const overlaps = world.blocks.some((other) => {
    if (other.solid === false || other.shape === 'hill') return false;
    const verticalOverlap = Math.min((block.y ?? 0) + block.h, (other.y ?? 0) + other.h) >
      Math.max(block.y ?? 0, other.y ?? 0) + 0.02;
    return verticalOverlap && footprintsOverlap(other, block);
  });
  if (overlaps) return { ok: false, reason: 'There is already a structure in that space.' };
  const nearVehicle = world.vehicles.some((vehicle) => Math.hypot(vehicle.x - block.x, vehicle.z - block.z) < Math.hypot(extentX, extentZ) + 2.2);
  if (nearVehicle) return { ok: false, reason: 'Keep clear of vehicles and wrecks.' };
  return { ok: true };
}

/** Damage one named subcomponent, or all subcomponents when no ID is supplied. */
export function damageConstruction(block: Block, amount: number, componentId?: string): number {
  const kind = constructionKindFromId(block.id);
  if (!kind) return block.construction?.condition ?? 0;
  const state = block.construction ?? { kind, condition: 100, connections: [], supported: true };
  const parts = state.components ?? SUBCOMPONENTS[kind].map((part) => ({ ...part, condition: state.condition }));
  const damage = Math.max(0, amount);
  for (const part of parts) {
    if (part.installed !== false && (!componentId || part.id === componentId)) part.condition = Math.max(0, Math.min(100, part.condition - damage));
  }
  const condition = parts.reduce((sum, part) => sum + part.condition, 0) / parts.length;
  block.construction = { ...state, kind, condition, components: parts };
  return componentId ? (parts.find((part) => part.id === componentId)?.condition ?? condition) : condition;
}

/** Repair a named subcomponent by 25 condition, charging that subcomponent's material. */
export function repairConstructionComponent(block: Block, componentId: string): { ok: boolean; material?: 'timber' | 'scrap'; condition: number; reason?: string } {
  const kind = constructionKindFromId(block.id);
  if (!kind) return { ok: false, condition: 0, reason: 'That is not a player-built component.' };
  const state = block.construction ?? { kind, condition: 100, connections: [], supported: true };
  if (state.collapsed) return { ok: false, condition: state.condition, reason: 'This structure has collapsed; dismantle the rubble first.' };
  const parts = state.components ?? SUBCOMPONENTS[kind].map((part) => ({ ...part, condition: state.condition }));
  const part = parts.find((candidate) => candidate.id === componentId);
  if (!part) return { ok: false, condition: state.condition, reason: 'That subcomponent does not exist.' };
  if (part.installed === false) return { ok: false, condition: part.condition, reason: 'Replace that subcomponent before repairing it.' };
  if (part.condition >= 100) return { ok: false, condition: 100, reason: 'That subcomponent is already in good condition.' };
  part.condition = Math.min(100, part.condition + 25);
  const condition = parts.reduce((sum, candidate) => sum + candidate.condition, 0) / parts.length;
  block.construction = { ...state, kind, condition, components: parts };
  return { ok: true, material: part.material, condition: part.condition };
}

/** Remove a named physical subcomponent while retaining its condition for later replacement. */
export function removeConstructionComponent(block: Block, componentId: string): { ok: boolean; material?: 'timber' | 'scrap'; reason?: string } {
  const kind = constructionKindFromId(block.id);
  if (!kind) return { ok: false, reason: 'That is not a player-built component.' };
  const state = block.construction ?? { kind, condition: 100, connections: [], supported: true };
  if (state.collapsed) return { ok: false, reason: 'This structure has collapsed; dismantle the rubble first.' };
  const parts = state.components ?? SUBCOMPONENTS[kind].map((part) => ({ ...part, condition: state.condition, installed: true }));
  const part = parts.find((candidate) => candidate.id === componentId);
  if (!part) return { ok: false, reason: 'That subcomponent does not exist.' };
  if (part.installed === false) return { ok: false, reason: 'That subcomponent has already been removed.' };
  part.installed = false;
  block.construction = { ...state, kind, components: parts };
  return { ok: true, material: part.material };
}

/** Reinstall a removed subcomponent as a new, fully serviceable part. */
export function replaceConstructionComponent(block: Block, componentId: string): { ok: boolean; material?: 'timber' | 'scrap'; reason?: string } {
  const kind = constructionKindFromId(block.id);
  if (!kind) return { ok: false, reason: 'That is not a player-built component.' };
  const state = block.construction ?? { kind, condition: 100, connections: [], supported: true };
  if (state.collapsed) return { ok: false, reason: 'This structure has collapsed; dismantle the rubble first.' };
  const parts = state.components ?? SUBCOMPONENTS[kind].map((part) => ({ ...part, condition: state.condition, installed: true }));
  const part = parts.find((candidate) => candidate.id === componentId);
  if (!part) return { ok: false, reason: 'That subcomponent does not exist.' };
  if (part.installed !== false) return { ok: false, reason: 'That subcomponent is already installed.' };
  part.installed = true;
  part.condition = 100;
  block.construction = { ...state, kind, components: parts };
  return { ok: true, material: part.material };
}

/** Repair every subcomponent by 25 condition, using one unit of the piece's main material. */
export function repairConstruction(block: Block): { ok: boolean; material?: 'timber' | 'scrap'; condition: number; reason?: string } {
  const kind = constructionKindFromId(block.id);
  if (!kind) return { ok: false, condition: 0, reason: 'That is not a player-built component.' };
  const state = block.construction ?? { kind, condition: 100, connections: [], supported: true };
  if (state.collapsed) return { ok: false, condition: state.condition, reason: 'This structure has collapsed; dismantle the rubble first.' };
  const parts = state.components ?? SUBCOMPONENTS[kind].map((part) => ({ ...part, condition: state.condition }));
  const installedParts = parts.filter((part) => part.installed !== false);
  if (installedParts.every((part) => part.condition >= 100)) return { ok: false, condition: 100, reason: 'This component is already in good condition.' };
  for (const part of installedParts) part.condition = Math.min(100, part.condition + 25);
  const condition = parts.reduce((sum, part) => sum + part.condition, 0) / parts.length;
  block.construction = { ...state, kind, condition, components: parts };
  return { ok: true, material: CONSTRUCTION_PIECES[kind].material, condition };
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
