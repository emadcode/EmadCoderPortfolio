import * as THREE from 'three';

export interface PbrTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  metalnessMap: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function makeTex(canvas: HTMLCanvasElement, isColor: boolean, maxAniso = 8): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return tex;
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/**
 * Paired 1024x1024 PBR texture set for a realistic matte dark-slate laptop system board
 * with copper micro-trace buses, gold solder pads, vias, silkscreen labels, and mounting rings.
 */
export function createMotherboardPbrSet(): PbrTextureSet {
  const size = 1024;
  const [cCol, col] = makeCanvas(size, size);
  const [cBmp, bmp] = makeCanvas(size, size);
  const [cRgh, rgh] = makeCanvas(size, size);
  const [cMet, met] = makeCanvas(size, size);
  const rand = seededRand(5440);

  // Base solder mask
  col.fillStyle = '#0E1722';
  col.fillRect(0, 0, size, size);
  bmp.fillStyle = '#606060';
  bmp.fillRect(0, 0, size, size);
  rgh.fillStyle = '#8C8C8C'; // ~0.55 matte solder mask
  rgh.fillRect(0, 0, size, size);
  met.fillStyle = '#141414'; // non-metallic solder mask
  met.fillRect(0, 0, size, size);

  // Subtle fiberglass FR-4 weave
  for (let i = 0; i < size; i += 8) {
    col.fillStyle = i % 16 === 0 ? 'rgba(28, 48, 68, 0.24)' : 'rgba(6, 12, 18, 0.18)';
    col.fillRect(i, 0, 2, size);
    col.fillRect(0, i, size, 2);
  }

  // Dense copper micro-trace buses under solder mask
  const drawBus = (x0: number, y0: number, dx: number, dy: number, lanes: number, step: number) => {
    for (let l = 0; l < lanes; l++) {
      const ox = dy !== 0 ? l * step : 0;
      const oy = dx !== 0 ? l * step : 0;
      col.strokeStyle = 'rgba(42, 92, 118, 0.55)';
      col.lineWidth = 2;
      col.beginPath();
      col.moveTo(x0 + ox, y0 + oy);
      col.lineTo(x0 + dx * 0.6 + ox, y0 + dy * 0.6 + oy);
      col.lineTo(x0 + dx + ox + (l % 2 ? 12 : -6), y0 + dy + oy + (l % 2 ? 8 : -4));
      col.stroke();

      bmp.strokeStyle = '#8A8A8A';
      bmp.lineWidth = 2;
      bmp.beginPath();
      bmp.moveTo(x0 + ox, y0 + oy);
      bmp.lineTo(x0 + dx * 0.6 + ox, y0 + dy * 0.6 + oy);
      bmp.lineTo(x0 + dx + ox, y0 + dy + oy);
      bmp.stroke();

      rgh.strokeStyle = '#6B6B6B';
      rgh.lineWidth = 2;
      rgh.beginPath();
      rgh.moveTo(x0 + ox, y0 + oy);
      rgh.lineTo(x0 + dx + ox, y0 + dy + oy);
      rgh.stroke();
    }
  };

  // Route buses connecting CPU region to DIMM, SSD, WLAN, I/O, and Battery headers
  drawBus(320, 260, -180, 320, 10, 6);
  drawBus(460, 280, 260, 240, 10, 6);
  drawBus(430, 180, 360, 20, 8, 5);
  drawBus(120, 300, 200, 0, 12, 6);
  drawBus(620, 600, 0, 260, 8, 6);
  drawBus(240, 660, 340, 0, 7, 7);
  drawBus(520, 420, 320, 180, 9, 5);
  drawBus(100, 520, 220, 220, 7, 6);

  // Random secondary routing traces + vias
  for (let i = 0; i < 65; i++) {
    const sx = 40 + rand() * 944;
    const sy = 40 + rand() * 944;
    const midX = sx + (rand() > 0.5 ? 1 : -1) * (40 + rand() * 140);
    const midY = sy + (rand() > 0.5 ? 1 : -1) * (20 + rand() * 90);
    const ex = midX + (rand() > 0.5 ? 1 : -1) * (30 + rand() * 110);
    col.strokeStyle = 'rgba(38, 78, 98, 0.42)';
    col.lineWidth = 1.5;
    col.beginPath();
    col.moveTo(sx, sy);
    col.lineTo(midX, sy);
    col.lineTo(ex, midY);
    col.stroke();

    // Copper vias
    col.fillStyle = '#C99B4E';
    col.beginPath();
    col.arc(sx, sy, 2.2, 0, Math.PI * 2);
    col.fill();
    col.fillStyle = '#060A10';
    col.beginPath();
    col.arc(sx, sy, 1.0, 0, Math.PI * 2);
    col.fill();

    met.fillStyle = '#D8D8D8';
    met.beginPath();
    met.arc(sx, sy, 2.3, 0, Math.PI * 2);
    met.fill();
  }

  // Gold solder test-pad arrays
  for (let g = 0; g < 16; g++) {
    const gx = 70 + rand() * 880;
    const gy = 70 + rand() * 880;
    const cols = 4 + Math.floor(rand() * 4);
    for (let k = 0; k < cols; k++) {
      col.fillStyle = '#D6A84E';
      col.fillRect(gx + k * 8, gy, 4, 8);
      met.fillStyle = '#F2F2F2';
      met.fillRect(gx + k * 8, gy, 4, 8);
      rgh.fillStyle = '#383838';
      rgh.fillRect(gx + k * 8, gy, 4, 8);
      bmp.fillStyle = '#B8B8B8';
      bmp.fillRect(gx + k * 8, gy, 4, 8);
    }
  }

  // BGA grid silkscreen outlines for major zones
  const drawZoneOutline = (x: number, y: number, w: number, h: number, label: string) => {
    col.strokeStyle = 'rgba(218, 228, 238, 0.58)';
    col.lineWidth = 2;
    drawRoundedRect(col, x, y, w, h, 6);
    col.stroke();
    col.fillStyle = 'rgba(226, 236, 245, 0.78)';
    col.font = 'bold 16px monospace';
    col.fillText(label, x + 8, y + 20);
  };

  drawZoneOutline(310, 210, 220, 175, 'U1 · CPU/SoC');
  drawZoneOutline(150, 500, 320, 200, 'JDIMM1 / JDIMM2');
  drawZoneOutline(610, 520, 280, 160, 'JSSD1 · M.2 NVMe');
  drawZoneOutline(730, 160, 170, 155, 'JWLAN1');
  drawZoneOutline(390, 815, 190, 75, 'JBAT1 · BATT');
  drawZoneOutline(70, 150, 180, 120, 'JFAN1');

  // Fine PCB branding silkscreen
  col.fillStyle = 'rgba(226, 236, 245, 0.65)';
  col.font = '600 18px monospace';
  col.fillText('SYSTEM BOARD · REV A02 · EDUCATIONAL LAYOUT', 50, 965);
  col.font = '500 13px monospace';
  col.fillText('ESD SENSITIVE — DISCONNECT BATTERY BEFORE SERVICING', 50, 990);

  // Corner copper-ringed mounting holes
  const holes: Array<[number, number]> = [
    [48, 48],
    [976, 48],
    [48, 976],
    [976, 976],
    [512, 42],
    [512, 982],
  ];
  for (const [hx, hy] of holes) {
    col.fillStyle = '#C89B49';
    col.beginPath();
    col.arc(hx, hy, 22, 0, Math.PI * 2);
    col.fill();
    col.fillStyle = '#070B12';
    col.beginPath();
    col.arc(hx, hy, 11, 0, Math.PI * 2);
    col.fill();

    met.fillStyle = '#EBEBEB';
    met.beginPath();
    met.arc(hx, hy, 22, 0, Math.PI * 2);
    met.fill();
    rgh.fillStyle = '#363636';
    rgh.beginPath();
    rgh.arc(hx, hy, 22, 0, Math.PI * 2);
    rgh.fill();
    bmp.fillStyle = '#D0D0D0';
    bmp.beginPath();
    bmp.arc(hx, hy, 22, 0, Math.PI * 2);
    bmp.fill();
  }

  const map = makeTex(cCol, true);
  const bumpMap = makeTex(cBmp, false);
  const roughnessMap = makeTex(cRgh, false);
  const metalnessMap = makeTex(cMet, false);
  return {
    map,
    bumpMap,
    roughnessMap,
    metalnessMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
      metalnessMap.dispose();
    },
  };
}

/**
 * Paired PBR set for a realistic SO-DIMM memory module:
 * dark matte-green PCB, 8 BGA DRAM IC packages, SMD caps, and bright gold 260-pin fingers.
 */
export function createSodimmPbrSet(label = 'DDR5 · SO-DIMM'): PbrTextureSet {
  const w = 1024;
  const h = 512;
  const [cCol, col] = makeCanvas(w, h);
  const [cBmp, bmp] = makeCanvas(w, h);
  const [cRgh, rgh] = makeCanvas(w, h);
  const [cMet, met] = makeCanvas(w, h);

  col.fillStyle = '#0B3A2C';
  col.fillRect(0, 0, w, h);
  bmp.fillStyle = '#5C5C5C';
  bmp.fillRect(0, 0, w, h);
  rgh.fillStyle = '#868686';
  rgh.fillRect(0, 0, w, h);
  met.fillStyle = '#141414';
  met.fillRect(0, 0, w, h);

  // Subtle horizontal bus traces
  col.strokeStyle = 'rgba(28, 112, 84, 0.55)';
  col.lineWidth = 2;
  for (let i = 0; i < 24; i++) {
    col.beginPath();
    col.moveTo(20, 320 + i * 5);
    col.lineTo(1004, 320 + i * 5);
    col.stroke();
  }

  // 4x2 DRAM IC packages (front face)
  const chipPositions = [
    [52, 68], [286, 68], [520, 68], [754, 68],
  ];
  for (const [cx, cy] of chipPositions) {
    col.fillStyle = '#14171D';
    drawRoundedRect(col, cx, cy, 206, 230, 8);
    col.fill();
    col.strokeStyle = '#252B36';
    col.lineWidth = 3;
    col.stroke();

    col.fillStyle = 'rgba(215, 224, 236, 0.72)';
    col.font = 'bold 20px monospace';
    col.fillText('DRAM IC', cx + 22, cy + 54);
    col.font = '15px monospace';
    col.fillStyle = 'rgba(170, 182, 198, 0.62)';
    col.fillText('BGA · 4800/5200', cx + 22, cy + 88);
    col.fillText('FBGA-78', cx + 22, cy + 114);

    // Pin 1 dimple
    col.fillStyle = '#384152';
    col.beginPath();
    col.arc(cx + 22, cy + 204, 6, 0, Math.PI * 2);
    col.fill();

    bmp.fillStyle = '#E0E0E0';
    drawRoundedRect(bmp, cx, cy, 206, 230, 8);
    bmp.fill();

    rgh.fillStyle = '#A8A8A8'; // matte epoxy mold compound
    drawRoundedRect(rgh, cx, cy, 206, 230, 8);
    rgh.fill();
  }

  // Tiny decoupling SMD capacitors row above gold fingers
  for (let i = 0; i < 36; i++) {
    const sx = 34 + i * 26.5;
    col.fillStyle = '#B88D56';
    col.fillRect(sx, 338, 12, 22);
    col.fillStyle = '#D4D9E2';
    col.fillRect(sx, 338, 12, 5);
    col.fillRect(sx, 355, 12, 5);

    bmp.fillStyle = '#B8B8B8';
    bmp.fillRect(sx, 338, 12, 22);
    met.fillStyle = '#C8C8C8';
    met.fillRect(sx, 338, 12, 5);
    met.fillRect(sx, 355, 12, 5);
  }

  // Gold 260-pin edge connector fingers along bottom edge
  for (let x = 22; x < w - 22; x += 14) {
    if (x > 462 && x < 498) continue; // notch gap
    col.fillStyle = '#E0B44A';
    col.fillRect(x, 412, 9, 96);
    bmp.fillStyle = '#D2D2D2';
    bmp.fillRect(x, 412, 9, 96);
    rgh.fillStyle = '#2E2E2E';
    rgh.fillRect(x, 412, 9, 96);
    met.fillStyle = '#FAFAFA';
    met.fillRect(x, 412, 9, 96);
  }

  // Sticker strip
  col.fillStyle = '#E9EEF4';
  drawRoundedRect(col, 330, 26, 364, 34, 4);
  col.fill();
  col.fillStyle = '#0F172A';
  col.font = 'bold 18px monospace';
  col.fillText(label, 350, 49);

  const map = makeTex(cCol, true);
  const bumpMap = makeTex(cBmp, false);
  const roughnessMap = makeTex(cRgh, false);
  const metalnessMap = makeTex(cMet, false);
  return {
    map,
    bumpMap,
    roughnessMap,
    metalnessMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
      metalnessMap.dispose();
    },
  };
}

/**
 * Paired PBR set for an M.2 NVMe SSD PCB (2230 / 2242 / 2280).
 */
export function createNvmeSsdPbrSet(formFactor: string): PbrTextureSet {
  const w = 1024;
  const h = 384;
  const [cCol, col] = makeCanvas(w, h);
  const [cBmp, bmp] = makeCanvas(w, h);
  const [cRgh, rgh] = makeCanvas(w, h);
  const [cMet, met] = makeCanvas(w, h);

  col.fillStyle = '#11151C';
  col.fillRect(0, 0, w, h);
  bmp.fillStyle = '#555555';
  bmp.fillRect(0, 0, w, h);
  rgh.fillStyle = '#888888';
  rgh.fillRect(0, 0, w, h);
  met.fillStyle = '#1A1A1A';
  met.fillRect(0, 0, w, h);

  // Subtle gold PCB border & traces
  col.strokeStyle = 'rgba(202, 162, 76, 0.45)';
  col.lineWidth = 4;
  col.strokeRect(10, 10, w - 20, h - 20);

  // Gold M-Key edge fingers (left side)
  for (let y = 34; y < h - 34; y += 16) {
    if (y > 142 && y < 176) continue; // M-key notch
    col.fillStyle = '#E0B44A';
    col.fillRect(8, y, 78, 10);
    bmp.fillStyle = '#CFCFCF';
    bmp.fillRect(8, y, 78, 10);
    rgh.fillStyle = '#2B2B2B';
    rgh.fillRect(8, y, 78, 10);
    met.fillStyle = '#F7F7F7';
    met.fillRect(8, y, 78, 10);
  }

  // Brushed metallic NVMe Controller IC
  col.fillStyle = '#9EA8B8';
  drawRoundedRect(col, 148, 84, 184, 212, 8);
  col.fill();
  col.strokeStyle = '#64748B';
  col.lineWidth = 3;
  col.stroke();
  col.fillStyle = '#1E293B';
  col.font = 'bold 20px monospace';
  col.fillText('NVMe CTRL', 178, 182);
  col.font = '15px monospace';
  col.fillText('PCIe Gen4', 184, 212);
  bmp.fillStyle = '#ECECEC';
  drawRoundedRect(bmp, 148, 84, 184, 212, 8);
  bmp.fill();
  met.fillStyle = '#E6E6E6';
  drawRoundedRect(met, 148, 84, 184, 212, 8);
  met.fill();
  rgh.fillStyle = '#404040';
  drawRoundedRect(rgh, 148, 84, 184, 212, 8);
  rgh.fill();

  // NAND flash package(s)
  const nandCount = formFactor.includes('2230') ? 1 : 2;
  for (let i = 0; i < nandCount; i++) {
    const nx = 380 + i * 265;
    col.fillStyle = '#171C24';
    drawRoundedRect(col, nx, 58, 240, 268, 8);
    col.fill();
    col.strokeStyle = '#334155';
    col.lineWidth = 3;
    col.stroke();
    col.fillStyle = 'rgba(226, 232, 240, 0.72)';
    col.font = 'bold 22px monospace';
    col.fillText('3D NAND', nx + 54, 168);
    col.font = '16px monospace';
    col.fillStyle = 'rgba(148, 163, 184, 0.8)';
    col.fillText(formFactor, nx + 58, 204);
    bmp.fillStyle = '#DCDCDC';
    drawRoundedRect(bmp, nx, 58, 240, 268, 8);
    bmp.fill();
    rgh.fillStyle = '#A0A0A0';
    drawRoundedRect(rgh, nx, 58, 240, 268, 8);
    rgh.fill();
  }

  // Semicircle mounting screw pad (right edge)
  col.fillStyle = '#C99E49';
  col.beginPath();
  col.arc(w - 18, h / 2, 42, Math.PI * 0.5, Math.PI * 1.5);
  col.fill();
  met.fillStyle = '#EAEAEA';
  met.beginPath();
  met.arc(w - 18, h / 2, 42, Math.PI * 0.5, Math.PI * 1.5);
  met.fill();

  const map = makeTex(cCol, true);
  const bumpMap = makeTex(cBmp, false);
  const roughnessMap = makeTex(cRgh, false);
  const metalnessMap = makeTex(cMet, false);
  return {
    map,
    bumpMap,
    roughnessMap,
    metalnessMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
      metalnessMap.dispose();
    },
  };
}

/**
 * Paired PBR set for a realistic matte-black segmented 3-cell Li-Polymer battery pack
 * with honest educational labeling (no counterfeit OEM trademarks).
 */
export function createBatteryPbrSet(capacityLabel: string): PbrTextureSet {
  const w = 1024;
  const h = 384;
  const [cCol, col] = makeCanvas(w, h);
  const [cBmp, bmp] = makeCanvas(w, h);
  const [cRgh, rgh] = makeCanvas(w, h);
  const [cMet, met] = makeCanvas(w, h);

  col.fillStyle = '#181B22';
  col.fillRect(0, 0, w, h);
  bmp.fillStyle = '#808080';
  bmp.fillRect(0, 0, w, h);
  rgh.fillStyle = '#8E8E8E'; // satin matte foil/shrink wrap
  rgh.fillRect(0, 0, w, h);
  met.fillStyle = '#242424';
  met.fillRect(0, 0, w, h);

  // Subtle 3-cell pouch grooves
  for (const x of [342, 682]) {
    col.fillStyle = '#0D1015';
    col.fillRect(x - 10, 0, 20, h);
    col.fillStyle = '#292F3B';
    col.fillRect(x - 14, 0, 4, h);
    col.fillRect(x + 10, 0, 4, h);

    bmp.fillStyle = '#222222';
    bmp.fillRect(x - 10, 0, 20, h);
    rgh.fillStyle = '#626262';
    rgh.fillRect(x - 14, 0, 4, h);
    rgh.fillRect(x + 10, 0, 4, h);
  }

  // Tape seam borders
  col.strokeStyle = 'rgba(255,255,255,0.06)';
  col.lineWidth = 6;
  col.strokeRect(14, 14, w - 28, h - 28);

  // Clean technical spec & ESD caution silkscreen (neutral educational label, clipped cleanly before CAUTION box)
  col.fillStyle = 'rgba(226, 232, 240, 0.9)';
  col.font = 'bold 30px monospace';
  col.fillText(capacityLabel, 64, 118, 636);
  col.font = '600 18px monospace';
  col.fillStyle = 'rgba(182, 194, 210, 0.82)';
  col.fillText('RECHARGEABLE Li-POLYMER BATTERY PACK', 64, 158, 636);
  col.font = '15px monospace';
  col.fillStyle = 'rgba(148, 163, 184, 0.78)';
  col.fillText('EDUCATIONAL 3D VISUALIZATION · NOT AN OEM PART LABEL', 64, 198, 636);

  // Safety strip on right cell
  col.strokeStyle = 'rgba(245, 158, 11, 0.78)';
  col.lineWidth = 3;
  drawRoundedRect(col, 728, 78, 248, 186, 10);
  col.stroke();
  col.fillStyle = '#F59E0B';
  col.font = 'bold 20px monospace';
  col.fillText('CAUTION', 754, 118);
  col.fillStyle = 'rgba(226, 232, 240, 0.76)';
  col.font = '15px monospace';
  col.fillText('Disconnect JBAT1', 754, 156);
  col.fillText('or enable Service', 754, 182);
  col.fillText('Mode before any', 754, 208);
  col.fillText('internal service.', 754, 234);

  const map = makeTex(cCol, true);
  const bumpMap = makeTex(cBmp, false);
  const roughnessMap = makeTex(cRgh, false);
  const metalnessMap = makeTex(cMet, false);
  return {
    map,
    bumpMap,
    roughnessMap,
    metalnessMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
      metalnessMap.dispose();
    },
  };
}

/**
 * Paired PBR set for M.2 2230 Wi-Fi 6E card with metallic EMI shield can & E-key gold pins.
 */
export function createWifiCardPbrSet(): PbrTextureSet {
  const w = 512;
  const h = 512;
  const [cCol, col] = makeCanvas(w, h);
  const [cBmp, bmp] = makeCanvas(w, h);
  const [cRgh, rgh] = makeCanvas(w, h);
  const [cMet, met] = makeCanvas(w, h);

  col.fillStyle = '#0F4B43';
  col.fillRect(0, 0, w, h);
  bmp.fillStyle = '#555555';
  bmp.fillRect(0, 0, w, h);
  rgh.fillStyle = '#808080';
  rgh.fillRect(0, 0, w, h);
  met.fillStyle = '#181818';
  met.fillRect(0, 0, w, h);

  // RF EMI Shield Can
  col.fillStyle = '#B8C1CE';
  drawRoundedRect(col, 64, 96, 384, 286, 12);
  col.fill();
  col.fillStyle = '#1E293B';
  col.font = 'bold 28px monospace';
  col.fillText('Wi-Fi 6E', 162, 224);
  col.font = '18px monospace';
  col.fillText('M.2 2230 · E-KEY', 152, 260);
  bmp.fillStyle = '#EDEDED';
  drawRoundedRect(bmp, 64, 96, 384, 286, 12);
  bmp.fill();
  met.fillStyle = '#EBEBEB';
  drawRoundedRect(met, 64, 96, 384, 286, 12);
  met.fill();
  rgh.fillStyle = '#3D3D3D';
  drawRoundedRect(rgh, 64, 96, 384, 286, 12);
  rgh.fill();

  // MAIN / AUX coax snap pad labels
  col.fillStyle = '#F8FAFC';
  col.font = 'bold 18px monospace';
  col.fillText('AUX(1)', 82, 66);
  col.fillText('MAIN(2)', 336, 66);
  for (const px of [120, 392]) {
    col.fillStyle = '#D9AE4E';
    col.beginPath();
    col.arc(px, 38, 16, 0, Math.PI * 2);
    col.fill();
    met.fillStyle = '#FFFFFF';
    met.beginPath();
    met.arc(px, 38, 16, 0, Math.PI * 2);
    met.fill();
  }

  // Gold E-key bottom pins
  for (let x = 44; x < w - 44; x += 18) {
    if (x > 210 && x < 248) continue;
    col.fillStyle = '#E0B44A';
    col.fillRect(x, h - 72, 11, 66);
    met.fillStyle = '#FAFAFA';
    met.fillRect(x, h - 72, 11, 66);
    rgh.fillStyle = '#2B2B2B';
    rgh.fillRect(x, h - 72, 11, 66);
  }

  const map = makeTex(cCol, true);
  const bumpMap = makeTex(cBmp, false);
  const roughnessMap = makeTex(cRgh, false);
  const metalnessMap = makeTex(cMet, false);
  return {
    map,
    bumpMap,
    roughnessMap,
    metalnessMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
      metalnessMap.dispose();
    },
  };
}

/**
 * Keyboard & glass touchpad deck texture for laptop top C-cover.
 */
export function createKeyboardDeckPbrSet(): PbrTextureSet {
  const w = 1024;
  const h = 680;
  const [cCol, col] = makeCanvas(w, h);
  const [cBmp, bmp] = makeCanvas(w, h);
  const [cRgh, rgh] = makeCanvas(w, h);
  const [cMet, met] = makeCanvas(w, h);

  // Palmrest anodized metallic dark finish
  col.fillStyle = '#202631';
  col.fillRect(0, 0, w, h);
  bmp.fillStyle = '#808080';
  bmp.fillRect(0, 0, w, h);
  rgh.fillStyle = '#686868';
  rgh.fillRect(0, 0, w, h);
  met.fillStyle = '#A0A0A0';
  met.fillRect(0, 0, w, h);

  // Recessed keyboard well
  col.fillStyle = '#11151D';
  drawRoundedRect(col, 92, 62, 840, 326, 10);
  col.fill();
  bmp.fillStyle = '#383838';
  drawRoundedRect(bmp, 92, 62, 840, 326, 10);
  bmp.fill();
  met.fillStyle = '#202020';
  drawRoundedRect(met, 92, 62, 840, 326, 10);
  met.fill();

  // Key rows
  const drawRow = (y: number, kh: number, cols: number[], gap = 8) => {
    const startX = 110;
    const totalGap = gap * (cols.length - 1);
    const totalUnits = cols.reduce((a, b) => a + b, 0);
    const unitW = (804 - totalGap) / totalUnits;
    let cx = startX;
    for (const u of cols) {
      const kw = u * unitW;
      col.fillStyle = '#1C222D';
      drawRoundedRect(col, cx, y, kw, kh, 5);
      col.fill();
      col.strokeStyle = 'rgba(255,255,255,0.08)';
      col.lineWidth = 1.5;
      col.stroke();

      bmp.fillStyle = '#C8C8C8';
      drawRoundedRect(bmp, cx, y, kw, kh, 5);
      bmp.fill();
      rgh.fillStyle = '#8E8E8E';
      drawRoundedRect(rgh, cx, y, kw, kh, 5);
      rgh.fill();

      cx += kw + gap;
    }
  };

  drawRow(76, 26, Array(15).fill(1), 6);
  drawRow(112, 46, [...Array(13).fill(1), 1.6]);
  drawRow(166, 46, [1.4, ...Array(12).fill(1), 1.2]);
  drawRow(220, 46, [1.7, ...Array(11).fill(1), 1.9]);
  drawRow(274, 46, [2.1, ...Array(10).fill(1), 2.5]);
  drawRow(328, 44, [1.2, 1.1, 1.1, 5.2, 1.1, 1.1, 1.1, 1.1]);

  // Brushed glass touchpad
  col.fillStyle = '#181E29';
  drawRoundedRect(col, 352, 428, 320, 206, 12);
  col.fill();
  col.strokeStyle = 'rgba(148, 163, 184, 0.34)';
  col.lineWidth = 2.5;
  col.stroke();
  rgh.fillStyle = '#363636'; // smoother glass
  drawRoundedRect(rgh, 352, 428, 320, 206, 12);
  rgh.fill();
  bmp.fillStyle = '#6A6A6A';
  drawRoundedRect(bmp, 352, 428, 320, 206, 12);
  bmp.fill();

  const map = makeTex(cCol, true);
  const bumpMap = makeTex(cBmp, false);
  const roughnessMap = makeTex(cRgh, false);
  const metalnessMap = makeTex(cMet, false);
  return {
    map,
    bumpMap,
    roughnessMap,
    metalnessMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
      metalnessMap.dispose();
    },
  };
}

/**
 * Perforated intake grille & brushed bottom cover texture for laptop D-cover.
 */
export function createVentPerforationMap(fanCount: 0 | 1 | 2): THREE.CanvasTexture {
  const w = 1024;
  const h = 680;
  const [canvas, ctx] = makeCanvas(w, h);

  ctx.fillStyle = '#252C38';
  ctx.fillRect(0, 0, w, h);

  // Subtle horizontal brushed streaks
  for (let y = 0; y < h; y += 2) {
    ctx.fillStyle = y % 4 === 0 ? 'rgba(255,255,255,0.015)' : 'rgba(0,0,0,0.015)';
    ctx.fillRect(0, y, w, 1);
  }

  // Rubber foot strips
  ctx.fillStyle = '#11141B';
  drawRoundedRect(ctx, 90, 56, 844, 24, 12);
  ctx.fill();
  drawRoundedRect(ctx, 130, h - 72, 260, 20, 10);
  ctx.fill();
  drawRoundedRect(ctx, w - 390, h - 72, 260, 20, 10);
  ctx.fill();

  // Intake perforation slots (matches fan positions)
  const drawVentBand = (x0: number, x1: number) => {
    ctx.fillStyle = '#090C12';
    for (let x = x0; x < x1; x += 14) {
      for (let y = 132; y < 276; y += 16) {
        drawRoundedRect(ctx, x, y, 7, 10, 3);
        ctx.fill();
      }
    }
  };
  if (fanCount === 1) {
    drawVentBand(168, 520);
  } else if (fanCount === 2) {
    drawVentBand(126, 440);
    drawVentBand(584, 898);
  }

  // Subtle seam border
  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 4;
  drawRoundedRect(ctx, 12, 12, w - 24, h - 24, 24);
  ctx.stroke();

  return makeTex(canvas, true);
}
