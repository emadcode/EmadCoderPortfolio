import { useEffect, useRef } from 'react';
import { useAppStore } from '../store/useAppStore.js';

export type EcoVisualState =
  | 'standby'
  | 'listening'
  | 'processing'
  | 'speaking'
  | 'interrupted'
  | 'disconnected'
  | 'error';

interface EcoCoreCanvasProps {
  state: EcoVisualState;
  /** REAL audio energy level in [0, 1] from AnalyserNode or active speech cadence */
  audioLevel: number;
  size?: number;
}

const STATE_COLORS: Record<EcoVisualState, string> = {
  standby: '#38BDF8',
  listening: '#22D3EE',
  processing: '#60A5FA',
  speaking: '#377DFF',
  interrupted: '#F59E0B',
  disconnected: '#64748B',
  error: '#EF4444',
};

/**
 * Calm cinematic central energy core & circular waveform.
 * Strictly faithful to real state: never animates a listening waveform when mic is inactive.
 * Pauses when document is hidden or reduced-motion is enabled.
 */
export function EcoCoreCanvas({ state, audioLevel, size = 136 }: EcoCoreCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef(state);
  const levelRef = useRef(audioLevel);
  const reducedMotion = useAppStore((s) => s.reducedMotion);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    levelRef.current = audioLevel;
  }, [audioLevel]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.scale(dpr, dpr);

    let raf = 0;
    let smoothedLevel = 0;
    let t = 0;
    let stopped = false;

    const drawFrame = () => {
      const st = stateRef.current;
      const color = STATE_COLORS[st];
      const isActiveAudio = st === 'listening' || st === 'speaking';
      const targetLvl = isActiveAudio ? Math.max(0, Math.min(1, levelRef.current)) : 0;
      smoothedLevel += (targetLvl - smoothedLevel) * 0.22;

      ctx.clearRect(0, 0, size, size);
      const cx = size / 2;
      const cy = size / 2;
      const baseR = size * 0.28;

      // Soft ambient halo
      const halo = ctx.createRadialGradient(cx, cy, baseR * 0.4, cx, cy, size * 0.49);
      halo.addColorStop(0, `${color}33`);
      halo.addColorStop(0.6, `${color}12`);
      halo.addColorStop(1, 'transparent');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.49, 0, Math.PI * 2);
      ctx.fill();

      // Circular waveform bars (ONLY reactive when real mic/speech energy exists)
      const bars = 48;
      ctx.strokeStyle = `${color}${st === 'disconnected' ? '45' : 'CC'}`;
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      for (let i = 0; i < bars; i++) {
        const angle = (i / bars) * Math.PI * 2;
        const harmonic =
          isActiveAudio
            ? Math.sin(angle * 6 + t * 4.5) * 0.5 + 0.5
            : 0;
        const barLen = isActiveAudio
          ? 2 + smoothedLevel * 18 * (0.45 + harmonic * 0.85)
          : st === 'processing' && !reducedMotion
            ? 2 + Math.max(0, Math.sin(angle * 3 - t * 3.8)) * 5
            : 1.5;
        const r0 = baseR + 9;
        const r1 = r0 + barLen;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(angle) * r0, cy + Math.sin(angle) * r0);
        ctx.lineTo(cx + Math.cos(angle) * r1, cy + Math.sin(angle) * r1);
        ctx.stroke();
      }

      // Outer calm precision ring
      ctx.strokeStyle = `${color}55`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, baseR + 4, 0, Math.PI * 2);
      ctx.stroke();

      // Processing rotating arc
      if (st === 'processing' && !reducedMotion) {
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, baseR + 4, t * 2.2, t * 2.2 + Math.PI * 0.75);
        ctx.stroke();
      }

      // Central core orb
      const breathe = st === 'disconnected' || reducedMotion ? 0 : Math.sin(t * 1.4) * 1.2;
      const coreR = baseR * 0.72 + smoothedLevel * 7 + breathe;
      const orb = ctx.createRadialGradient(cx - 4, cy - 4, 2, cx, cy, coreR);
      orb.addColorStop(0, st === 'disconnected' ? '#475569' : '#E0F2FE');
      orb.addColorStop(0.45, color);
      orb.addColorStop(1, '#080D16');
      ctx.fillStyle = orb;
      ctx.beginPath();
      ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
      ctx.fill();
    };

    if (reducedMotion) {
      drawFrame();
      return;
    }

    const loop = () => {
      if (stopped) return;
      if (!document.hidden) {
        t += 0.028;
        drawFrame();
      }
      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
    };
  }, [size, state, reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: size, height: size }}
      aria-hidden="true"
      className="block shrink-0"
    />
  );
}
