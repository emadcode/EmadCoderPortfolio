import { useEffect, useRef } from 'react';
import { useAppStore } from '../store/useAppStore.js';

export function AtmosphericCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { reducedMotion, theme } = useAppStore();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);
    let mx = width * 0.65;
    let my = height * 0.4;
    let tx = mx;
    let ty = my;
    let t = 0;

    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    const onMove = (e: PointerEvent) => {
      tx = e.clientX;
      ty = e.clientY;
    };

    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('pointermove', onMove, { passive: true });

    const draw = () => {
      t += reducedMotion ? 0 : 0.004;
      mx += (tx - mx) * 0.06;
      my += (ty - my) * 0.06;

      const isLight = theme === 'light';
      ctx.clearRect(0, 0, width, height);

      // Base ambient wash
      ctx.fillStyle = isLight ? '#F2F5FA' : '#06080C';
      ctx.fillRect(0, 0, width, height);

      // Subtle architectural dot/grid PCB matrix
      const step = 48;
      ctx.fillStyle = isLight ? 'rgba(37, 99, 235, 0.09)' : 'rgba(55, 125, 255, 0.11)';
      for (let x = 0; x < width; x += step) {
        for (let y = 0; y < height; y += step) {
          ctx.fillRect(x, y, 1.5, 1.5);
        }
      }

      // Drifting cobalt nebula blob
      const cx1 = width * (0.72 + Math.sin(t * 0.9) * 0.08);
      const cy1 = height * (0.35 + Math.cos(t * 0.7) * 0.08);
      const g1 = ctx.createRadialGradient(cx1, cy1, 0, cx1, cy1, Math.max(width, height) * 0.55);
      g1.addColorStop(0, isLight ? 'rgba(55, 125, 255, 0.14)' : 'rgba(55, 125, 255, 0.22)');
      g1.addColorStop(0.5, isLight ? 'rgba(56, 189, 248, 0.05)' : 'rgba(14, 116, 144, 0.08)');
      g1.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, width, height);

      // Drifting copper trace warmth
      const cx2 = width * (0.2 + Math.cos(t * 0.6) * 0.07);
      const cy2 = height * (0.78 + Math.sin(t * 0.8) * 0.06);
      const g2 = ctx.createRadialGradient(cx2, cy2, 0, cx2, cy2, Math.max(width, height) * 0.45);
      g2.addColorStop(0, isLight ? 'rgba(217, 119, 6, 0.08)' : 'rgba(245, 158, 11, 0.13)');
      g2.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, width, height);

      // Pointer-responsive light halo
      if (!reducedMotion) {
        const gp = ctx.createRadialGradient(mx, my, 0, mx, my, 280);
        gp.addColorStop(0, isLight ? 'rgba(55, 125, 255, 0.09)' : 'rgba(56, 189, 248, 0.11)');
        gp.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = gp;
        ctx.fillRect(0, 0, width, height);
      }

      if (!reducedMotion) {
        rafId = requestAnimationFrame(draw);
      }
    };

    draw();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onMove);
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
