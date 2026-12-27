import { describe, expect, it } from 'vitest';
import { resolveHotspotScreenPositions } from './hotspotLayout.js';

describe('resolveHotspotScreenPositions', () => {
  it('separates overlapping hotspot pills with zero AABB collisions', () => {
    const out = resolveHotspotScreenPositions(
      [
        { id: 'ram', anchorX: 300, anchorY: 200, pillWidth: 86, pillHeight: 24 },
        { id: 'ssd', anchorX: 305, anchorY: 202, pillWidth: 86, pillHeight: 24 },
        { id: 'wifi', anchorX: 310, anchorY: 204, pillWidth: 86, pillHeight: 24 },
        { id: 'cooling', anchorX: 302, anchorY: 198, pillWidth: 86, pillHeight: 24 },
      ],
      800,
      500,
      'ram',
    );

    expect(out).toHaveLength(4);
    for (let i = 0; i < out.length; i++) {
      for (let j = i + 1; j < out.length; j++) {
        const dx = Math.abs(out[i].labelX - out[j].labelX);
        const dy = Math.abs(out[i].labelY - out[j].labelY);
        const overlaps = dx < 86 && dy < 24;
        expect(overlaps).toBe(false);
      }
    }
  });

  it('clamps pills inside viewport margins so nothing clips off-screen', () => {
    const out = resolveHotspotScreenPositions(
      [
        { id: 'left', anchorX: 2, anchorY: 5, pillWidth: 96, pillHeight: 26 },
        { id: 'right', anchorX: 498, anchorY: 395, pillWidth: 96, pillHeight: 26 },
      ],
      500,
      400,
    );

    const left = out.find((x) => x.id === 'left')!;
    const right = out.find((x) => x.id === 'right')!;
    expect(left.labelX - 48).toBeGreaterThanOrEqual(12);
    expect(left.labelY - 13).toBeGreaterThanOrEqual(12);
    expect(right.labelX + 48).toBeLessThanOrEqual(488);
    expect(right.labelY + 13).toBeLessThanOrEqual(388);
  });
});
