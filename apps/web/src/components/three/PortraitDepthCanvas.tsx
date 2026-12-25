import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { pointerEngine } from '../../lib/pointerEngine.js';
import { isWebGLAvailable } from '../../lib/webgl.js';
import { useAppStore } from '../../store/useAppStore.js';

interface PortraitDepthCanvasProps {
  src: string;
  alt: string;
  inspectDepth: boolean;
  onFallback?: () => void;
}

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  uniform sampler2D uTexture;
  uniform vec2 uPointer;
  uniform float uSpeed;
  uniform float uScroll;
  uniform float uTime;
  uniform float uInspectDepth;
  uniform float uLightMode;
  uniform float uReveal;
  varying vec2 vUv;

  // Soft procedural portrait depth field (0 = far wall background, 1 = foreground subject)
  float computeDepth(vec2 uv) {
    // Head + hair ellipse
    vec2 headDiff = (uv - vec2(0.50, 0.64)) / vec2(0.22, 0.28);
    float headMask = 1.0 - smoothstep(0.65, 1.15, length(headDiff));

    // Blazer shoulders & torso
    vec2 bodyDiff = (uv - vec2(0.50, 0.16)) / vec2(0.46, 0.42);
    float bodyMask = 1.0 - smoothstep(0.58, 1.06, length(bodyDiff));

    float silhouette = clamp(max(headMask, bodyMask * 0.92), 0.0, 1.0);
    return silhouette;
  }

  // Strict zero-distortion protection mask around eyes, glasses, nose, mouth
  float computeFaceProtection(vec2 uv) {
    vec2 f = (uv - vec2(0.50, 0.61)) / vec2(0.19, 0.24);
    return 1.0 - smoothstep(0.62, 1.08, length(f));
  }

  void main() {
    vec2 uv = vUv;
    float depth = computeDepth(uv);
    float faceLock = computeFaceProtection(uv);

    // Background parallax shifts smoothly opposite to pointer; face stays locked (0 warp)
    vec2 parallaxOffset = (1.0 - depth) * uPointer * vec2(0.022, 0.018);
    vec2 scrollOffset = vec2(0.0, (1.0 - depth) * uScroll * 0.014);
    float displacementMask = (1.0 - faceLock);
    vec2 sampleUv = clamp(uv - (parallaxOffset + scrollOffset) * displacementMask, 0.004, 0.996);

    vec3 color = texture2D(uTexture, sampleUv).rgb;

    // Subtle outer-edge chromatic atmosphere strictly outside the protected face zone
    float edgeMask = smoothstep(0.18, 0.52, depth) * (1.0 - smoothstep(0.55, 0.92, depth)) * displacementMask;
    float chromaAmt = edgeMask * (0.0022 + min(0.0035, uSpeed * 0.0018));
    if (chromaAmt > 0.0001) {
      float r = texture2D(uTexture, clamp(sampleUv + vec2(chromaAmt, 0.0), 0.002, 0.998)).r;
      float b = texture2D(uTexture, clamp(sampleUv - vec2(chromaAmt, 0.0), 0.002, 0.998)).b;
      color.r = mix(color.r, r, 0.65);
      color.b = mix(color.b, b, 0.65);
    }

    // Dynamic pointer-responsive studio key & cool rim lighting
    vec2 lightPos = vec2(0.5 + uPointer.x * 0.36, 0.52 + uPointer.y * 0.32);
    float lightDist = length(uv - lightPos);
    float keyLight = smoothstep(0.72, 0.05, lightDist);
    vec3 rimTint = mix(vec3(0.22, 0.74, 0.97), vec3(0.21, 0.49, 1.0), uLightMode);
    float rimIntensity = edgeMask * keyLight * mix(0.26, 0.14, uLightMode);
    color += rimTint * rimIntensity;
    color += vec3(0.95, 0.97, 1.0) * keyLight * (1.0 - depth) * mix(0.045, 0.025, uLightMode);

    // Subtle vignette framing
    float vig = 1.0 - smoothstep(0.45, 0.95, length(uv - vec2(0.5, 0.5)) * 1.15);
    color *= mix(0.92, 1.0, vig);

    // Optional Depth Inspection Mode (honest depth-field telemetry visualization)
    if (uInspectDepth > 0.01) {
      vec3 depthCol = mix(vec3(0.03, 0.07, 0.14), vec3(0.22, 0.74, 0.97), depth);
      float contour = smoothstep(0.02, 0.0, abs(fract(depth * 8.0) - 0.5));
      depthCol += vec3(0.45, 0.88, 1.0) * contour * 0.22;

      float scanY = fract(uTime * 0.22);
      float scanLine = smoothstep(0.018, 0.0, abs(uv.y - scanY));
      depthCol += vec3(0.22, 0.88, 1.0) * scanLine * 0.85;

      // Subtle dashed oval outline indicating facial zero-warp lock zone
      float lockRing = smoothstep(0.025, 0.0, abs(length((uv - vec2(0.50, 0.61)) / vec2(0.19, 0.24)) - 1.0));
      depthCol += vec3(0.20, 0.85, 0.60) * lockRing * 0.55;

      // Grid overlay
      vec2 g = abs(fract(uv * 16.0 - 0.5) - 0.5) / 0.025;
      float grid = 1.0 - min(min(g.x, g.y), 1.0);
      depthCol += vec3(0.22, 0.74, 0.97) * grid * 0.14;

      color = mix(color, mix(color * 0.45, depthCol, 0.78), uInspectDepth);
    }

    // Cinematic smooth fade-in reveal on mount (always settles strictly at 1.0)
    float revealAlpha = clamp(uReveal, 0.0, 1.0);
    gl_FragColor = vec4(color, revealAlpha);
  }
`;

export function PortraitDepthCanvas({
  src,
  alt,
  inspectDepth,
  onFallback,
}: PortraitDepthCanvasProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const inspectRef = useRef(inspectDepth ? 1 : 0);
  const [ready, setReady] = useState(false);
  const [inView, setInView] = useState(false);
  const { theme } = useAppStore();
  const lightModeRef = useRef(theme === 'light' ? 1 : 0);

  useEffect(() => {
    inspectRef.current = inspectDepth ? 1 : 0;
  }, [inspectDepth]);

  useEffect(() => {
    lightModeRef.current = theme === 'light' ? 1 : 0;
  }, [theme]);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const obs = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { rootMargin: '120px' },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    if (!inView || !hostRef.current) return;
    if (!isWebGLAvailable()) {
      onFallback?.();
      return;
    }

    const host = hostRef.current;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'default',
      });
    } catch {
      onFallback?.();
      return;
    }

    const width = Math.max(host.clientWidth, 1);
    const height = Math.max(host.clientHeight, 1);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.className = 'h-full w-full block';
    renderer.domElement.setAttribute('role', 'img');
    renderer.domElement.setAttribute('aria-label', alt);
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const uniforms = {
      uTexture: { value: null as THREE.Texture | null },
      uPointer: { value: new THREE.Vector2(0, 0) },
      uSpeed: { value: 0 },
      uScroll: { value: 0 },
      uTime: { value: 0 },
      uInspectDepth: { value: inspectRef.current },
      uLightMode: { value: lightModeRef.current },
      uReveal: { value: 0 },
    };

    const material = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      transparent: true,
    });
    const geometry = new THREE.PlaneGeometry(2, 2);
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    let disposed = false;
    let lastInspect = inspectRef.current;
    let lastReveal = 0.25;
    const startTs = performance.now();

    const drawNow = (px: number, py: number, speed: number, scroll: number) => {
      if (disposed || !uniforms.uTexture.value) return;
      const t = (performance.now() - startTs) / 1000;
      uniforms.uTime.value = t;
      uniforms.uPointer.value.set(px, py);
      uniforms.uSpeed.value = speed;
      uniforms.uScroll.value = scroll;
      lastInspect += (inspectRef.current - lastInspect) * 0.16;
      uniforms.uInspectDepth.value = lastInspect;
      uniforms.uLightMode.value = lightModeRef.current;
      lastReveal = Math.min(1.0, lastReveal + 0.08);
      uniforms.uReveal.value = lastReveal;
      renderer.render(scene, camera);
    };

    const loader = new THREE.TextureLoader();
    const isSameOrigin = src.startsWith('/') || src.startsWith(window.location.origin) || !/^https?:\/\//i.test(src);
    if (!isSameOrigin) {
      loader.setCrossOrigin('anonymous');
    }
    loader.load(
      src,
      (tex) => {
        if (disposed) {
          tex.dispose();
          return;
        }
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.needsUpdate = true;
        uniforms.uTexture.value = tex;
        setReady(true);
        const snap = pointerEngine.getSnapshot();
        drawNow(snap.insideViewport ? snap.sx : 0, snap.insideViewport ? snap.sy : 0, snap.speed, snap.scrollProgress);
      },
      undefined,
      () => {
        if (!disposed) onFallback?.();
      },
    );

    const onResize = () => {
      if (!host) return;
      const w = Math.max(host.clientWidth, 1);
      const h = Math.max(host.clientHeight, 1);
      renderer.setSize(w, h, false);
    };
    window.addEventListener('resize', onResize, { passive: true });

    const unsub = pointerEngine.subscribe((snap) => {
      drawNow(
        snap.insideViewport ? snap.sx : 0,
        snap.insideViewport ? snap.sy : 0,
        snap.speed,
        snap.scrollProgress,
      );
    });

    return () => {
      disposed = true;
      unsub();
      window.removeEventListener('resize', onResize);
      if (uniforms.uTexture.value) uniforms.uTexture.value.dispose();
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, [inView, src, alt, onFallback]);

  return (
    <div ref={hostRef} className="relative h-full w-full overflow-hidden">
      {!ready && (
        <img
          src={src}
          alt={alt}
          className="h-full w-full object-cover object-top"
        />
      )}
    </div>
  );
}
