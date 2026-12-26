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

interface PaletteDef {
  primary: string;
  secondary: string;
  beam: string;
  photoMix: number; // 0 = high-contrast monochrome editorial, 1 = natural color
}

const PALETTES: Record<PortraitColorPresetId, PaletteDef> = {
  'electric-blue': { primary: '#377DFF', secondary: '#38BDF8', beam: '#FFFFFF', photoMix: 0.72 },
  crimson: { primary: '#E11D48', secondary: '#FB7185', beam: '#FFFFFF', photoMix: 0.35 },
  'ice-white': { primary: '#E2E8F0', secondary: '#93C5FD', beam: '#FFFFFF', photoMix: 0.85 },
  emerald: { primary: '#10B981', secondary: '#34D399', beam: '#FFFFFF', photoMix: 0.65 },
  monochrome: { primary: '#CBD5E1', secondary: '#F8FAFC', beam: '#FFFFFF', photoMix: 0.08 },
};

const POINTS_VERT = /* glsl */ `
  attribute vec3 aColor;
  attribute float aLum;
  attribute float aMask;
  attribute float aSeed;

  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uPointSize;
  uniform float uScanY;
  uniform float uMode; // 0=hybrid, 1=points, 2=wireframe, 3=photo3d
  uniform float uReveal;
  uniform vec2 uPointerLocal;
  uniform float uEcoBoost;

  varying vec3 vColor;
  varying float vLum;
  varying float vMask;
  varying float vY;
  varying float vPointerGlow;
  varying float vBeamHit;

  void main() {
    vec3 pos = position;

    // Gentle living micro-float strictly outside high-detail center
    float breathe = sin(uTime * 1.1 + aSeed * 6.2831) * 0.004 * (1.0 - aLum * 0.5);
    pos.z += breathe;

    // Subtle pointer proximity elevation on real 3D coordinates
    float pDist = length(pos.xy - uPointerLocal);
    float pGlow = smoothstep(0.46, 0.0, pDist);
    pos.z += pGlow * 0.045;

    // Distance to horizontal volumetric scan beam
    float beamDist = abs(pos.y - uScanY);
    float beamHit = smoothstep(0.11, 0.0, beamDist);
    pos.z += beamHit * 0.018;

    vColor = aColor;
    vLum = aLum;
    vMask = aMask;
    vY = pos.y;
    vPointerGlow = pGlow;
    vBeamHit = beamHit;

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    float sizeFactor = mix(0.55, 1.48, clamp(aLum * 0.85 + 0.15, 0.0, 1.0));
    sizeFactor *= (0.7 + aMask * 0.4);
    sizeFactor += beamHit * 0.95 + pGlow * 0.55 + uEcoBoost * 0.2;
    gl_PointSize = clamp(uPointSize * sizeFactor * uPixelRatio * (3.2 / max(0.8, -mvPos.z)), 1.0, 14.0);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const POINTS_FRAG = /* glsl */ `
  precision highp float;
  uniform vec3 uPrimary;
  uniform vec3 uSecondary;
  uniform vec3 uBeam;
  uniform float uScanY;
  uniform float uMode;
  uniform float uReveal;
  uniform float uEcoBoost;

  varying vec3 vColor;
  varying float vLum;
  varying float vMask;
  varying float vY;
  varying float vPointerGlow;
  varying float vBeamHit;

  void main() {
    // Soft crisp circular GPU dot
    vec2 c = gl_PointCoord - vec2(0.5);
    float r = length(c);
    if (r > 0.5) discard;
    float dotAlpha = smoothstep(0.5, 0.16, r);

    // Layer visibility based on visualization mode
    float vis = 0.0;
    if (uMode < 0.5) {
      // Hybrid Scan: dense illuminated points BELOW the scan beam + subtle fade near beam
      vis = smoothstep(uScanY + 0.05, uScanY - 0.04, vY);
      vis = max(vis, vBeamHit * 0.9);
    } else if (uMode < 1.5) {
      // Pure Point Cloud mode
      vis = 1.0;
    } else if (uMode < 2.5) {
      // Wireframe mode: faint hint of particles
      vis = 0.10;
    } else {
      // 3D Photo mode: hidden
      vis = 0.0;
    }

    // Silhouette edge softness & cinematic entry reveal
    float entry = smoothstep(0.0, 0.75, uReveal);
    float alpha = dotAlpha * vMask * vis * entry * mix(0.32, 0.98, vLum);
    if (alpha < 0.015) discard;

    // Color blend: Electric Blue / Cyan dot matrix driven by facial luminance + real photo hint
    vec3 matrixCol = mix(uPrimary * 0.65, uSecondary, smoothstep(0.18, 0.85, vLum));
    vec3 col = mix(matrixCol, vColor, uMode > 0.5 && uMode < 1.5 ? 0.32 : 0.18);
    col += uSecondary * vPointerGlow * 0.55;
    col = mix(col, uBeam, clamp(vBeamHit * 0.85, 0.0, 1.0));
    col *= (1.0 + uEcoBoost * 0.25);

    gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
  }
`;

const WIRE_VERT = /* glsl */ `
  attribute float aMask;
  uniform float uTime;
  uniform float uScanY;
  uniform vec2 uPointerLocal;

  varying float vY;
  varying float vMask;
  varying float vBeamHit;
  varying float vPointerGlow;

  void main() {
    vec3 pos = position;
    float pDist = length(pos.xy - uPointerLocal);
    float pGlow = smoothstep(0.50, 0.0, pDist);
    pos.z += pGlow * 0.025;

    vY = pos.y;
    vMask = aMask;
    vBeamHit = smoothstep(0.10, 0.0, abs(pos.y - uScanY));
    vPointerGlow = pGlow;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const WIRE_FRAG = /* glsl */ `
  precision highp float;
  uniform vec3 uPrimary;
  uniform vec3 uSecondary;
  uniform vec3 uBeam;
  uniform float uScanY;
  uniform float uMode;
  uniform float uReveal;
  uniform float uEcoBoost;

  varying float vY;
  varying float vMask;
  varying float vBeamHit;
  varying float vPointerGlow;

  void main() {
    float vis = 0.0;
    if (uMode < 0.5) {
      // Hybrid Scan: structured 3D wireframe trailing band directly ABOVE the scan beam!
      float above = smoothstep(uScanY - 0.03, uScanY + 0.02, vY);
      float bandTop = smoothstep(uScanY + 0.58, uScanY + 0.16, vY);
      vis = above * bandTop;
      vis = max(vis, vBeamHit * 1.0);
    } else if (uMode < 1.5) {
      vis = 0.0;
    } else if (uMode < 2.5) {
      // Full Wireframe topology mode
      vis = 0.92;
    } else {
      // Subtle topology shimmer in 3D Photo mode
      vis = 0.0;
    }

    float entry = smoothstep(0.25, 0.95, uReveal);
    float alpha = vMask * vis * entry * (0.48 + vBeamHit * 0.52 + vPointerGlow * 0.25 + uEcoBoost * 0.16);
    if (alpha < 0.015) discard;

    vec3 col = mix(uPrimary, uSecondary, 0.45 + vPointerGlow * 0.4);
    col = mix(col, uBeam, clamp(vBeamHit * 0.85, 0.0, 1.0));
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
  }
`;

const SURFACE_VERT = /* glsl */ `
  uniform sampler2D uDepthMap;
  uniform float uDepthScale;
  uniform vec2 uPointerLocal;
  varying vec2 vUv;
  varying vec3 vPos;
  varying float vDepth;

  void main() {
    vUv = uv;
    float d = texture2D(uDepthMap, uv).r;
    vec3 pos = position;
    pos.z = (d - 0.35) * uDepthScale;
    float pDist = length(pos.xy - uPointerLocal);
    pos.z += smoothstep(0.55, 0.0, pDist) * 0.02;

    vPos = pos;
    vDepth = d;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const SURFACE_FRAG = /* glsl */ `
  precision highp float;
  uniform sampler2D uSourceMap;
  uniform sampler2D uMaskMap;
  uniform vec3 uPrimary;
  uniform vec3 uSecondary;
  uniform vec3 uBeam;
  uniform float uScanY;
  uniform float uMode;
  uniform float uReveal;
  uniform float uPhotoMix;
  uniform float uEcoBoost;
  uniform vec2 uPointerLocal;

  varying vec2 vUv;
  varying vec3 vPos;
  varying float vDepth;

  void main() {
    float mask = texture2D(uMaskMap, vUv).r;
    if (mask < 0.08) discard;

    float vis = 0.0;
    if (uMode < 0.5) {
      // Hybrid Scan: 3D photographic relief revealed smoothly ABOVE the trailing wireframe band
      vis = smoothstep(uScanY + 0.14, uScanY + 0.46, vPos.y);
    } else if (uMode < 1.5) {
      vis = 0.0;
    } else if (uMode < 2.5) {
      // Dark silhouette depth backing under wireframe so lines read sharply
      vec3 backCol = vec3(0.02, 0.03, 0.06) + uPrimary * vDepth * 0.08;
      gl_FragColor = vec4(backCol, mask * 0.55);
      return;
    } else {
      // Full 3D Photographic Reconstruction
      vis = 1.0;
    }

    float entry = smoothstep(0.35, 1.0, uReveal);
    float alpha = mask * vis * entry;
    if (alpha < 0.015) discard;

    vec3 raw = texture2D(uSourceMap, vUv).rgb;
    float lum = dot(raw, vec3(0.299, 0.587, 0.114));
    vec3 mono = vec3(pow(lum, 0.94) * 1.05);
    vec3 col = mix(mono, raw, uPhotoMix);

    // Subtle organic silhouette rim glow matching brand palette
    float rim = smoothstep(0.55, 0.12, mask) * 0.85;
    vec3 lightDir = normalize(vec3(uPointerLocal * 1.2 + vec2(0.0, 0.35), 1.0));
    float fakeRim = smoothstep(0.22, 0.72, vDepth) * max(0.0, lightDir.x * (vUv.x - 0.5) * 1.8 + 0.35);
    col += mix(uPrimary, uSecondary, 0.5) * (rim * 0.55 + fakeRim * 0.06 + uEcoBoost * 0.05);

    // Soft bright white-hot glow edge where wireframe meets photo
    float beamEdge = smoothstep(0.09, 0.0, abs(vPos.y - uScanY));
    col = mix(col, uBeam, beamEdge * (uMode < 0.5 ? 0.6 : 0.0));

    gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
  }
`;

const BEAM_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const BEAM_FRAG = /* glsl */ `
  precision highp float;
  uniform vec3 uSecondary;
  uniform vec3 uBeam;
  uniform float uIntensity;
  varying vec2 vUv;

  void main() {
    float dy = abs(vUv.y - 0.5) * 2.0;
    float core = exp(-dy * dy * 42.0);
    float halo = exp(-dy * dy * 5.2) * 0.65;
    float horizFade = smoothstep(0.02, 0.30, vUv.x) * smoothstep(0.98, 0.70, vUv.x);
    float alpha = (core + halo) * horizFade * uIntensity;
    if (alpha < 0.008) discard;
    vec3 col = mix(uSecondary, uBeam, clamp(core * 1.15, 0.0, 1.0));
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
  }
`;

function modeToUniform(mode: PortraitModeId): number {
  if (mode === 'points') return 1;
  if (mode === 'wireframe') return 2;
  if (mode === 'photo3d') return 3;
  return 0;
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
  const [pointCount, setPointCount] = useState(0);

  const { reducedMotion, classicMode, qualityPreset, portraitColorPreset, ecoVisualState } = useAppStore();
  const activePreset = colorPreset || portraitColorPreset || 'electric-blue';
  const palette = PALETTES[activePreset] ?? PALETTES['electric-blue'];

  const modeRef = useRef(mode);
  const paletteRef = useRef(palette);
  const ecoStateRef = useRef(ecoVisualState);
  const introSkippedRef = useRef(introSkipped);
  const inViewRef = useRef(inView);
  const onIntroCompleteRef = useRef(onIntroComplete);
  const isOriginalMode = mode === 'original';

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);
  useEffect(() => {
    paletteRef.current = palette;
  }, [palette]);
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
    const initW = Math.max(host.clientWidth, 280);
    const initH = Math.max(host.clientHeight, 280);
    renderer.setPixelRatio(dpr);
    renderer.setSize(initW, initH, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, initW / initH, 0.1, 20);
    camera.position.set(0, 0.04, 3.85);

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    const disposables: Array<{ dispose: () => void }> = [];
    let unsubPointer: (() => void) | null = null;
    let resizeHandler: (() => void) | null = null;

    Promise.all([loadHtmlImage(sourceUrl), loadHtmlImage(depthUrl), loadHtmlImage(maskUrl)])
      .then(([srcImg, depthImg, maskImg]) => {
        if (disposed) return;

        // Sample source RGB, real Depth Anything V2 map, and segmentation mask via offscreen canvas
        const sampleSize = 256;
        const off = document.createElement('canvas');
        off.width = sampleSize;
        off.height = sampleSize;
        const ctx = off.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          setStatus('fallback');
          return;
        }

        ctx.drawImage(srcImg, 0, 0, sampleSize, sampleSize);
        const rgbData = ctx.getImageData(0, 0, sampleSize, sampleSize).data;

        ctx.clearRect(0, 0, sampleSize, sampleSize);
        ctx.drawImage(depthImg, 0, 0, sampleSize, sampleSize);
        const depthData = ctx.getImageData(0, 0, sampleSize, sampleSize).data;

        ctx.clearRect(0, 0, sampleSize, sampleSize);
        ctx.drawImage(maskImg, 0, 0, sampleSize, sampleSize);
        const maskData = ctx.getImageData(0, 0, sampleSize, sampleSize).data;

        const isMobile = window.innerWidth < 768 || qualityPreset === 'low';
        const ptGrid = isMobile ? 136 : 212; // ~10k–14k mobile, ~22k–26k real fg points desktop + wireframe nodes!
        const planeW = 2.08;
        const planeH = 2.08;
        const depthScale = 0.72;

        // 1. REAL 3D POINT CLOUD (BufferGeometry from real Depth Anything V2 XYZ coordinates)
        const positions: number[] = [];
        const colors: number[] = [];
        const lums: number[] = [];
        const masks: number[] = [];
        const seeds: number[] = [];

        for (let gy = 0; gy < ptGrid; gy++) {
          for (let gx = 0; gx < ptGrid; gx++) {
            const u = gx / (ptGrid - 1);
            const v = gy / (ptGrid - 1);
            const px = Math.min(sampleSize - 1, Math.floor(u * (sampleSize - 1)));
            const py = Math.min(sampleSize - 1, Math.floor(v * (sampleSize - 1)));
            const idx = (py * sampleSize + px) * 4;

            const m = maskData[idx] / 255;
            if (m < 0.08) continue;

            const d = depthData[idx] / 255;
            const r = rgbData[idx] / 255;
            const g = rgbData[idx + 1] / 255;
            const b = rgbData[idx + 2] / 255;
            const lum = 0.299 * r + 0.587 * g + 0.114 * b;

            const x = (u - 0.5) * planeW;
            const y = (0.5 - v) * planeH;
            const z = (d - 0.35) * depthScale;

            positions.push(x, y, z);
            colors.push(r, g, b);
            lums.push(lum);
            masks.push(m);
            seeds.push(Math.sin(gx * 12.9898 + gy * 78.233) * 0.5 + 0.5);
          }
        }

        setPointCount(Math.floor(positions.length / 3));

        const ptGeom = new THREE.BufferGeometry();
        ptGeom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        ptGeom.setAttribute('aColor', new THREE.Float32BufferAttribute(colors, 3));
        ptGeom.setAttribute('aLum', new THREE.Float32BufferAttribute(lums, 1));
        ptGeom.setAttribute('aMask', new THREE.Float32BufferAttribute(masks, 1));
        ptGeom.setAttribute('aSeed', new THREE.Float32BufferAttribute(seeds, 1));

        const ptMat = new THREE.ShaderMaterial({
          vertexShader: POINTS_VERT,
          fragmentShader: POINTS_FRAG,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          uniforms: {
            uTime: { value: 0 },
            uPixelRatio: { value: dpr },
            uPointSize: { value: isMobile ? 2.6 : 2.35 },
            uScanY: { value: 0.9 },
            uMode: { value: modeToUniform(modeRef.current) },
            uReveal: { value: introSkippedRef.current ? 1 : 0 },
            uPointerLocal: { value: new THREE.Vector2(0, 0) },
            uEcoBoost: { value: 0 },
            uPrimary: { value: new THREE.Color(paletteRef.current.primary) },
            uSecondary: { value: new THREE.Color(paletteRef.current.secondary) },
            uBeam: { value: new THREE.Color(paletteRef.current.beam) },
          },
        });
        const pointsObj = new THREE.Points(ptGeom, ptMat);
        rootGroup.add(pointsObj);
        disposables.push(ptGeom, ptMat);

        // 2. REAL 3D ORTHOGONAL DEPTH-DISPLACED WIREFRAME MESH (curves over face/glasses/shoulders!)
        const wGrid = isMobile ? 40 : 54;
        const wPos: number[] = [];
        const wMask: number[] = [];
        const nodePos: number[] = [];
        const nodeMask: number[] = [];

        const sampleAt = (u: number, v: number) => {
          const px = Math.min(sampleSize - 1, Math.floor(u * (sampleSize - 1)));
          const py = Math.min(sampleSize - 1, Math.floor(v * (sampleSize - 1)));
          const idx = (py * sampleSize + px) * 4;
          const m = maskData[idx] / 255;
          const d = depthData[idx] / 255;
          return {
            x: (u - 0.5) * planeW,
            y: (0.5 - v) * planeH,
            z: (d - 0.35) * depthScale + 0.014,
            m,
          };
        };

        for (let gy = 0; gy < wGrid; gy++) {
          for (let gx = 0; gx < wGrid; gx++) {
            const u = gx / (wGrid - 1);
            const v = gy / (wGrid - 1);
            const p0 = sampleAt(u, v);
            if (p0.m >= 0.25) {
              nodePos.push(p0.x, p0.y, p0.z + 0.004);
              nodeMask.push(p0.m);
            }
            if (gx + 1 < wGrid) {
              const p1 = sampleAt((gx + 1) / (wGrid - 1), v);
              if (p0.m >= 0.2 && p1.m >= 0.2) {
                wPos.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z);
                wMask.push(p0.m, p1.m);
              }
            }
            if (gy + 1 < wGrid) {
              const p2 = sampleAt(u, (gy + 1) / (wGrid - 1));
              if (p0.m >= 0.2 && p2.m >= 0.2) {
                wPos.push(p0.x, p0.y, p0.z, p2.x, p2.y, p2.z);
                wMask.push(p0.m, p2.m);
              }
            }
          }
        }

        const wireGeom = new THREE.BufferGeometry();
        wireGeom.setAttribute('position', new THREE.Float32BufferAttribute(wPos, 3));
        wireGeom.setAttribute('aMask', new THREE.Float32BufferAttribute(wMask, 1));
        const wireMat = new THREE.ShaderMaterial({
          vertexShader: WIRE_VERT,
          fragmentShader: WIRE_FRAG,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          uniforms: {
            uTime: { value: 0 },
            uScanY: { value: 0.9 },
            uMode: { value: modeToUniform(modeRef.current) },
            uReveal: { value: introSkippedRef.current ? 1 : 0 },
            uPointerLocal: { value: new THREE.Vector2(0, 0) },
            uEcoBoost: { value: 0 },
            uPrimary: { value: new THREE.Color(paletteRef.current.primary) },
            uSecondary: { value: new THREE.Color(paletteRef.current.secondary) },
            uBeam: { value: new THREE.Color(paletteRef.current.beam) },
          },
        });
        const wireObj = new THREE.LineSegments(wireGeom, wireMat);
        rootGroup.add(wireObj);
        disposables.push(wireGeom, wireMat);

        // Glowing wireframe intersection vertex nodes
        const nodeGeom = new THREE.BufferGeometry();
        nodeGeom.setAttribute('position', new THREE.Float32BufferAttribute(nodePos, 3));
        nodeGeom.setAttribute('aColor', new THREE.Float32BufferAttribute(new Float32Array(nodeMask.length * 3).fill(1), 3));
        nodeGeom.setAttribute('aLum', new THREE.Float32BufferAttribute(nodeMask, 1));
        nodeGeom.setAttribute('aMask', new THREE.Float32BufferAttribute(nodeMask, 1));
        nodeGeom.setAttribute('aSeed', new THREE.Float32BufferAttribute(nodeMask, 1));
        const nodeMat = new THREE.ShaderMaterial({
          vertexShader: POINTS_VERT,
          fragmentShader: WIRE_FRAG.replace('varying float vY;', 'varying float vY;').replace(
            'void main() {',
            'void main() { if (length(gl_PointCoord - vec2(0.5)) > 0.5) discard;',
          ),
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          uniforms: {
            uTime: { value: 0 },
            uPixelRatio: { value: dpr },
            uPointSize: { value: isMobile ? 2.1 : 1.9 },
            uScanY: { value: 0.9 },
            uMode: { value: modeToUniform(modeRef.current) },
            uReveal: { value: introSkippedRef.current ? 1 : 0 },
            uPointerLocal: { value: new THREE.Vector2(0, 0) },
            uEcoBoost: { value: 0 },
            uPrimary: { value: new THREE.Color(paletteRef.current.primary) },
            uSecondary: { value: new THREE.Color(paletteRef.current.secondary) },
            uBeam: { value: new THREE.Color(paletteRef.current.beam) },
          },
        });
        // Keep wireframe nodes strictly synced through wireMat/ptMat uniforms
        const nodesObj = new THREE.Points(nodeGeom, nodeMat);
        rootGroup.add(nodesObj);
        disposables.push(nodeGeom, nodeMat);

        // 3. REAL 3D DEPTH-DISPLACED PHOTOGRAPHIC RELIEF SURFACE
        const sourceTex = new THREE.Texture(srcImg);
        sourceTex.colorSpace = THREE.SRGBColorSpace;
        sourceTex.needsUpdate = true;
        const depthTex = new THREE.Texture(depthImg);
        depthTex.needsUpdate = true;
        const maskTex = new THREE.Texture(maskImg);
        maskTex.needsUpdate = true;
        disposables.push(sourceTex, depthTex, maskTex);

        const surfSegs = isMobile ? 72 : 128;
        const surfGeom = new THREE.PlaneGeometry(planeW, planeH, surfSegs, surfSegs);
        const surfMat = new THREE.ShaderMaterial({
          vertexShader: SURFACE_VERT,
          fragmentShader: SURFACE_FRAG,
          transparent: true,
          uniforms: {
            uSourceMap: { value: sourceTex },
            uDepthMap: { value: depthTex },
            uMaskMap: { value: maskTex },
            uDepthScale: { value: depthScale },
            uScanY: { value: 0.9 },
            uMode: { value: modeToUniform(modeRef.current) },
            uReveal: { value: introSkippedRef.current ? 1 : 0 },
            uPhotoMix: { value: paletteRef.current.photoMix },
            uEcoBoost: { value: 0 },
            uPointerLocal: { value: new THREE.Vector2(0, 0) },
            uPrimary: { value: new THREE.Color(paletteRef.current.primary) },
            uSecondary: { value: new THREE.Color(paletteRef.current.secondary) },
            uBeam: { value: new THREE.Color(paletteRef.current.beam) },
          },
        });
        const surfObj = new THREE.Mesh(surfGeom, surfMat);
        rootGroup.add(surfObj);
        disposables.push(surfGeom, surfMat);

        // 4. VOLUMETRIC WHITE-HOT HORIZONTAL SCANNING BEAM (tapers cleanly inside viewport)
        const beamGeom = new THREE.PlaneGeometry(planeW * 1.02, 0.24);
        const beamMat = new THREE.ShaderMaterial({
          vertexShader: BEAM_VERT,
          fragmentShader: BEAM_FRAG,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          uniforms: {
            uSecondary: { value: new THREE.Color(paletteRef.current.secondary) },
            uBeam: { value: new THREE.Color(paletteRef.current.beam) },
            uIntensity: { value: 1.0 },
          },
        });
        const beamMesh = new THREE.Mesh(beamGeom, beamMat);
        beamMesh.position.z = 0.48;
        rootGroup.add(beamMesh);
        disposables.push(beamGeom, beamMat);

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
        let revealVal = introSkippedRef.current ? 1 : 0.08;
        let rotX = 0;
        let rotY = 0;
        let camX = 0;
        let camY = 0;

        unsubPointer = pointerEngine.subscribe((snap) => {
          if (disposed) return;
          const t = (performance.now() - startTs) / 1000;
          const eco = ecoStateRef.current;
          const ecoBoost = eco === 'speaking' ? 1.0 : eco === 'listening' ? 0.75 : eco === 'processing' ? 0.55 : 0;

          if (introSkippedRef.current && !introDone) {
            introDone = true;
            revealVal = 1.0;
          }
          revealVal = Math.min(1.0, revealVal + 0.028);
          if (revealVal >= 1.0 && !introDone) {
            introDone = true;
            onIntroCompleteRef.current?.();
          }

          // Smooth top-to-bottom continuous scanning cycle in Hybrid Scan (pauses slightly across face!)
          const speedMult = ecoBoost > 0 ? 1.45 : 1.0;
          const cycle = ((t * 0.14 * speedMult) % 1.0);
          // Smooth sweep from y = +1.05 down to y = -1.05, then softly resetting
          let scanY = 1.06 - cycle * 2.12;
          // In the very first ~1.5s of the intro, keep the beam right across mid-face so the layered
          // Photo / 3D Wireframe / Laser Beam / Point Cloud magic is immediately visible on arrival!
          if (!introDone && t < 1.2) {
            scanY = 0.08;
          } else if (modeRef.current === 'hybrid') {
            // Oscillate gently across head & torso so it never sits empty at bottom
            const osc = Math.sin(t * 0.55 * speedMult) * 0.5 + 0.5;
            scanY = THREE.MathUtils.lerp(-0.92, 0.88, osc);
          }

          // Bounded front-facing 3D mouse rotation (yaw ±15°, pitch ±10°) + camera parallax
          const targetYaw = snap.insideViewport ? snap.sx * 0.26 : 0;
          const targetPitch = snap.insideViewport ? -snap.sy * 0.17 : 0;
          rotY += (targetYaw - rotY) * 0.08;
          rotX += (targetPitch - rotX) * 0.08;
          camX += ((snap.insideViewport ? snap.sx * 0.16 : 0) - camX) * 0.07;
          camY += ((snap.insideViewport ? snap.sy * 0.11 : 0) - camY) * 0.07;

          const idleBreathY = Math.sin(t * 1.1) * 0.015;
          rootGroup.rotation.y = rotY;
          rootGroup.rotation.x = rotX;
          rootGroup.position.y = idleBreathY;
          camera.position.set(camX, 0.04 + camY, 3.85);
          camera.lookAt(0, 0.02, 0);

          const mUniform = modeToUniform(modeRef.current);
          const p = paletteRef.current;

          ptMat.uniforms.uTime.value = t;
          ptMat.uniforms.uScanY.value = scanY;
          ptMat.uniforms.uMode.value = mUniform;
          ptMat.uniforms.uReveal.value = revealVal;
          ptMat.uniforms.uEcoBoost.value = ecoBoost;
          ptMat.uniforms.uPointerLocal.value.set(snap.sx * 0.9, snap.sy * 0.9);
          ptMat.uniforms.uPrimary.value.set(p.primary);
          ptMat.uniforms.uSecondary.value.set(p.secondary);
          ptMat.uniforms.uBeam.value.set(p.beam);

          wireMat.uniforms.uTime.value = t;
          wireMat.uniforms.uScanY.value = scanY;
          wireMat.uniforms.uMode.value = mUniform;
          wireMat.uniforms.uReveal.value = revealVal;
          wireMat.uniforms.uEcoBoost.value = ecoBoost;
          wireMat.uniforms.uPointerLocal.value.set(snap.sx * 0.9, snap.sy * 0.9);
          wireMat.uniforms.uPrimary.value.set(p.primary);
          wireMat.uniforms.uSecondary.value.set(p.secondary);
          wireMat.uniforms.uBeam.value.set(p.beam);

          nodeMat.uniforms.uTime.value = t;
          nodeMat.uniforms.uScanY.value = scanY;
          nodeMat.uniforms.uMode.value = mUniform;
          nodeMat.uniforms.uReveal.value = revealVal;
          nodeMat.uniforms.uEcoBoost.value = ecoBoost;
          nodeMat.uniforms.uPointerLocal.value.set(snap.sx * 0.9, snap.sy * 0.9);
          nodeMat.uniforms.uPrimary.value.set(p.primary);
          nodeMat.uniforms.uSecondary.value.set(p.secondary);
          nodeMat.uniforms.uBeam.value.set(p.beam);

          surfMat.uniforms.uScanY.value = scanY;
          surfMat.uniforms.uMode.value = mUniform;
          surfMat.uniforms.uReveal.value = revealVal;
          surfMat.uniforms.uPhotoMix.value = p.photoMix;
          surfMat.uniforms.uEcoBoost.value = ecoBoost;
          surfMat.uniforms.uPointerLocal.value.set(snap.sx * 0.9, snap.sy * 0.9);
          surfMat.uniforms.uPrimary.value.set(p.primary);
          surfMat.uniforms.uSecondary.value.set(p.secondary);
          surfMat.uniforms.uBeam.value.set(p.beam);

          beamMesh.position.y = scanY;
          beamMat.uniforms.uSecondary.value.set(p.secondary);
          beamMat.uniforms.uBeam.value.set(p.beam);
          beamMat.uniforms.uIntensity.value =
            modeRef.current === 'hybrid'
              ? 0.95 + ecoBoost * 0.25
              : 0;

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
      ? 'h-[360px] w-full max-w-[500px] sm:h-[460px] lg:h-[520px]'
      : size === 'lg'
        ? 'h-[320px] w-full max-w-[420px] sm:h-[400px]'
        : 'h-[260px] w-full max-w-[300px]';

  const showOriginal = mode === 'original' || classicMode || reducedMotion || status === 'fallback';

  return (
    <div ref={hostRef} className={`relative mx-auto ${sizeClass}`} data-cursor="3D">
      {showOriginal ? (
        <div className="flex h-full w-full items-center justify-center">
          <img
            src={sourceUrl}
            alt="Emad Abdelhalim Ahmed (Emad Coder) portrait"
            className="h-full w-auto rounded-xl object-contain"
            style={{
              maskImage: 'radial-gradient(ellipse 68% 78% at 50% 48%, black 60%, transparent 100%)',
              WebkitMaskImage: 'radial-gradient(ellipse 68% 78% at 50% 48%, black 60%, transparent 100%)',
            }}
          />
        </div>
      ) : (
        <>
          <canvas
            ref={canvasRef}
            className="block h-full w-full"
            role="img"
            aria-label={`Interactive 3D depth-reconstructed portrait of Emad Coder (${pointCount > 0 ? `${pointCount.toLocaleString()} real 3D points` : 'loading depth map'})`}
          />
          {status === 'loading' && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center font-mono-tech text-[11px] text-[#38BDF8]">
              Reconstructing 3D depth mesh...
            </div>
          )}
        </>
      )}
    </div>
  );
}
