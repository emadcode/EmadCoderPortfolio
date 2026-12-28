/** Convert manufacturer W × D × H data into a bounded footprint scaling for the illustrative chassis.
 * Height is not stretched because the open screen and exploded components are not closed-chassis height.
 */
export function laptopFootprintScale(dimensions?: string): [number, number, number] {
  const match = dimensions?.match(/(\d+(?:\.\d+)?)\s*[×x]\s*(\d+(?:\.\d+)?)\s*[×x]/i);
  if (!match) return [1, 1, 1];
  const width = Number(match[1]), depth = Number(match[2]);
  if (width < 240 || width > 430 || depth < 160 || depth > 320) return [1, 1, 1];
  return [width / 330, 1, depth / 226];
}
