export interface HotspotAnchorInput {
  id: string;
  anchorX: number;
  anchorY: number;
  pillWidth: number;
  pillHeight: number;
  priority?: number;
}

export interface HotspotResolvedPosition {
  id: string;
  anchorX: number;
  anchorY: number;
  labelX: number;
  labelY: number;
}

/**
 * Pure 2D screen-space collision-avoidance solver for 3D hotspot pins.
 * Separates overlapping AABBs gently so no two hotspot pills overlap and clamps
 * every label cleanly inside the visible viewport bounds.
 */
export function resolveHotspotScreenPositions(
  items: HotspotAnchorInput[],
  viewportWidth: number,
  viewportHeight: number,
  activeId?: string | null,
  margin = 12,
  gap = 6,
): HotspotResolvedPosition[] {
  if (items.length === 0) return [];

  const nodes = items.map((item) => ({
    ...item,
    x: item.anchorX,
    y: item.anchorY,
    priority: item.id === activeId ? 10 : (item.priority ?? 1),
  }));

  const clampNode = (n: (typeof nodes)[number]) => {
    const minX = Math.min(viewportWidth / 2, n.pillWidth / 2 + margin);
    const maxX = Math.max(viewportWidth / 2, viewportWidth - n.pillWidth / 2 - margin);
    const minY = Math.min(viewportHeight / 2, n.pillHeight / 2 + margin);
    const maxY = Math.max(viewportHeight / 2, viewportHeight - n.pillHeight / 2 - margin);
    n.x = Math.max(minX, Math.min(maxX, n.x));
    n.y = Math.max(minY, Math.min(maxY, n.y));
  };

  for (const n of nodes) clampNode(n);

  const iterations = 12;
  for (let iter = 0; iter < iterations; iter++) {
    let anyOverlap = false;
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i];
        const b = nodes[j];
        const reqW = (a.pillWidth + b.pillWidth) / 2 + gap;
        const reqH = (a.pillHeight + b.pillHeight) / 2 + gap;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const overlapX = reqW - Math.abs(dx);
        const overlapY = reqH - Math.abs(dy);

        if (overlapX > 0 && overlapY > 0) {
          anyOverlap = true;
          const totalP = a.priority + b.priority;
          // Higher priority moves less
          const aShare = b.priority / totalP;
          const bShare = a.priority / totalP;

          if (overlapY <= overlapX) {
            const sign = dy === 0 ? (i % 2 === 0 ? 1 : -1) : Math.sign(dy);
            a.y -= sign * overlapY * aShare;
            b.y += sign * overlapY * bShare;
          } else {
            const sign = dx === 0 ? (j % 2 === 0 ? 1 : -1) : Math.sign(dx);
            a.x -= sign * overlapX * aShare;
            b.x += sign * overlapX * bShare;
          }
          clampNode(a);
          clampNode(b);
        }
      }
    }
    if (!anyOverlap) break;
  }

  return nodes.map((n) => ({
    id: n.id,
    anchorX: n.anchorX,
    anchorY: n.anchorY,
    labelX: n.x,
    labelY: n.y,
  }));
}
