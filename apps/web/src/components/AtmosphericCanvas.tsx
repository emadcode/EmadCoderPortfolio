import { useEffect, useRef } from 'react';
import { pointerEngine } from '../lib/pointerEngine.js';
import { useAppStore } from '../store/useAppStore.js';

export function AtmosphericCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { reducedMotion, theme } = useAppStore();

  useEffect(() => {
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
      t += reducedMotion ? 0 : 0.004;
      const isLight = theme === 'light';
      ctx.clearRect(0, 0, width, height);

      // Base ambient wash
      ctx.fillStyle = isLight ? '#F2F5FA' : '#06080C';
      ctx.fillRect(0, 0, width, height);

      // Subtle architectural dot/grid PCB matrix
      const step = 48;
      ctx.fillStyle = isLight ? 'rgba(37, 99, 235, 0.08)' : 'rgba(55, 125, 255, 0.1)';
      for (let x = 0; x < width; x += step) {
        for (let y = 0; y < height; y += step) {
          ctx.fillRect(x, y, 1.5, 1.5);
        }
      }

      // Drifting cobalt nebula glow
      const cx1 = width * (0.72 + Math.sin(t * 0.9) * 0.07);
      const cy1 = height * (0.35 + Math.cos(t * 0.7) * 0.07);
      const g1 = ctx.createRadialGradient(cx1, cy1, 0, cx1, cy1, Math.max(width, height) * 0.55);
      g1.addColorStop(0, isLight ? 'rgba(55, 125, 255, 0.12)' : 'rgba(55, 125, 255, 0.2)');
      g1.addColorStop(0.5, isLight ? 'rgba(56, 189, 248, 0.04)' : 'rgba(14, 116, 144, 0.07)');
      g1.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, width, height);

      // Drifting warm amber balance
      const cx2 = width * (0.2 + Math.cos(t * 0.6) * 0.06);
      const cy2 = height * (0.78 + Math.sin(t * 0.8) * 0.05);
      const g2 = ctx.createRadialGradient(cx2, cy2, 0, cx2, cy2, Math.max(width, height) * 0.45);
      g2.addColorStop(0, isLight ? 'rgba(217, 119, 6, 0.06)' : 'rgba(245, 158, 11, 0.11)');
      g2.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, width, height);

      // Unified pointer-responsive environmental light halo
      if (!reducedMotion) {
        const radius = 260 + Math.min(90, speed * 55);
        const gp = ctx.createRadialGradient(mx, my, 0, mx, my, radius);
        gp.addColorStop(0, isLight ? 'rgba(55, 125, 255, 0.08)' : 'rgba(56, 189, 248, 0.11)');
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
  }, [reducedMotion, theme]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
    />
  );
}
