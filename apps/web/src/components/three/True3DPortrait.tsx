import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { pointerEngine } from '../../lib/pointerEngine.js';
import { isWebGLAvailable } from '../../lib/webgl.js';
import {
  useAppStore,
  type PortraitColorPresetId,
  type PortraitModeId,
} from '../../store/useAppStore.js';

interface True3DPortraitProps {
  mode: PortraitModeId;
  colorPreset?: PortraitColorPresetId;
  introSkipped?: boolean;
  onIntroComplete?: () => void;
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
        return { primary: '#BE123C', secondary: '#E11D48', highlight: '#881337', darkInk: true };
      case 'ice-white':
        return { primary: '#334155', secondary: '#0284C7', highlight: '#0F172A', darkInk: true };
      case 'emerald':
        return { primary: '#047857', secondary: '#059669', highlight: '#064E3B', darkInk: true };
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
 * Pure 3D Point Cloud Vertex Shader — crisp halftone-inspired dot matrix
 * sculpted strictly from Depth Anything V2 XYZ relief + Sobel facial feature detail.
 * Zero photographic plane, zero external glowing platform!
 */
const POINTS_VERT = /* glsl */ `
  attribute float aLum;
  attribute float aEdge;
  attribute float aMask;
  attribute float aSeed;

  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uPointSize;
  uniform float uScanY;
  uniform float uMode; // 0 = hybrid, 1 = points, 2 = wireframe
  uniform float uReveal;
  uniform vec2 uPointerLocal;
  uniform float uEcoBoost;

  varying float vLum;
  varying float vEdge;
  varying float vMask;
  varying float vY;
  varying float vScanGlow;
  varying float vTrail;
  varying float vPointerGlow;

  void main() {
    vec3 pos = position;

    // Gentle living micro-depth breath
    pos.z += sin(uTime * 1.15 + aSeed * 6.2831) * 0.0025;

    // Subtle pointer proximity response on actual 3D points
    float pDist = length(pos.xy - uPointerLocal);
    float pGlow = smoothstep(0.42, 0.0, pDist);
    pos.z += pGlow * 0.032;

    // Geometry-bound horizontal scanning wave (strictly illuminates real 3D coordinates)
    float dy = pos.y - uScanY;
    float scanGlow = exp(-(dy * dy) / (2.0 * 0.038 * 0.038));
    // Soft trailing wireframe zone directly above the scan wave
    float trail = smoothstep(-0.02, 0.03, dy) * smoothstep(0.48, 0.05, dy);
    pos.z += scanGlow * 0.016;

    vLum = aLum;
    vEdge = aEdge;
    vMask = aMask;
    vY = pos.y;
    vScanGlow = scanGlow;
    vTrail = trail;
    vPointerGlow = pGlow;

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    // Size sculpted clearly by facial luminance & glasses/eye/contour edge strength
    float featureWeight = clamp(aLum * 0.72 + aEdge * 0.65, 0.08, 1.25);
    float shoulderFade = smoothstep(-0.98, -0.45, pos.y);
    float sz = uPointSize * mix(0.45, 1.38, featureWeight) * (0.48 + shoulderFade * 0.52);
    sz *= (1.0 + scanGlow * 0.42 + pGlow * 0.28 + uEcoBoost * 0.14);
    gl_PointSize = clamp(sz * uPixelRatio * (3.5 / max(1.0, -mvPos.z)), 1.0, 9.5);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const POINTS_FRAG = /* glsl */ `
  precision highp float;
  uniform vec3 uPrimary;
  uniform vec3 uSecondary;
  uniform vec3 uHighlight;
  uniform float uMode;
  uniform float uReveal;
  uniform float uDarkInk;
  uniform float uEcoBoost;

  varying float vLum;
  varying float vEdge;
  varying float vMask;
  varying float vY;
  varying float vScanGlow;
  varying float vTrail;
  varying float vPointerGlow;

  void main() {
    vec2 c = gl_PointCoord - vec2(0.5);
    float r = length(c);
    if (r > 0.5) discard;
    float disc = smoothstep(0.5, 0.18, r);

    // Layer visibility:
    // - Hybrid (0): full crisp point cloud, gracefully thinning inside the wireframe trailing band
    // - Point Cloud (1): 100% pure illuminated 3D point cloud
    // - Wireframe (2): faint vertex points only
    float vis = 1.0;
    if (uMode < 0.5) {
      vis = mix(1.0, 0.24, vTrail * 0.85);
      vis = max(vis, vScanGlow * 1.0);
    } else if (uMode > 1.5) {
      vis = 0.0;
    }

    // Gradual organic lower-shoulder dissolve (zero hard bottom edge)
    float lowerDissolve = smoothstep(-0.98, -0.36, vY);
    float featureOpacity = clamp(vLum * 0.82 + vEdge * 0.72 + 0.08, 0.0, 1.0);
    float alpha = disc * vMask * lowerDissolve * vis * uReveal * mix(0.28, 0.96, featureOpacity);
    if (uDarkInk > 0.5) alpha *= 0.95;
    if (alpha < 0.02) discard;

    // Refined palette: electric blue core -> cyan mid-highlights -> crisp soft-white on scan/edges
    vec3 col = mix(uPrimary, uSecondary, smoothstep(0.22, 0.86, vLum + vEdge * 0.35));
    col = mix(col, uHighlight, clamp(vEdge * 0.28 + vScanGlow * 0.88 + vPointerGlow * 0.35, 0.0, 1.0));
    if (uDarkInk < 0.5) {
      col *= (1.0 + uEcoBoost * 0.18);
    }

    gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
  }
`;

/**
 * Depth-Aware Geometric Wireframe — fine restrained lines strictly curving
 * over real head, glasses, jaw, neck, and upper shoulder depth contours.
 */
const WIRE_VERT = /* glsl */ `
  attribute float aMask;
  attribute float aEdge;
  uniform float uScanY;
  uniform vec2 uPointerLocal;

  varying float vY;
  varying float vMask;
  varying float vEdge;
  varying float vScanGlow;
  varying float vTrail;
  varying float vPointerGlow;

  void main() {
    vec3 pos = position;
    float pDist = length(pos.xy - uPointerLocal);
    float pGlow = smoothstep(0.45, 0.0, pDist);
    pos.z += pGlow * 0.02;

    float dy = pos.y - uScanY;
    float scanGlow = exp(-(dy * dy) / (2.0 * 0.042 * 0.042));
    float trail = smoothstep(-0.02, 0.03, dy) * smoothstep(0.52, 0.06, dy);
    pos.z += scanGlow * 0.012;

    vY = pos.y;
    vMask = aMask;
    vEdge = aEdge;
    vScanGlow = scanGlow;
    vTrail = trail;
    vPointerGlow = pGlow;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const WIRE_FRAG = /* glsl */ `
  precision highp float;
  uniform vec3 uPrimary;
  uniform vec3 uSecondary;
  uniform vec3 uHighlight;
  uniform float uMode;
  uniform float uReveal;
  uniform float uEcoBoost;

  varying float vY;
  varying float vMask;
  varying float vEdge;
  varying float vScanGlow;
  varying float vTrail;
  varying float vPointerGlow;

  void main() {
    float vis = 0.0;
    if (uMode < 0.5) {
      // Hybrid Scan: refined wireframe band illuminated smoothly along & behind the scan wave
      vis = max(vTrail * 0.88, vScanGlow * 1.0);
    } else if (uMode < 1.5) {
      // Pure Point Cloud mode
      vis = 0.0;
    } else {
      // Complete Wireframe mode: fine depth-aware geometric facial topology
      vis = 0.52 + vEdge * 0.34 + vScanGlow * 0.45;
    }

    float lowerDissolve = smoothstep(-0.96, -0.34, vY);
    float alpha = vMask * lowerDissolve * vis * uReveal * (0.68 + vPointerGlow * 0.25 + uEcoBoost * 0.14);
    if (alpha < 0.015) discard;

    vec3 col = mix(uPrimary, uSecondary, 0.42 + vEdge * 0.35 + vPointerGlow * 0.25);
    col = mix(col, uHighlight, clamp(vScanGlow * 0.90, 0.0, 1.0));
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
  }
`;

/**
 * Tiny crisp vertex node dots at wireframe intersections (never blurry bloom!).
 */
const NODE_VERT = /* glsl */ `
  attribute float aMask;
  attribute float aEdge;
  uniform float uPixelRatio;
  uniform float uScanY;
  uniform float uMode;
  uniform vec2 uPointerLocal;

  varying float vY;
  varying float vMask;
  varying float vScanGlow;
  varying float vTrail;

  void main() {
    vec3 pos = position;
    float pDist = length(pos.xy - uPointerLocal);
    pos.z += smoothstep(0.45, 0.0, pDist) * 0.02 + 0.004;

    float dy = pos.y - uScanY;
    float scanGlow = exp(-(dy * dy) / (2.0 * 0.036 * 0.036));
    float trail = smoothstep(-0.02, 0.03, dy) * smoothstep(0.48, 0.06, dy);

    vY = pos.y;
    vMask = aMask;
    vScanGlow = scanGlow;
    vTrail = trail;

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    float base = (uMode > 1.5 ? 2.1 : 1.7) + aEdge * 1.1 + scanGlow * 1.6;
    gl_PointSize = clamp(base * uPixelRatio * (3.4 / max(1.0, -mvPos.z)), 1.0, 6.0);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const NODE_FRAG = /* glsl */ `
  precision highp float;
  uniform vec3 uSecondary;
  uniform vec3 uHighlight;
  uniform float uMode;
  uniform float uReveal;

  varying float vY;
  varying float vMask;
  varying float vScanGlow;
  varying float vTrail;

  void main() {
    vec2 c = gl_PointCoord - vec2(0.5);
    float r = length(c);
    if (r > 0.5) discard;
    float disc = smoothstep(0.5, 0.15, r);

    float vis = uMode < 0.5 ? max(vTrail * 0.72, vScanGlow) : uMode > 1.5 ? 0.58 + vScanGlow * 0.42 : 0.0;
    float lowerDissolve = smoothstep(-0.96, -0.34, vY);
    float alpha = disc * vMask * lowerDissolve * vis * uReveal * 0.85;
    if (alpha < 0.02) discard;

    vec3 col = mix(uSecondary, uHighlight, clamp(vScanGlow * 0.92, 0.0, 1.0));
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
  }
`;

function modeToUniform(mode: PortraitModeId): number {
  if (mode === 'points') return 1;
  if (mode === 'wireframe') return 2;
  return 0; // 'hybrid' (and legacy 'photo3d' maps cleanly to 'hybrid')
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

export function True3DPortrait({
  mode,
  colorPreset,
  introSkipped = false,
  onIntroComplete,
  size = 'editorial',
}: True3DPortraitProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'fallback'>('loading');
  const [inView, setInView] = useState(true);

  const { reducedMotion, classicMode, qualityPreset, theme, portraitColorPreset, ecoVisualState } =
    useAppStore();
  const activePreset = colorPreset || portraitColorPreset || 'electric-blue';
  const isLight = theme === 'light';
  const isOriginalMode = mode === 'original';

  const modeRef = useRef(mode);
  const presetRef = useRef(activePreset);
  const lightRef = useRef(isLight);
  const ecoStateRef = useRef(ecoVisualState);
  const introSkippedRef = useRef(introSkipped);
  const inViewRef = useRef(inView);
  const onIntroCompleteRef = useRef(onIntroComplete);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);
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
    introSkippedRef.current = introSkipped;
  }, [introSkipped]);
  useEffect(() => {
    inViewRef.current = inView;
  }, [inView]);
  useEffect(() => {
    onIntroCompleteRef.current = onIntroComplete;
  }, [onIntroComplete]);

  const baseUrl = import.meta.env.BASE_URL;
  const sourceUrl = `${baseUrl}images/portrait/emad-source.jpg`;
  const depthUrl = `${baseUrl}images/portrait/emad-depth.png`;
  const maskUrl = `${baseUrl}images/portrait/emad-mask.png`;
  const originalUrl = `${baseUrl}images/emad-github-avatar.jpg`;

  useEffect(() => {
    const el = hostRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { rootMargin: '160px' },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    if (isOriginalMode || classicMode || reducedMotion) return;
    if (!isWebGLAvailable()) {
      setStatus('fallback');
      return;
    }

    const canvas = canvasRef.current;
    const host = hostRef.current;
    if (!canvas || !host) return;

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

    const dpr = Math.min(window.devicePixelRatio || 1, qualityPreset === 'low' ? 1.25 : 2);
    const initW = Math.max(host.clientWidth, 260);
    const initH = Math.max(host.clientHeight, 260);
    renderer.setPixelRatio(dpr);
    renderer.setSize(initW, initH, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, initW / initH, 0.1, 20);
    camera.position.set(0, 0.04, 3.65);

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    const disposables: Array<{ dispose: () => void }> = [];
    let unsubPointer: (() => void) | null = null;
    let resizeHandler: (() => void) | null = null;

    Promise.all([loadHtmlImage(sourceUrl), loadHtmlImage(depthUrl), loadHtmlImage(maskUrl)])
      .then(([srcImg, depthImg, maskImg]) => {
        if (disposed) return;

        // Sample source RGB, real Depth Anything V2 map, and subject mask via offscreen canvas
        const S = 256;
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

        // Precompute crisp grayscale luminance + Sobel facial edge map (highlights glasses, eyes, brows, nose, beard)
        const lumGrid = new Float32Array(S * S);
        for (let i = 0; i < S * S; i++) {
          const p = i * 4;
          const l = (0.299 * rgbData[p] + 0.587 * rgbData[p + 1] + 0.114 * rgbData[p + 2]) / 255;
          lumGrid[i] = l;
        }

        const edgeGrid = new Float32Array(S * S);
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
            edgeGrid[y * S + x] = Math.min(1, Math.hypot(gx, gy) * 1.45);
          }
        }

        const isMobile = window.innerWidth < 768 || qualityPreset === 'low';
        // Clean orthogonal halftone-like spacing so every point reads clearly (no mushy fog!)
        const ptGrid = isMobile ? 64 : 92;
        const wireGrid = isMobile ? 34 : 46;
        const planeW = 2.02;
        const planeH = 2.02;
        const depthScale = 0.72;

        const sample = (u: number, v: number) => {
          const px = Math.min(S - 1, Math.floor(u * (S - 1)));
          const py = Math.min(S - 1, Math.floor(v * (S - 1)));
          const idx = py * S + px;
          const m = maskData[idx * 4] / 255;
          const d = depthData[idx * 4] / 255;
          // Gentle S-curve contrast boost so skin/eyes/glasses separate crisply in pure dots
          const rawL = lumGrid[idx];
          const lum = Math.min(1, Math.max(0, (rawL - 0.08) / 0.86));
          // Dark hair / glasses rims still need strong structural visibility via edge + inverse-hair hint
          const isDarkFeature = rawL < 0.2 && v < 0.56;
          const edge = Math.min(1, edgeGrid[idx] + (isDarkFeature ? 0.42 : 0));
          return {
            x: (u - 0.5) * planeW,
            y: (0.5 - v) * planeH,
            z: (d - 0.35) * depthScale,
            m,
            lum,
            edge,
          };
        };

        // 1. PURE 3D POINT CLOUD (discrete illuminated halftone-structured XYZ points)
        const pPos: number[] = [];
        const pLum: number[] = [];
        const pEdge: number[] = [];
        const pMask: number[] = [];
        const pSeed: number[] = [];

        for (let gy = 0; gy < ptGrid; gy++) {
          for (let gx = 0; gx < ptGrid; gx++) {
            const u = gx / (ptGrid - 1);
            const v = gy / (ptGrid - 1);
            const s = sample(u, v);
            if (s.m < 0.06) continue;
            pPos.push(s.x, s.y, s.z);
            pLum.push(s.lum);
            pEdge.push(s.edge);
            pMask.push(s.m);
            pSeed.push(Math.sin(gx * 12.9898 + gy * 78.233) * 0.5 + 0.5);
          }
        }

        const initPal = getThemePalette(presetRef.current, lightRef.current);

        const ptGeom = new THREE.BufferGeometry();
        ptGeom.setAttribute('position', new THREE.Float32BufferAttribute(pPos, 3));
        ptGeom.setAttribute('aLum', new THREE.Float32BufferAttribute(pLum, 1));
        ptGeom.setAttribute('aEdge', new THREE.Float32BufferAttribute(pEdge, 1));
        ptGeom.setAttribute('aMask', new THREE.Float32BufferAttribute(pMask, 1));
        ptGeom.setAttribute('aSeed', new THREE.Float32BufferAttribute(pSeed, 1));

        const ptMat = new THREE.ShaderMaterial({
          vertexShader: POINTS_VERT,
          fragmentShader: POINTS_FRAG,
          transparent: true,
          depthWrite: false,
          blending: THREE.NormalBlending,
          uniforms: {
            uTime: { value: 0 },
            uPixelRatio: { value: dpr },
            uPointSize: { value: isMobile ? 3.9 : 3.8 },
            uScanY: { value: 0.12 },
            uMode: { value: modeToUniform(modeRef.current) },
            uReveal: { value: introSkippedRef.current ? 1 : 0.1 },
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

        // 2. PURE 3D DEPTH-DISPLACED GEOMETRIC WIREFRAME + DELICATE INTERSECTION NODES
        const wPos: number[] = [];
        const wMask: number[] = [];
        const wEdge: number[] = [];
        const nPos: number[] = [];
        const nMask: number[] = [];
        const nEdge: number[] = [];

        for (let gy = 0; gy < wireGrid; gy++) {
          for (let gx = 0; gx < wireGrid; gx++) {
            const u = gx / (wireGrid - 1);
            const v = gy / (wireGrid - 1);
            const p0 = sample(u, v);
            if (p0.m >= 0.22) {
              nPos.push(p0.x, p0.y, p0.z + 0.014);
              nMask.push(p0.m);
              nEdge.push(p0.edge);
            }
            if (gx + 1 < wireGrid) {
              const p1 = sample((gx + 1) / (wireGrid - 1), v);
              if (p0.m >= 0.18 && p1.m >= 0.18) {
                wPos.push(p0.x, p0.y, p0.z + 0.01, p1.x, p1.y, p1.z + 0.01);
                wMask.push(p0.m, p1.m);
                wEdge.push(p0.edge, p1.edge);
              }
            }
            if (gy + 1 < wireGrid) {
              const p2 = sample(u, (gy + 1) / (wireGrid - 1));
              if (p0.m >= 0.18 && p2.m >= 0.18) {
                wPos.push(p0.x, p0.y, p0.z + 0.01, p2.x, p2.y, p2.z + 0.01);
                wMask.push(p0.m, p2.m);
                wEdge.push(p0.edge, p2.edge);
              }
            }
          }
        }

        const wireGeom = new THREE.BufferGeometry();
        wireGeom.setAttribute('position', new THREE.Float32BufferAttribute(wPos, 3));
        wireGeom.setAttribute('aMask', new THREE.Float32BufferAttribute(wMask, 1));
        wireGeom.setAttribute('aEdge', new THREE.Float32BufferAttribute(wEdge, 1));
        const wireMat = new THREE.ShaderMaterial({
          vertexShader: WIRE_VERT,
          fragmentShader: WIRE_FRAG,
          transparent: true,
          depthWrite: false,
          blending: THREE.NormalBlending,
          uniforms: {
            uScanY: { value: 0.12 },
            uMode: { value: modeToUniform(modeRef.current) },
            uReveal: { value: introSkippedRef.current ? 1 : 0.1 },
            uPointerLocal: { value: new THREE.Vector2(0, 0) },
            uEcoBoost: { value: 0 },
            uPrimary: { value: new THREE.Color(initPal.primary) },
            uSecondary: { value: new THREE.Color(initPal.secondary) },
            uHighlight: { value: new THREE.Color(initPal.highlight) },
          },
        });
        rootGroup.add(new THREE.LineSegments(wireGeom, wireMat));
        disposables.push(wireGeom, wireMat);

        const nodeGeom = new THREE.BufferGeometry();
        nodeGeom.setAttribute('position', new THREE.Float32BufferAttribute(nPos, 3));
        nodeGeom.setAttribute('aMask', new THREE.Float32BufferAttribute(nMask, 1));
        nodeGeom.setAttribute('aEdge', new THREE.Float32BufferAttribute(nEdge, 1));
        const nodeMat = new THREE.ShaderMaterial({
          vertexShader: NODE_VERT,
          fragmentShader: NODE_FRAG,
          transparent: true,
          depthWrite: false,
          blending: THREE.NormalBlending,
          uniforms: {
            uPixelRatio: { value: dpr },
            uScanY: { value: 0.12 },
            uMode: { value: modeToUniform(modeRef.current) },
            uReveal: { value: introSkippedRef.current ? 1 : 0.1 },
            uPointerLocal: { value: new THREE.Vector2(0, 0) },
            uSecondary: { value: new THREE.Color(initPal.secondary) },
            uHighlight: { value: new THREE.Color(initPal.highlight) },
          },
        });
        rootGroup.add(new THREE.Points(nodeGeom, nodeMat));
        disposables.push(nodeGeom, nodeMat);

        setStatus('ready');

        resizeHandler = () => {
          if (!host || disposed) return;
          const w = Math.max(host.clientWidth, 1);
          const h = Math.max(host.clientHeight, 1);
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h, false);
        };
        window.addEventListener('resize', resizeHandler, { passive: true });

        const startTs = performance.now();
        let introDone = introSkippedRef.current;
        let revealVal = introSkippedRef.current ? 1 : 0.12;
        let rotX = 0;
        let rotY = 0;
        let camX = 0;
        let camY = 0;

        unsubPointer = pointerEngine.subscribe((snap) => {
          if (disposed) return;
          const t = (performance.now() - startTs) / 1000;
          const eco = ecoStateRef.current;
          const ecoBoost =
            eco === 'speaking' ? 1.0 : eco === 'listening' ? 0.72 : eco === 'processing' ? 0.5 : 0;

          if (introSkippedRef.current && !introDone) {
            introDone = true;
            revealVal = 1;
          }
          revealVal = Math.min(1, revealVal + 0.03);
          if (revealVal >= 1 && !introDone) {
            introDone = true;
            onIntroCompleteRef.current?.();
          }

          // Smooth geometry-bound horizontal scan wave sweeping cleanly across head & shoulders
          const speedMult = ecoBoost > 0 ? 1.35 : 1.0;
          const osc = Math.sin(t * 0.52 * speedMult) * 0.5 + 0.5;
          const scanY = THREE.MathUtils.lerp(-0.78, 0.88, osc);

          // Subtle natural mouse perspective (yaw ±14°, pitch ±9°) + gentle camera parallax
          const targetYaw = snap.insideViewport ? snap.sx * 0.24 : 0;
          const targetPitch = snap.insideViewport ? -snap.sy * 0.15 : 0;
          rotY += (targetYaw - rotY) * 0.08;
          rotX += (targetPitch - rotX) * 0.08;
          camX += ((snap.insideViewport ? snap.sx * 0.12 : 0) - camX) * 0.07;
          camY += ((snap.insideViewport ? snap.sy * 0.08 : 0) - camY) * 0.07;

          rootGroup.rotation.y = rotY;
          rootGroup.rotation.x = rotX;
          rootGroup.position.y = Math.sin(t * 1.05) * 0.012;
          camera.position.set(camX, 0.04 + camY, 3.65);
          camera.lookAt(0, 0.03, 0);

          const pal = getThemePalette(presetRef.current, lightRef.current);
          const mUniform = modeToUniform(modeRef.current);
          const plx = snap.sx * 0.85;
          const ply = snap.sy * 0.85;

          ptMat.uniforms.uTime.value = t;
          ptMat.uniforms.uScanY.value = scanY;
          ptMat.uniforms.uMode.value = mUniform;
          ptMat.uniforms.uReveal.value = revealVal;
          ptMat.uniforms.uEcoBoost.value = ecoBoost;
          ptMat.uniforms.uDarkInk.value = pal.darkInk ? 1 : 0;
          ptMat.uniforms.uPointerLocal.value.set(plx, ply);
          ptMat.uniforms.uPrimary.value.set(pal.primary);
          ptMat.uniforms.uSecondary.value.set(pal.secondary);
          ptMat.uniforms.uHighlight.value.set(pal.highlight);

          wireMat.uniforms.uScanY.value = scanY;
          wireMat.uniforms.uMode.value = mUniform;
          wireMat.uniforms.uReveal.value = revealVal;
          wireMat.uniforms.uEcoBoost.value = ecoBoost;
          wireMat.uniforms.uPointerLocal.value.set(plx, ply);
          wireMat.uniforms.uPrimary.value.set(pal.primary);
          wireMat.uniforms.uSecondary.value.set(pal.secondary);
          wireMat.uniforms.uHighlight.value.set(pal.highlight);

          nodeMat.uniforms.uScanY.value = scanY;
          nodeMat.uniforms.uMode.value = mUniform;
          nodeMat.uniforms.uReveal.value = revealVal;
          nodeMat.uniforms.uPointerLocal.value.set(plx, ply);
          nodeMat.uniforms.uSecondary.value.set(pal.secondary);
          nodeMat.uniforms.uHighlight.value.set(pal.highlight);

          if (inViewRef.current) {
            renderer.render(scene, camera);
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
      renderer.dispose();
    };
  }, [isOriginalMode, classicMode, reducedMotion, qualityPreset, sourceUrl, depthUrl, maskUrl]);

  const sizeClass =
    size === 'editorial'
      ? 'h-[340px] w-full max-w-[460px] sm:h-[440px] lg:h-[500px]'
      : size === 'lg'
        ? 'h-[300px] w-full max-w-[390px] sm:h-[380px]'
        : 'h-[240px] w-full max-w-[290px]';

  const showOriginal = isOriginalMode || classicMode || reducedMotion || status === 'fallback';

  return (
    <div ref={hostRef} className={`relative mx-auto ${sizeClass}`} data-cursor="3D">
      {showOriginal ? (
        <div className="flex h-full w-full items-center justify-center">
          <img
            src={originalUrl}
            alt="Emad Abdelhalim Ahmed (Emad Coder) original portrait"
            className="h-full w-auto max-w-full rounded-2xl object-contain"
          />
        </div>
      ) : (
        <>
          <canvas
            ref={canvasRef}
            className="block h-full w-full"
            role="img"
            aria-label="Interactive depth-based 3D point cloud and wireframe digital identity portrait of Emad Coder"
          />
          {status === 'loading' && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center font-mono-tech text-[11px] text-[#38BDF8]">
              Building 3D point cloud...
            </div>
          )}
        </>
      )}
    </div>
  );
}
