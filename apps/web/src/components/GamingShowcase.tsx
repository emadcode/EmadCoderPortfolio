import { ChevronLeft, ChevronRight, Gamepad2, Maximize2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { pointerEngine } from '../lib/pointerEngine.js';
import { playTick } from '../lib/sound.js';
import { useAppStore } from '../store/useAppStore.js';

export interface ShowcaseGame {
  slug: string;
  title: string;
  platform: string;
  genre: string;
  releaseYear?: string;
  taglineEn?: string;
  taglineAr?: string;
  description_en: string;
  description_ar: string;
  accent_color: string;
  coverImage?: string;
  heroImage?: string;
}

interface GamingShowcaseProps {
  games: ShowcaseGame[];
  showLoungeLink?: boolean;
  onSelectSlug?: (slug: string) => void;
  activeSlug?: string;
}

export function GamingShowcase({
  games,
  showLoungeLink = false,
  onSelectSlug,
  activeSlug,
}: GamingShowcaseProps) {
  const { language, soundEnabled, reducedMotion } = useAppStore();
  const isAr = language === 'ar';
  const [internalIdx, setInternalIdx] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const activeCardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (reducedMotion) return;
    return pointerEngine.subscribe((snap) => {
      if (!activeCardRef.current) return;
      const rx = snap.insideViewport ? -snap.sy * 5.5 : 0;
      const ry = snap.insideViewport ? snap.sx * 6.5 : 0;
      activeCardRef.current.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
    });
  }, [reducedMotion]);

  const controlledIdx = activeSlug ? games.findIndex((g) => g.slug === activeSlug) : -1;
  const activeIdx = controlledIdx >= 0 ? controlledIdx : internalIdx;
  const current = games[activeIdx] ?? games[0];

  const selectIndex = (nextIdx: number) => {
    if (games.length === 0) return;
    const wrapped = (nextIdx + games.length) % games.length;
    setInternalIdx(wrapped);
    onSelectSlug?.(games[wrapped].slug);
    playTick(soundEnabled, 460);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && modalOpen) setModalOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modalOpen]);

  if (!current) return null;

  const assetUrl = (p?: string) => (p ? `${import.meta.env.BASE_URL}${p.replace(/^\//, '')}` : '');

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#222836] bg-[#07090F]">
      {/* Crossfading Full-Bleed Hero Artwork Backdrop */}
      {games.map((g) =>
        g.heroImage ? (
          <img
            key={g.slug}
            src={assetUrl(g.heroImage)}
            alt=""
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${
              g.slug === current.slug ? 'opacity-45 scale-105' : 'opacity-0 scale-100'
            }`}
          />
        ) : null,
      )}
      {/* Cinematic Vignette */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#07090F]/95 via-[#07090F]/75 to-[#07090F]/55" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#07090F] via-transparent to-[#07090F]/40" />

      {/* Top Controller Meta Bar */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-6 py-4 font-mono-tech text-[11px]">
        <div className="flex flex-wrap items-center gap-3 text-[#C8CDD4]">
          <Gamepad2 className="h-4 w-4" style={{ color: current.accent_color }} />
          <span className="uppercase tracking-wider text-white">OFF THE CLOCK</span>
          <span className="text-white/30">·</span>
          <span>PC &amp; PlayStation</span>
          <span className="text-white/30">·</span>
          <span>{games.length} Favorites</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => selectIndex(activeIdx - 1)}
            aria-label="Previous game"
            className="rounded-full border border-white/20 bg-black/40 p-1.5 text-white hover:border-[#377DFF]"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span dir="ltr" className="min-w-[44px] text-center text-white/80">
            {String(activeIdx + 1).padStart(2, '0')} / {String(games.length).padStart(2, '0')}
          </span>
          <button
            type="button"
            onClick={() => selectIndex(activeIdx + 1)}
            aria-label="Next game"
            className="rounded-full border border-white/20 bg-black/40 p-1.5 text-white hover:border-[#377DFF]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Main Split: Editorial Game Info + 3D Fanned Official Covers */}
      <div className="relative z-10 grid items-center gap-10 px-6 py-10 sm:px-10 lg:grid-cols-12 lg:py-14">
        <div className="space-y-5 lg:col-span-5">
          <div className="flex flex-wrap items-center gap-2 font-mono-tech text-xs">
            <span
              className="rounded px-2 py-0.5 font-semibold text-white"
              style={{ backgroundColor: current.accent_color }}
            >
              {current.genre}
            </span>
            {current.releaseYear && (
              <span className="text-[#C8CDD4]">{current.releaseYear}</span>
            )}
          </div>

          <h3 className="font-display text-3xl font-bold leading-tight text-white sm:text-5xl">
            {current.title}
          </h3>

          {(current.taglineEn || current.taglineAr) && (
            <p className="font-display text-lg font-medium" style={{ color: current.accent_color }}>
              {isAr ? current.taglineAr || current.taglineEn : current.taglineEn}
            </p>
          )}

          <p className="text-sm leading-relaxed text-[#CBD5E1]">
            {isAr ? current.description_ar : current.description_en}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-md border border-white/25 bg-white/10 px-4 py-2 font-mono-tech text-xs font-semibold text-white backdrop-blur hover:border-white"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              <span>{isAr ? 'معاينة كاملة' : 'Fullscreen Art'}</span>
            </button>
            {showLoungeLink && (
              <Link
                to="/gaming"
                className="inline-flex items-center gap-2 rounded-md bg-[#377DFF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#5390FF]"
              >
                <Gamepad2 className="h-3.5 w-3.5" />
                <span>{isAr ? 'ادخل غرفة الألعاب 3D' : 'Open 3D Gaming Lounge'}</span>
              </Link>
            )}
          </div>
        </div>

        {/* Interactive 3D Fanned Cover Deck */}
        <div
          className="relative flex min-h-[340px] items-center justify-center lg:col-span-7"
          style={{ perspective: '1200px' }}
        >
          <div
            ref={activeCardRef}
            className="relative flex h-[320px] w-full max-w-xl items-center justify-center transition-transform duration-150 ease-out will-change-transform"
            style={{ transformStyle: 'preserve-3d' }}
          >
            {games.map((game, idx) => {
              let offset = idx - activeIdx;
              if (offset > games.length / 2) offset -= games.length;
              if (offset < -games.length / 2) offset += games.length;
              const isActive = offset === 0;
              const translateX = offset * 118;
              const rotateY = -offset * 20;
              const rotateZ = offset * 4;
              const scale = isActive ? 1.05 : 0.78;
              const zIndex = isActive ? 30 : 20 - Math.abs(offset);
              const opacity = Math.abs(offset) > 2 ? 0 : isActive ? 1 : 0.6;

              return (
                <button
                  key={game.slug}
                  type="button"
                  onClick={() => selectIndex(idx)}
                  aria-label={`Select ${game.title}`}
                  style={{
                    transform: `translateX(${translateX}px) translateZ(${isActive ? 60 : -40}px) rotateY(${rotateY}deg) rotateZ(${rotateZ}deg) scale(${scale})`,
                    zIndex,
                    opacity,
                    boxShadow: isActive ? `0 25px 60px -15px ${game.accent_color}88` : '0 15px 30px rgba(0,0,0,0.6)',
                  }}
                  className="absolute h-[290px] w-[205px] overflow-hidden rounded-xl border border-white/25 bg-[#111520] transition-all duration-500 ease-out focus-visible:ring-2 focus-visible:ring-[#377DFF]"
                >
                  {game.coverImage ? (
                    <img
                      src={assetUrl(game.coverImage)}
                      alt={game.title}
                      className={`h-full w-full ${
                        game.slug === 'pragmata' ? 'object-contain bg-[#090D16]' : 'object-cover'
                      }`}
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center p-4 text-center font-display font-bold text-white">
                      {game.title}
                    </div>
                  )}
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent p-3 text-left">
                    <p className="truncate font-display text-xs font-bold text-white">{game.title}</p>
                    <p className="font-mono-tech text-[10px] text-white/75">{game.platform}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Quick-Select Thumbnail Strip */}
      <div className="relative z-10 grid grid-cols-2 gap-2 border-t border-white/10 bg-black/45 p-3 sm:grid-cols-4">
        {games.map((g, idx) => (
          <button
            key={g.slug}
            type="button"
            onClick={() => selectIndex(idx)}
            className={`flex items-center gap-2.5 rounded-lg border px-2.5 py-2 text-left transition ${
              idx === activeIdx
                ? 'border-white/50 bg-white/15'
                : 'border-white/10 bg-white/[0.03] opacity-75 hover:opacity-100'
            }`}
          >
            {g.coverImage && (
              <img
                src={assetUrl(g.coverImage)}
                alt=""
                className="h-10 w-8 shrink-0 rounded object-cover"
              />
            )}
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-white">{g.title}</p>
              <p className="truncate font-mono-tech text-[10px] text-white/60">{g.genre}</p>
            </div>
          </button>
        ))}
      </div>

      {/* Fullscreen Game Detail Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label={current.title}
        >
          <div className="relative w-full max-w-5xl overflow-hidden rounded-2xl border border-white/15 bg-[#0A0D14] shadow-2xl">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              aria-label="Close fullscreen preview"
              className="absolute right-4 top-4 z-20 rounded-full bg-black/70 p-2 text-white hover:bg-[#377DFF]"
            >
              <X className="h-5 w-5" />
            </button>
            <div className="relative aspect-[16/9] w-full overflow-hidden">
              {current.heroImage && (
                <img
                  src={assetUrl(current.heroImage)}
                  alt={current.title}
                  className="h-full w-full object-cover"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#0A0D14] via-transparent to-black/20" />
              <div className="absolute bottom-6 left-6 right-6 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <span
                    className="rounded px-2 py-0.5 font-mono-tech text-xs font-bold text-white"
                    style={{ backgroundColor: current.accent_color }}
                  >
                    {current.platform} · {current.genre}
                  </span>
                  <h3 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">
                    {current.title}
                  </h3>
                  <p className="mt-1 max-w-2xl text-sm text-[#CBD5E1]">
                    {isAr ? current.description_ar : current.description_en}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
