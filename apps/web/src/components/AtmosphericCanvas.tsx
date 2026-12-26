import { useEffect, useRef, useState } from 'react';
import { pointerEngine } from '../lib/pointerEngine.js';
import { useAppStore } from '../store/useAppStore.js';

/**
 * Adaptive atmospheric backdrop:
 * - Mobile / coarse pointer: zero-JS lightweight CSS gradient + grid layer (.mobile-ambient).
 * - Desktop fine pointer: subtle 2D canvas synced to pointerEngine, pauses when tab is hidden.
 */
export function AtmosphericCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { reducedMotion, theme } = useAppStore();
  const [useStaticCss, setUseStaticCss] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px), (pointer: coarse)');
    const sync = () => setUseStaticCss(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    if (useStaticCss) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);
    let t = 0;

    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', onResize, { passive: true });

    const renderFrame = (mx: number, my: number, speed: number) => {
      if (document.hidden) return;
      t += reducedMotion ? 0 : 0.0036;
      const isLight = theme === 'light';
      ctx.clearRect(0, 0, width, height);

      // Base ambient wash
      ctx.fillStyle = isLight ? '#F4F6FA' : '#07090D';
      ctx.fillRect(0, 0, width, height);

      // Architectural dot PCB matrix
      const step = 48;
      ctx.fillStyle = isLight ? 'rgba(37, 99, 235, 0.07)' : 'rgba(55, 125, 255, 0.085)';
      for (let x = 0; x < width; x += step) {
        for (let y = 0; y < height; y += step) {
          ctx.fillRect(x, y, 1.5, 1.5);
        }
      }

      // Drifting cobalt glow
      const cx1 = width * (0.72 + Math.sin(t * 0.9) * 0.06);
      const cy1 = height * (0.34 + Math.cos(t * 0.7) * 0.06);
      const g1 = ctx.createRadialGradient(cx1, cy1, 0, cx1, cy1, Math.max(width, height) * 0.52);
      g1.addColorStop(0, isLight ? 'rgba(37, 99, 235, 0.1)' : 'rgba(55, 125, 255, 0.18)');
      g1.addColorStop(0.55, isLight ? 'rgba(56, 189, 248, 0.03)' : 'rgba(14, 116, 144, 0.06)');
      g1.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, width, height);

      // Subtle warm amber counterweight
      const cx2 = width * (0.18 + Math.cos(t * 0.6) * 0.05);
      const cy2 = height * (0.78 + Math.sin(t * 0.8) * 0.04);
      const g2 = ctx.createRadialGradient(cx2, cy2, 0, cx2, cy2, Math.max(width, height) * 0.42);
      g2.addColorStop(0, isLight ? 'rgba(180, 83, 9, 0.05)' : 'rgba(245, 158, 11, 0.09)');
      g2.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, width, height);

      // Pointer-responsive environmental light halo
      if (!reducedMotion) {
        const radius = 240 + Math.min(80, speed * 50);
        const gp = ctx.createRadialGradient(mx, my, 0, mx, my, radius);
        gp.addColorStop(0, isLight ? 'rgba(37, 99, 235, 0.07)' : 'rgba(56, 189, 248, 0.095)');
        gp.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = gp;
        ctx.fillRect(0, 0, width, height);
      }
    };

    if (reducedMotion) {
      renderFrame(width * 0.65, height * 0.4, 0);
      return () => {
        window.removeEventListener('resize', onResize);
      };
    }

    const unsub = pointerEngine.subscribe((snap) => {
      const mx = ((snap.sx + 1) * 0.5) * width;
      const my = ((1 - snap.sy) * 0.5) * height;
      renderFrame(mx, my, snap.speed);
    });

    return () => {
      unsub();
      window.removeEventListener('resize', onResize);
    };
  }, [reducedMotion, theme, useStaticCss]);

  if (useStaticCss) {
    return <div className="mobile-ambient" aria-hidden="true" />;
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
    />
  );
}
