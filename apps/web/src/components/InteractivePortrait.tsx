import { ExternalLink, Scan, ShieldCheck } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { pointerEngine } from '../lib/pointerEngine.js';
import { useAppStore } from '../store/useAppStore.js';
import { PortraitDepthCanvas } from './three/PortraitDepthCanvas.js';

interface InteractivePortraitProps {
  imageUrl?: string;
  size?: 'md' | 'lg' | 'editorial';
}

export function InteractivePortrait({ imageUrl, size = 'lg' }: InteractivePortraitProps) {
  const { reducedMotion, classicMode, language } = useAppStore();
  const isAr = language === 'ar';
  const baseUrl = import.meta.env.BASE_URL;
  const fallbackLocal = `${baseUrl}images/emad-github-avatar.jpg`;
  const [src, setSrc] = useState(imageUrl || fallbackLocal);
  const [depthScan, setDepthScan] = useState(false);
  const [shaderFailed, setShaderFailed] = useState(false);
  const frameRef = useRef<HTMLDivElement>(null);
  const [glare, setGlare] = useState({ x: 50, y: 50 });

  useEffect(() => {
    if (imageUrl) setSrc(imageUrl);
  }, [imageUrl]);

  const handleFallback = useCallback(() => {
    setShaderFailed(true);
  }, []);

  // Unified global pointer tilt on the outer frame (subtle, natural, zero face warping)
  useEffect(() => {
    if (reducedMotion) return;
    return pointerEngine.subscribe((snap) => {
      if (!frameRef.current) return;
      const rx = snap.insideViewport ? -snap.sy * 5.2 : 0;
      const ry = snap.insideViewport ? snap.sx * 6.0 : 0;
      frameRef.current.style.transform = `perspective(1000px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
    });
  }, [reducedMotion]);

  const onLocalMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reducedMotion || !frameRef.current) return;
    const rect = frameRef.current.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 100;
    const ny = ((e.clientY - rect.top) / rect.height) * 100;
    setGlare({ x: nx, y: ny });
  };

  const useWebGLShader = !classicMode && !reducedMotion && !shaderFailed;
  const widthClass =
    size === 'editorial'
      ? 'max-w-md lg:max-w-[460px]'
      : size === 'lg'
        ? 'max-w-sm'
        : 'max-w-[260px]';

  return (
    <div className={`relative mx-auto w-full ${widthClass}`} data-cursor="VIEW">
      <div
        ref={frameRef}
        onMouseMove={onLocalMove}
        className="group relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[#0A0E17] p-2.5 shadow-2xl transition-transform duration-200 ease-out will-change-transform"
      >
        {/* Subtle Corner Telemetry Brackets */}
        <span className="pointer-events-none absolute left-2 top-2 z-20 h-4 w-4 border-l-2 border-t-2 border-[#377DFF]" />
        <span className="pointer-events-none absolute right-2 top-2 z-20 h-4 w-4 border-r-2 border-t-2 border-[#38BDF8]" />
        <span className="pointer-events-none absolute bottom-2 left-2 z-20 h-4 w-4 border-b-2 border-l-2 border-[#38BDF8]" />
        <span className="pointer-events-none absolute bottom-2 right-2 z-20 h-4 w-4 border-b-2 border-r-2 border-[#377DFF]" />

        <div className="relative aspect-square overflow-hidden rounded-xl bg-[#0D121D]">
          {useWebGLShader ? (
            <PortraitDepthCanvas
              src={src}
              alt="Emad Abdelhalim Ahmed (Emad Coder) interactive layered portrait"
              inspectDepth={depthScan}
              onFallback={handleFallback}
            />
          ) : (
            <img
              src={src}
              alt="Emad Abdelhalim Ahmed (Emad Coder) real profile photo"
              onError={() => {
                if (src !== fallbackLocal) setSrc(fallbackLocal);
              }}
              className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
            />
          )}

          {/* Pointer-responsive subtle glare layer */}
          {!reducedMotion && (
            <div
              className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
              style={{
                background: `radial-gradient(circle at ${glare.x}% ${glare.y}%, rgba(56,189,248,0.18), transparent 55%)`,
              }}
            />
          )}

          {/* Fallback grid overlay when WebGL shader is unavailable */}
          {!useWebGLShader && depthScan && (
            <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden" aria-hidden="true">
              <div
                className="h-full w-full opacity-35"
                style={{
                  backgroundImage:
                    'linear-gradient(to right, rgba(56,189,248,0.45) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.45) 1px, transparent 1px)',
                  backgroundSize: '20px 20px',
                }}
              />
              <div className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 bg-[#38BDF8] shadow-[0_0_16px_4px_rgba(56,189,248,0.85)]" />
            </div>
          )}

          <button
            type="button"
            onClick={() => setDepthScan(!depthScan)}
            aria-pressed={depthScan}
            className={`absolute right-3 top-3 z-20 inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-mono-tech text-[9px] uppercase backdrop-blur transition ${
              depthScan
                ? 'border-[#38BDF8] bg-[#38BDF8]/25 text-white'
                : 'border-white/20 bg-black/55 text-[#CBD5E1] hover:border-[#38BDF8]'
            }`}
          >
            <Scan className="h-3 w-3" />
            <span>
              {depthScan
                ? isAr ? 'إنهاء الفحص' : 'SCAN ON'
                : isAr ? 'فحص العمق' : 'DEPTH SCAN'}
            </span>
          </button>

          <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#06080C] via-[#06080C]/80 to-transparent p-3.5 pt-10">
            <div className="flex items-center justify-between gap-2 font-mono-tech text-[10px]">
              <span className="inline-flex items-center gap-1 font-medium text-[#34D399]">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                {isAr ? 'صورة GitHub الحقيقية' : 'VERIFIED GITHUB AVATAR'}
              </span>
              <a
                href="https://github.com/emadcode"
                target="_blank"
                rel="noreferrer"
                className="pointer-events-auto inline-flex items-center gap-1 font-medium text-[#60A5FA] hover:underline"
              >
                <span>@emadcode</span>
                <ExternalLink className="h-2.5 w-2.5 shrink-0" />
              </a>
            </div>
          </div>
        </div>

        {/* Minimal honest mode label */}
        <div className="mt-2 flex items-center justify-between px-1 font-mono-tech text-[10px] text-[var(--text-muted)]">
          <span>
            {useWebGLShader
              ? isAr
                ? 'تظليل WebGL · حماية كاملة لملامح الوجه'
                : 'WebGL depth parallax · Face-locked'
              : isAr
                ? 'وضع الصورة القياسي'
                : 'Standard portrait view'}
          </span>
          {depthScan && (
            <span className="text-[#38BDF8]">
              {isAr ? 'خريطة العمق مفعلة' : 'DEPTH FIELD'}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
