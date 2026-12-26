import { useEffect, useRef, useState, type MutableRefObject } from 'react';
import * as THREE from 'three';
import { pointerEngine } from '../../lib/pointerEngine.js';
import { isWebGLAvailable } from '../../lib/webgl.js';
import { useAppStore, type PortraitColorPresetId } from '../../store/useAppStore.js';

interface True3DPortraitProps {
  scrollProgressRef: MutableRefObject<number>;
  colorPreset?: PortraitColorPresetId;
  size?: 'md' | 'lg' | 'editorial';
}

interface PalettePair {
  primary: string;
  secondary: string;
  highlight: string;
  darkInk: boolean;
}

function getThemePalette(preset: PortraitColorPresetId, isLight: boolean): PalettePair {
  if (isLight) {
    switch (preset) {
      case 'crimson':
        return { primary: '#BE123C', secondary: '#E11D48', highlight: '#4C0519', darkInk: true };
      case 'ice-white':
        return { primary: '#334155', secondary: '#0284C7', highlight: '#0F172A', darkInk: true };
      case 'emerald':
        return { primary: '#047857', secondary: '#059669', highlight: '#022C22', darkInk: true };
      case 'monochrome':
        return { primary: '#1E293B', secondary: '#475569', highlight: '#020617', darkInk: true };
      default:
        return { primary: '#1D4ED8', secondary: '#0284C7', highlight: '#0F172A', darkInk: true };
    }
  }
  switch (preset) {
    case 'crimson':
      return { primary: '#E11D48', secondary: '#FB7185', highlight: '#FFF1F2', darkInk: false };
    case 'ice-white':
      return { primary: '#CBD5E1', secondary: '#93C5FD', highlight: '#FFFFFF', darkInk: false };
    case 'emerald':
      return { primary: '#10B981', secondary: '#34D399', highlight: '#ECFDF5', darkInk: false };
    case 'monochrome':
      return { primary: '#94A3B8', secondary: '#E2E8F0', highlight: '#FFFFFF', darkInk: false };
    default:
      return { primary: '#377DFF', secondary: '#38BDF8', highlight: '#F8FAFC', darkInk: false };
  }
}

/**
 * Scroll-driven high-density organic 3D point cloud (adaptive density).
 * - ZERO timer loop: scrollProgress (uProgress ∈ [0, 1]) is the sole animation controller.
 * - Reverses identically when scrolling upward and freezes cleanly when stopped.
 */
const POINTS_VERT = /* glsl */ `
  attribute float aLum;
  attribute float aEdge;
  attribute float aMask;
  attribute float aBaseZ;

  uniform float uPixelRatio;
  uniform float uPointSize;
  uniform float uProgress;
  uniform float uDepthGain;
  uniform float uScanY;
  uniform float uScanActive;
  uniform vec2 uPointerLocal;
  uniform float uEcoBoost;

  varying float vLum;
  varying float vEdge;
  varying float vMask;
  varying float vY;
  varying float vScanHit;
  varying float vScanned;
  varying float vPointerGlow;

  void main() {
    vec3 pos = position;
    // Depth relief smoothly expands strictly from scroll progress
    pos.z = aBaseZ * uDepthGain;

    // Independent subtle pointer proximity illumination
    float pDist = length(pos.xy - uPointerLocal);
    float pGlow = (1.0 - smoothstep(0.0, 0.42, pDist));
    pos.z += pGlow * 0.022;

    // Thin, elegant geometry-bound horizontal scan wave driven strictly by scroll progress
    float dy = pos.y - uScanY;
    float scanHit = exp(-(dy * dy) / (2.0 * 0.024 * 0.024)) * uScanActive;
    // Soft localized scatter directly along scanned contours
    float scatter = exp(-(dy * dy) / (2.0 * 0.085 * 0.085)) * uScanActive * 0.35;
    pos.z += scanHit * 0.014;

    // Scanned mask: 1.0 above the descending scan beam (transformed), 0.0 below it
    float scanned = smoothstep(uScanY - 0.015, uScanY + 0.035, pos.y);
    // Keep fully revealed smoothly as progress completes (0.65..1.0)
    float fullMix = smoothstep(0.62, 0.80, uProgress);
    vScanned = mix(scanned * step(0.16, uProgress), 1.0, fullMix);

    vLum = aLum;
    vEdge = aEdge;
    vMask = aMask;
    vY = pos.y;
    vScanHit = clamp(scanHit + scatter, 0.0, 1.0);
    vPointerGlow = pGlow;

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    // Fine particle sizing — crisp, high-density, depth- & luminance-aware
    float detailBoost = clamp(aLum * 0.65 + aEdge * 0.72, 0.12, 1.25);
    float shoulderFade = smoothstep(-0.98, -0.44, pos.y);
    float stageScale = mix(0.76, 1.08, smoothstep(0.0, 0.72, uProgress));
    float sz = uPointSize * mix(0.58, 1.32, detailBoost) * (0.55 + shoulderFade * 0.45) * stageScale;
    sz *= (1.0 + scanHit * 0.62 + pGlow * 0.22 + uEcoBoost * 0.12);
    gl_PointSize = clamp(sz * uPixelRatio * (3.55 / max(1.1, -mvPos.z)), 0.9, 4.6);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const POINTS_FRAG = /* glsl */ `
  precision highp float;
  uniform vec3 uPrimary;
  uniform vec3 uSecondary;
  uniform vec3 uHighlight;
  uniform float uProgress;
  uniform float uDarkInk;
  uniform float uEcoBoost;

  varying float vLum;
  varying float vEdge;
  varying float vMask;
  varying float vY;
  varying float vScanHit;
  varying float vScanned;
  varying float vPointerGlow;

  void main() {
    vec2 c = gl_PointCoord - vec2(0.5);
    float r = length(c);
    if (r > 0.5) discard;
    float disc = (1.0 - smoothstep(0.18, 0.5, r));

    // Stage-mapped opacity strictly from scroll progress:
    // 0.00-0.15: subtle digital silhouette
    // 0.15-0.35: facial details emerge
    // 0.35-0.65: scan sweeps points -> triangulated wireframe
    // 0.65-0.85: reconstructed portrait reaches crisp peak clarity
    // 0.85-1.00: calm transition settle
    // Visible delicate particle silhouette immediately at 0% (never blank on arrival!)
    float silhouetteIn = mix(0.58, 1.0, smoothstep(0.0, 0.16, uProgress));
    float detailIn = smoothstep(0.10, 0.40, uProgress);
    float baseFeature = clamp(vLum * 0.76 + vEdge * 0.82, 0.08, 1.0);
    float silhouetteAlpha = mix(0.36, 0.78, vEdge * 0.7 + vLum * 0.3) * silhouetteIn;
    float fullAlpha = mix(0.18, 0.68, baseFeature);
    float stageAlpha = mix(silhouetteAlpha, fullAlpha, detailIn);

    // Fade scanned points to reveal the wireframe underneath.
    float wireframeClear = mix(1.0, 0.22, vScanned * smoothstep(0.18, 0.34, uProgress));

    // Gentle settle at 0.85-1.00 toward next section
    float exitSettle = mix(1.0, 0.86, smoothstep(0.86, 1.0, uProgress));
    float lowerDissolve = smoothstep(-0.98, -0.38, vY);

    float alpha = disc * vMask * lowerDissolve * stageAlpha * wireframeClear * exitSettle;
    alpha = max(alpha, disc * vMask * lowerDissolve * vScanHit * 0.95);
    if (uDarkInk > 0.5) alpha *= 0.92;
    if (alpha < 0.015) discard;

    vec3 col = mix(uPrimary, uSecondary, smoothstep(0.22, 0.86, vLum + vEdge * 0.40));
    col = mix(col, uHighlight, clamp(vEdge * 0.24 * detailIn + vScanHit * 0.92 + vPointerGlow * 0.30, 0.0, 1.0));
    if (uDarkInk < 0.5) {
      col *= (1.0 + uEcoBoost * 0.16);
    }

    gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
    #include <colorspace_fragment>
  }
`;

/**
 * Depth-aware triangulated geometric wireframe (ZERO rectangular grid!).
 * Edges are pruned across depth discontinuities and fade strictly by scroll progress.
 */
const WIRE_VERT = /* glsl */ `
  attribute float aMask;
  attribute float aEdge;
  attribute float aBaseZ;

  uniform float uDepthGain;
  uniform float uScanY;
  uniform float uScanActive;
  uniform vec2 uPointerLocal;

  varying float vY;
  varying float vMask;
  varying float vEdge;
  varying float vScanHit;
  varying float vScanned;
  varying float vPointerGlow;

  void main() {
    vec3 pos = position;
    pos.z = aBaseZ * uDepthGain + 0.01;

    float pDist = length(pos.xy - uPointerLocal);
    float pGlow = (1.0 - smoothstep(0.0, 0.44, pDist));
    pos.z += pGlow * 0.016;

    float dy = pos.y - uScanY;
    float scanHit = exp(-(dy * dy) / (2.0 * 0.03 * 0.03)) * uScanActive;
    vScanHit = scanHit;
    vScanned = smoothstep(uScanY - 0.02, uScanY + 0.04, pos.y);
    vY = pos.y;
    vMask = aMask;
    vEdge = aEdge;
    vPointerGlow = pGlow;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const WIRE_FRAG = /* glsl */ `
  precision highp float;
  uniform vec3 uPrimary;
  uniform vec3 uSecondary;
  uniform vec3 uHighlight;
  uniform float uProgress;
  uniform float uEcoBoost;

  varying float vY;
  varying float vMask;
  varying float vEdge;
  varying float vScanHit;
  varying float vScanned;
  varying float vPointerGlow;

  void main() {
    // Wireframe emerges ONLY as the scroll-driven scan wave sweeps across facial contours!
    float enter = smoothstep(0.18, 0.34, uProgress);
    float scanReveal = vScanned * enter;
    // Settle elegantly into fine structural contour lines after 0.65 (never loud cage!)
    float settled = mix(0.76, 0.60, smoothstep(0.68, 0.90, uProgress));
    // Strongest along real facial contour edges (glasses, nose, brow, jaw, neck)
    float contourWeight = mix(0.48, 1.0, vEdge);
    float vis = max(scanReveal * settled * contourWeight, vScanHit * 0.95);

    float lowerDissolve = smoothstep(-0.96, -0.36, vY);
    float alpha = vMask * lowerDissolve * vis * (0.82 + vPointerGlow * 0.25 + uEcoBoost * 0.14);
    if (alpha < 0.012) discard;

    vec3 col = mix(uPrimary, uSecondary, 0.45 + vEdge * 0.4 + vPointerGlow * 0.22);
    col = mix(col, uHighlight, clamp(vScanHit * 0.92, 0.0, 1.0));
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
    #include <colorspace_fragment>
  }
`;

export function True3DPortrait({
  scrollProgressRef,
  colorPreset,
  size = 'editorial',
}: True3DPortraitProps) {
  const photoRef = useRef<HTMLImageElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'fallback'>('loading');
  const [inView, setInView] = useState(true);

  const { reducedMotion, classicMode, qualityPreset, theme, portraitColorPreset, ecoVisualState } =
    useAppStore();
  const activePreset = colorPreset || portraitColorPreset || 'electric-blue';
  const isLight = theme === 'light';

  const presetRef = useRef(activePreset);
  const lightRef = useRef(isLight);
  const ecoStateRef = useRef(ecoVisualState);
  const inViewRef = useRef(inView);

  useEffect(() => {
    presetRef.current = activePreset;
  }, [activePreset]);
  useEffect(() => {
    lightRef.current = isLight;
  }, [isLight]);
  useEffect(() => {
    ecoStateRef.current = ecoVisualState;
  }, [ecoVisualState]);
  useEffect(() => {
    inViewRef.current = inView;
  }, [inView]);

  const baseUrl = import.meta.env.BASE_URL;
  const sourceUrl = `${baseUrl}images/portrait/emad-source.jpg`;
  const depthUrl = `${baseUrl}images/portrait/emad-depth.png`;
  const maskUrl = `${baseUrl}images/portrait/emad-mask.png`;


  useEffect(() => {
    const el = hostRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { rootMargin: '200px' },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    if (classicMode || reducedMotion) return;
    if (!isWebGLAvailable()) {
      setStatus('fallback');
      return;
    }

    const canvas = canvasRef.current;
    const host = hostRef.current;
    const photo = photoRef.current;
    if (!canvas || !host || !photo) return;
    setStatus('loading');

    let disposed = false;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: qualityPreset !== 'low',
        powerPreference: 'high-performance',
      });
    } catch {
      setStatus('fallback');
      return;
    }

    const restorePhoto = () => setStatus('fallback');
    canvas.addEventListener('webglcontextlost', restorePhoto);

    const dpr = Math.min(window.devicePixelRatio || 1, qualityPreset === 'low' ? 1.25 : 2);
    const initW = Math.max(host.clientWidth, 260);
    const initH = Math.max(host.clientHeight, 260);
    renderer.setPixelRatio(dpr);
    renderer.setSize(initW, initH, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, initW / initH, 0.1, 20);
    camera.position.set(0, 0.04, 3.72);

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    const disposables: Array<{ dispose: () => void }> = [];
    let unsubPointer: (() => void) | null = null;
    let resizeHandler: (() => void) | null = null;

    const loadImg = (src: string) =>
      new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = src;
      });

    Promise.all([loadImg(sourceUrl), loadImg(depthUrl), loadImg(maskUrl)])
      .then(([srcImg, depthImg, maskImg]) => {
        if (disposed) return;

        // Full 512x512 sampling resolution for crisp glasses rims, eyes, nose, lips & beard
        const S = 512;
        const off = document.createElement('canvas');
        off.width = S;
        off.height = S;
        const ctx = off.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          setStatus('fallback');
          return;
        }

        ctx.drawImage(srcImg, 0, 0, S, S);
        const rgbData = ctx.getImageData(0, 0, S, S).data;

        ctx.clearRect(0, 0, S, S);
        ctx.drawImage(depthImg, 0, 0, S, S);
        const depthData = ctx.getImageData(0, 0, S, S).data;

        ctx.clearRect(0, 0, S, S);
        ctx.drawImage(maskImg, 0, 0, S, S);
        const maskData = ctx.getImageData(0, 0, S, S).data;

        const lumGrid = new Float32Array(S * S);
        for (let i = 0; i < S * S; i++) {
          const p = i * 4;
          lumGrid[i] = (0.299 * rgbData[p] + 0.587 * rgbData[p + 1] + 0.114 * rgbData[p + 2]) / 255;
        }

        // Sobel gradient magnitudes & directions for feature-attracted triangulated wireframe
        const edgeGrid = new Float32Array(S * S);
        const gxGrid = new Float32Array(S * S);
        const gyGrid = new Float32Array(S * S);
        for (let y = 1; y < S - 1; y++) {
          for (let x = 1; x < S - 1; x++) {
            const gx =
              -lumGrid[(y - 1) * S + (x - 1)] +
              lumGrid[(y - 1) * S + (x + 1)] -
              2 * lumGrid[y * S + (x - 1)] +
              2 * lumGrid[y * S + (x + 1)] -
              lumGrid[(y + 1) * S + (x - 1)] +
              lumGrid[(y + 1) * S + (x + 1)];
            const gy =
              -lumGrid[(y - 1) * S + (x - 1)] -
              2 * lumGrid[(y - 1) * S + x] -
              lumGrid[(y - 1) * S + (x + 1)] +
              lumGrid[(y + 1) * S + (x - 1)] +
              2 * lumGrid[(y + 1) * S + x] +
              lumGrid[(y + 1) * S + (x + 1)];
            const i = y * S + x;
            gxGrid[i] = gx;
            gyGrid[i] = gy;
            edgeGrid[i] = Math.min(1, Math.hypot(gx, gy) * 1.65);
          }
        }

        const hash = (a: number, b: number) => {
          const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453123;
          return s - Math.floor(s);
        };

        const isMobile = window.innerWidth < 768 || qualityPreset === 'low';
        // Use wider sample spacing to keep individual points distinct.
        const ptGrid = isMobile ? 125 : 190;
        const planeW = 2.04;
        const planeH = 2.04;
        const depthScale = 0.72;
        const cellStep = 1 / (ptGrid - 1);

        const sampleUV = (uRaw: number, vRaw: number) => {
          const u = Math.min(0.999, Math.max(0, uRaw));
          const v = Math.min(0.999, Math.max(0, vRaw));
          const px = Math.min(S - 1, Math.floor(u * (S - 1)));
          const py = Math.min(S - 1, Math.floor(v * (S - 1)));
          const idx = py * S + px;
          const m = maskData[idx * 4] / 255;
          const d = depthData[idx * 4] / 255;
          const rawL = lumGrid[idx];
          const lum = Math.min(1, Math.max(0, (rawL - 0.06) / 0.88));
          const isDarkFeature = rawL < 0.19 && v < 0.56;
          const edge = Math.min(1, edgeGrid[idx] + (isDarkFeature ? 0.36 : 0));
          return {
            x: (u - 0.5) * planeW,
            y: (0.5 - v) * planeH,
            z: (d - 0.35) * depthScale,
            m,
            lum,
            edge,
            gx: gxGrid[idx],
            gy: gyGrid[idx],
          };
        };

        // 1. HIGH-DENSITY ORGANIC FINE POINT CLOUD (zero rectangular dot grid!)
        const pPos: number[] = [];
        const pBaseZ: number[] = [];
        const pLum: number[] = [];
        const pEdge: number[] = [];
        const pMask: number[] = [];

        for (let gy = 0; gy < ptGrid; gy++) {
          for (let gx = 0; gx < ptGrid; gx++) {
            const jx = (hash(gx, gy) - 0.5) * cellStep * 0.32;
            const jy = (hash(gx + 53, gy + 97) - 0.5) * cellStep * 0.32;
            const u = gx * cellStep + jx;
            const v = gy * cellStep + jy;
            const s = sampleUV(u, v);
            if (s.m < 0.05) continue;
            pPos.push(s.x, s.y, s.z);
            pBaseZ.push(s.z);
            pLum.push(s.lum);
            pEdge.push(s.edge);
            pMask.push(s.m);
          }
        }

        const initPal = getThemePalette(presetRef.current, lightRef.current);
        const initProg = Math.min(1, Math.max(0, scrollProgressRef.current));

        const ptGeom = new THREE.BufferGeometry();
        ptGeom.setAttribute('position', new THREE.Float32BufferAttribute(pPos, 3));
        ptGeom.setAttribute('aBaseZ', new THREE.Float32BufferAttribute(pBaseZ, 1));
        ptGeom.setAttribute('aLum', new THREE.Float32BufferAttribute(pLum, 1));
        ptGeom.setAttribute('aEdge', new THREE.Float32BufferAttribute(pEdge, 1));
        ptGeom.setAttribute('aMask', new THREE.Float32BufferAttribute(pMask, 1));

        const ptMat = new THREE.ShaderMaterial({
          vertexShader: POINTS_VERT,
          fragmentShader: POINTS_FRAG,
          transparent: true,
          depthWrite: false,
          blending: THREE.NormalBlending,
          uniforms: {
            uPixelRatio: { value: dpr },
            uPointSize: { value: isMobile ? 1.45 : 1.35 },
            uProgress: { value: initProg },
            uDepthGain: { value: 0.45 + initProg * 0.55 },
            uScanY: { value: 0.96 },
            uScanActive: { value: 0 },
            uPointerLocal: { value: new THREE.Vector2(0, 0) },
            uEcoBoost: { value: 0 },
            uDarkInk: { value: initPal.darkInk ? 1 : 0 },
            uPrimary: { value: new THREE.Color(initPal.primary) },
            uSecondary: { value: new THREE.Color(initPal.secondary) },
            uHighlight: { value: new THREE.Color(initPal.highlight) },
          },
        });
        rootGroup.add(new THREE.Points(ptGeom, ptMat));
        disposables.push(ptGeom, ptMat);

        // 2. FEATURE-ATTRACTED TRIANGULATED 3D WIREFRAME (with depth-discontinuity pruning!)
        const wGrid = isMobile ? 25 : 38;
        const wStep = 1 / (wGrid - 1);
        const verts: Array<ReturnType<typeof sampleUV> | null> = new Array(wGrid * wGrid).fill(null);

        for (let gy = 0; gy < wGrid; gy++) {
          for (let gx = 0; gx < wGrid; gx++) {
            let u = gx * wStep;
            let v = gy * wStep;
            // Subtle organic offset + attraction toward nearby Sobel facial contours
            const base = sampleUV(u, v);
            if (base.m < 0.2) continue;
            const jx = (hash(gx * 3 + 11, gy * 3 + 17) - 0.5) * wStep * 0.34;
            const jy = (hash(gx * 3 + 29, gy * 3 + 41) - 0.5) * wStep * 0.34;
            // Pull slightly toward strong contour ridges (glasses rims, nose, jaw, brow)
            const pull = wStep * 0.22;
            const mag = Math.hypot(base.gx, base.gy) + 1e-4;
            const pu = (base.gx / mag) * pull * base.edge;
            const pv = (base.gy / mag) * pull * base.edge;
            const displaced = sampleUV(u + jx + pu, v + jy + pv);
            if (displaced.m >= 0.2) {
              verts[gy * wGrid + gx] = displaced;
            }
          }
        }

        const wPos: number[] = [];
        const wBaseZ: number[] = [];
        const wMask: number[] = [];
        const wEdge: number[] = [];
        const maxJumpZ = 0.068;

        const pushEdge = (iA: number, iB: number) => {
          const a = verts[iA];
          const b = verts[iB];
          if (!a || !b) return;
          if (Math.abs(a.z - b.z) > maxJumpZ) return;
          wPos.push(a.x, a.y, a.z, b.x, b.y, b.z);
          wBaseZ.push(a.z, b.z);
          wMask.push(a.m, b.m);
          wEdge.push(a.edge, b.edge);
        };

        for (let gy = 0; gy < wGrid - 1; gy++) {
          for (let gx = 0; gx < wGrid - 1; gx++) {
            const tl = gy * wGrid + gx;
            const tr = tl + 1;
            const bl = (gy + 1) * wGrid + gx;
            const br = bl + 1;
            pushEdge(tl, tr);
            pushEdge(tl, bl);
            // Alternating triangulation diagonal avoids rigid grid appearance
            if ((gx + gy) % 2 === 0) {
              pushEdge(tl, br);
            } else {
              pushEdge(tr, bl);
            }
          }
        }

        const wireGeom = new THREE.BufferGeometry();
        wireGeom.setAttribute('position', new THREE.Float32BufferAttribute(wPos, 3));
        wireGeom.setAttribute('aBaseZ', new THREE.Float32BufferAttribute(wBaseZ, 1));
        wireGeom.setAttribute('aMask', new THREE.Float32BufferAttribute(wMask, 1));
        wireGeom.setAttribute('aEdge', new THREE.Float32BufferAttribute(wEdge, 1));

        const wireMat = new THREE.ShaderMaterial({
          vertexShader: WIRE_VERT,
          fragmentShader: WIRE_FRAG,
          transparent: true,
          depthWrite: false,
          blending: THREE.NormalBlending,
          uniforms: {
            uDepthGain: { value: 0.45 + initProg * 0.55 },
            uScanY: { value: 0.96 },
            uScanActive: { value: 0 },
            uProgress: { value: initProg },
            uPointerLocal: { value: new THREE.Vector2(0, 0) },
            uEcoBoost: { value: 0 },
            uPrimary: { value: new THREE.Color(initPal.primary) },
            uSecondary: { value: new THREE.Color(initPal.secondary) },
            uHighlight: { value: new THREE.Color(initPal.highlight) },
          },
        });
        rootGroup.add(new THREE.LineSegments(wireGeom, wireMat));
        disposables.push(wireGeom, wireMat);



        resizeHandler = () => {
          if (!host || disposed) return;
          const w = Math.max(host.clientWidth, 1);
          const h = Math.max(host.clientHeight, 1);
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h, false);
        };
        window.addEventListener('resize', resizeHandler, { passive: true });

        // Initialize directly from current scroll position (no unexpected jump/reset!)
        let smoothProg = initProg;
        let rotX = 0;
        let rotY = 0;
        let camX = 0;
        let camY = 0;
        let lastFrameTs = performance.now();
        let hasRendered = false;

        unsubPointer = pointerEngine.subscribe((snap) => {
          if (disposed) return;
          const now = performance.now();
          const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTs) / 1000));
          lastFrameTs = now;

          // Scroll progress is the SOLE source of truth for the transformation!
          const targetProg = Math.min(1, Math.max(0, scrollProgressRef.current));
          const progDamp = 1 - Math.exp(-12 * dt);
          smoothProg += (targetProg - smoothProg) * progDamp;

          // Stage mapping strictly derived from smoothProg ∈ [0, 1]
          const depthGain = 0.45 + 0.55 * Math.min(1, Math.max(0, (smoothProg - 0.08) / 0.55));
          // Scan beam enters crown at 0.16, sweeps smoothly across head/face/shoulders from 0.22..0.68
          const scanT = Math.min(1, Math.max(0, (smoothProg - 0.18) / 0.50));
          const scanY = THREE.MathUtils.lerp(0.96, -0.84, scanT);
          const scanIn = THREE.MathUtils.smoothstep(smoothProg, 0.15, 0.22);
          const scanOut = 1.0 - THREE.MathUtils.smoothstep(smoothProg, 0.66, 0.78);
          const scanActive = scanIn * scanOut;

          // Subtle camera push-in tied to scroll progress
          const camZ = THREE.MathUtils.lerp(3.72, 3.46, Math.min(1, Math.max(0, (smoothProg - 0.2) / 0.65)));

          // Completely independent subtle mouse interaction (never interrupts or resets scroll!)
          const targetYaw = snap.insideViewport ? snap.sx * 0.21 : 0; // ±12 deg
          const targetPitch = snap.insideViewport ? -snap.sy * 0.14 : 0; // ±8 deg
          const mDamp = 1 - Math.exp(-6.5 * dt);
          rotY += (targetYaw - rotY) * mDamp;
          rotX += (targetPitch - rotX) * mDamp;
          camX += ((snap.insideViewport ? snap.sx * 0.11 : 0) - camX) * mDamp;
          camY += ((snap.insideViewport ? snap.sy * 0.075 : 0) - camY) * mDamp;

          rootGroup.rotation.y = rotY;
          rootGroup.rotation.x = rotX;
          camera.position.set(camX, 0.04 + camY, camZ);
          camera.lookAt(0, 0.03, 0);

          const eco = ecoStateRef.current;
          const ecoBoost =
            eco === 'speaking' ? 0.9 : eco === 'listening' ? 0.65 : eco === 'processing' ? 0.45 : 0;
          const pal = getThemePalette(presetRef.current, lightRef.current);
          const plx = snap.sx * 0.85;
          const ply = snap.sy * 0.85;

          ptMat.uniforms.uProgress.value = smoothProg;
          ptMat.uniforms.uDepthGain.value = depthGain;
          ptMat.uniforms.uScanY.value = scanY;
          ptMat.uniforms.uScanActive.value = scanActive;
          ptMat.uniforms.uEcoBoost.value = ecoBoost;
          ptMat.uniforms.uDarkInk.value = pal.darkInk ? 1 : 0;
          ptMat.uniforms.uPointerLocal.value.set(plx, ply);
          ptMat.uniforms.uPrimary.value.set(pal.primary);
          ptMat.uniforms.uSecondary.value.set(pal.secondary);
          ptMat.uniforms.uHighlight.value.set(pal.highlight);

          wireMat.uniforms.uProgress.value = smoothProg;
          wireMat.uniforms.uDepthGain.value = depthGain;
          wireMat.uniforms.uScanY.value = scanY;
          wireMat.uniforms.uScanActive.value = scanActive;
          wireMat.uniforms.uEcoBoost.value = ecoBoost;
          wireMat.uniforms.uPointerLocal.value.set(plx, ply);
          wireMat.uniforms.uPrimary.value.set(pal.primary);
          wireMat.uniforms.uSecondary.value.set(pal.secondary);
          wireMat.uniforms.uHighlight.value.set(pal.highlight);

          if (inViewRef.current) {
            const scanEntrance = THREE.MathUtils.smoothstep(smoothProg, 0.02, 0.24);
            const scanExit = THREE.MathUtils.smoothstep(smoothProg, 0.58, 0.88);
            const photoOpacity = 1 - 0.68 * scanEntrance * (1 - scanExit);
            photo.style.opacity = String(photoOpacity);
            photo.style.transform = `translate3d(${camX * 18}px, ${-camY * 18}px, 0)`;
            canvas.style.opacity = String(scanEntrance * (1 - scanExit));
            if (photoOpacity < 1) renderer.render(scene, camera);
            if (!hasRendered) {
              hasRendered = true;
              setStatus('ready');
            }
          }
        });
      })
      .catch(() => {
        if (!disposed) setStatus('fallback');
      });

    return () => {
      disposed = true;
      unsubPointer?.();
      if (resizeHandler) window.removeEventListener('resize', resizeHandler);
      disposables.forEach((d) => d.dispose());
      canvas.removeEventListener('webglcontextlost', restorePhoto);
      photo.style.removeProperty('opacity');
      photo.style.removeProperty('transform');
      canvas.style.removeProperty('opacity');
      renderer.dispose();
    };
  }, [classicMode, reducedMotion, qualityPreset, sourceUrl, depthUrl, maskUrl, scrollProgressRef]);

  const sizeClass =
    size === 'editorial'
      ? 'h-[360px] w-full max-w-[490px] sm:h-[460px] lg:h-[540px]'
      : size === 'lg'
        ? 'h-[320px] w-full max-w-[420px] sm:h-[400px]'
        : 'h-[260px] w-full max-w-[300px]';

  const showPhoto = classicMode || reducedMotion || status !== 'ready';

  return (
    <div ref={hostRef} className={`relative mx-auto isolate ${sizeClass}`}>
      <img
        ref={photoRef}
        src={sourceUrl}
        alt="Emad Abdelhalim Ahmed (Emad Coder)"
        className={`absolute inset-0 m-auto h-full w-full object-contain ${showPhoto ? '!opacity-100 !transform-none' : ''}`}
      />
      {!classicMode && !reducedMotion && (
        <canvas
          ref={canvasRef}
          className={`pointer-events-none absolute inset-0 block h-full w-full ${showPhoto ? 'invisible' : ''}`}
          aria-hidden="true"
        />
      )}
    </div>
  );
}
