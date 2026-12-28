import { describe, expect, it } from 'vitest';
import { laptopCameraFrame } from './laptopCameraFrame.js';

describe('camera framing', () => {
  const view = { pos: [3, 2, 4] as [number, number, number], target: [0, 0.5, 0] as [number, number, number] };
  it('preserves the original camera on wide screens', () => expect(laptopCameraFrame(view, 800, 500, 0)).toEqual(view));
  it('pulls back for portrait screens and exploded views', () => {
    const narrow = laptopCameraFrame(view, 320, 500, 1);
    expect(narrow.pos[0]).toBeGreaterThan(view.pos[0]);
    expect(narrow.target[1]).toBeGreaterThan(view.target[1]);
    expect(laptopCameraFrame(view, 320, 500, 0).target).toEqual(view.target);
  });
});
