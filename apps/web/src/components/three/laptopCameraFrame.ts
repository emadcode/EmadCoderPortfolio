type Vector = [number, number, number];
interface CameraFrame { pos: Vector; target: Vector }

/** Scale camera-to-target distance, not the target location, for narrow viewers and exploded assemblies. */
export function laptopCameraFrame(view: CameraFrame, width: number, height: number, explosion: number): CameraFrame {
  const aspect = width > 0 && height > 0 ? width / height : 1;
  const narrowScale = Math.min(3, Math.max(1, 1 / aspect));
  const spread = Math.max(0, Math.min(1, explosion));
  const pull = narrowScale * (1 + spread * 0.22);
  const target: Vector = [view.target[0], view.target[1] + spread * 0.22, view.target[2]];
  return {
    target,
    pos: view.pos.map((coordinate, i) => target[i] + (coordinate - view.target[i]) * pull) as Vector,
  };
}
