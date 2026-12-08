/**
 * Deterministic reachability for improvised device networks.
 *
 * Nodes join when they are inside the range of the source or an already
 * connected relay. A node with relayRangeMetres > 0 can extend the network;
 * endpoint-only nodes use zero. Keeping this separate from device state lets
 * wired switches, wireless bridges and cameras share one topology resolver.
 */
export interface NetworkPosition {
  id: string;
  x: number;
  z: number;
}

export interface NetworkRelayNode extends NetworkPosition {
  online: boolean;
  relayRangeMetres: number;
}

export interface NetworkSource extends NetworkPosition {
  rangeMetres: number;
}

/** Return reachable relay IDs in stable order; cycles and duplicate IDs are safe. */
export function resolveNetworkReachability(
  source: NetworkSource,
  nodes: readonly NetworkRelayNode[],
): string[] {
  if (!Number.isFinite(source.x) || !Number.isFinite(source.z) ||
      !Number.isFinite(source.rangeMetres) || source.rangeMetres <= 0) return [];

  const candidates = nodes
    .filter(node => node.online && node.id !== source.id &&
      Number.isFinite(node.x) && Number.isFinite(node.z) &&
      Number.isFinite(node.relayRangeMetres) && node.relayRangeMetres >= 0)
    .slice()
    .sort((a, b) => a.id.localeCompare(b.id));
  const reached = new Set<string>();
  const frontier: Array<{ x: number; z: number; range: number }> = [
    { x: source.x, z: source.z, range: source.rangeMetres },
  ];

  while (frontier.length) {
    const current = frontier.shift()!;
    for (const node of candidates) {
      if (reached.has(node.id)) continue;
      if (Math.hypot(node.x - current.x, node.z - current.z) > current.range) continue;
      reached.add(node.id);
      if (node.relayRangeMetres > 0) {
        frontier.push({ x: node.x, z: node.z, range: node.relayRangeMetres });
      }
    }
  }
  return [...reached].sort((a, b) => a.localeCompare(b));
}
