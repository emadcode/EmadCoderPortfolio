import { VERIFIED_GAMING_LIBRARY } from '@emadcoder/shared/core';
import { ChevronLeft, ChevronRight, Gamepad2, Maximize2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { playTick } from '../lib/sound.js';
import { useAppStore } from '../store/useAppStore.js';

export interface ShowcaseGame {
  slug: string;
  title: string;
  platform: string;
  platformAr?: string;
  genre: string;
  genreAr?: string;
  releaseYear?: string;
  releaseStatusEn?: string;
  releaseStatusAr?: string;
  artworkOrientation?: 'landscape' | 'portrait';
  taglineEn?: string;
  taglineAr?: string;
  summaryEn?: string;
  summaryAr?: string;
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
    if (!modalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModalOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modalOpen]);

  if (!current) return null;

  const assetUrl = (p?: string) => (p ? `${import.meta.env.BASE_URL}${p.replace(/^\//, '')}` : '');

  const seed = VERIFIED_GAMING_LIBRARY.find((s) => s.slug === current.slug);
  const orientation = current.artworkOrientation ?? seed?.artworkOrientation ?? 'portrait';
  const isLandscape = orientation === 'landscape';
  const activeArtwork = isLandscape
    ? assetUrl(current.heroImage || seed?.heroImage || current.coverImage)
    : assetUrl(current.coverImage || seed?.coverImage || current.heroImage);
  const genreLabel = isAr ? current.genreAr || seed?.genreAr || current.genre : current.genre;
  const platformLabel = isAr
    ? current.platformAr || seed?.platformAr || current.platform
    : current.platform;
  const releaseLabel = isAr
    ? current.releaseStatusAr || seed?.releaseStatusAr || current.releaseYear || ''
    : current.releaseStatusEn || seed?.releaseStatusEn || current.releaseYear || '';
  const summaryText = isAr
    ? current.summaryAr || seed?.summaryAr || current.description_ar
    : current.summaryEn || seed?.summaryEn || current.description_en;

  const handleStripKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      selectIndex(isAr ? activeIdx - 1 : activeIdx + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      selectIndex(isAr ? activeIdx + 1 : activeIdx - 1);
    }
  };

  const PrevIcon = isAr ? ChevronRight : ChevronLeft;
  const NextIcon = isAr ? ChevronLeft : ChevronRight;

  return (
    <section
      aria-label={isAr ? 'ألعابي المفضلة' : 'Favorite Games'}
      className="overflow-hidden rounded-2xl border border-[var(--hairline-strong)] bg-[var(--bg-surface)]"
    >
      {/* Clean Header Bar (localized heading, platform, counter, prev/next) */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--hairline)] bg-[var(--bg-elevated)]/70 px-5 py-3.5 sm:px-6">
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <Gamepad2 className="h-4 w-4 text-[var(--accent-text)]" aria-hidden="true" />
          <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
            {isAr ? 'ألعابي المفضلة' : 'Favorite Games'}
          </h2>
          <span className="text-[var(--text-muted)]" aria-hidden="true">·</span>
          <span className="text-[var(--text-secondary)]">{platformLabel}</span>
        </div>

        <div className="flex items-center gap-2 font-mono-tech text-[11px]">
          <button
            type="button"
            onClick={() => selectIndex(activeIdx - 1)}
            aria-label={isAr ? 'اللعبة السابقة' : 'Previous game'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--hairline-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] transition hover:border-[var(--accent)]"
          >
            <PrevIcon className="h-4 w-4" aria-hidden="true" />
          </button>
          <span dir="ltr" className="min-w-[46px] text-center text-[var(--text-secondary)]">
            {`${String(activeIdx + 1).padStart(2, '0')} / ${String(games.length).padStart(2, '0')}`}
          </span>
          <button
            type="button"
            onClick={() => selectIndex(activeIdx + 1)}
            aria-label={isAr ? 'اللعبة التالية' : 'Next game'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--hairline-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] transition hover:border-[var(--accent)]"
          >
            <NextIcon className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Main Split: Ordered Title -> Artwork -> Selector -> Actions on mobile; Clean 2-col on desktop */}
      <div className="grid grid-cols-1 gap-6 p-5 sm:p-8 lg:grid-cols-12 lg:items-center lg:gap-10">
        {/* Title, Metadata & Single Concise Summary (order-1 on mobile) */}
        <div className="order-1 space-y-4 lg:col-span-5">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-md border border-[var(--hairline-strong)] bg-[var(--bg-elevated)] px-2.5 py-0.5 font-medium text-[var(--text-primary)]">
              {genreLabel}
            </span>
            {releaseLabel && (
              <span className="font-mono-tech text-[11px] text-[var(--text-secondary)]">
                {releaseLabel}
              </span>
            )}
          </div>

          <h3
            dir="ltr"
            className="text-start font-display text-3xl font-bold leading-tight tracking-[-0.02em] text-[var(--text-primary)] sm:text-4xl lg:text-[2.65rem]"
          >
            {current.title}
          </h3>

          <p className="max-w-md text-sm leading-relaxed text-[var(--text-secondary)] sm:text-[15px]">
            {summaryText}
          </p>

          {/* Desktop actions (hidden on mobile so actions sit cleanly after selector strip) */}
          <div className="hidden flex-wrap items-center gap-3 pt-2 lg:flex">
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-elevated)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] transition hover:border-[var(--accent)]"
            >
              <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isAr ? 'معاينة كاملة' : 'Full Size View'}</span>
            </button>
            {showLoungeLink && (
              <Link
                to="/gaming"
                className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[var(--accent-hover)]"
              >
                <Gamepad2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isAr ? 'افتح غرفة الألعاب 3D' : 'Open 3D Gaming Room'}</span>
              </Link>
            )}
          </div>
        </div>

        {/* Single Large Artwork Panel at Native Aspect Ratio (order-2 on mobile) */}
        <div className="order-2 flex items-center justify-center rounded-xl border border-[var(--hairline)] bg-[var(--bg-elevated)] p-3 sm:p-5 lg:col-span-7">
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            aria-label={isAr ? `معاينة ${current.title} بالحجم الكامل` : `Inspect ${current.title} full artwork`}
            className={`group relative overflow-hidden rounded-lg border border-[var(--hairline-strong)] bg-[var(--studio-bg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] ${
              isLandscape ? 'aspect-[16/9] w-full' : 'aspect-[2/3] w-full max-w-[290px] sm:max-w-[310px]'
            }`}
          >
            <img
              key={current.slug}
              src={activeArtwork}
              alt={current.title}
              loading="lazy"
              decoding="async"
              className={`h-full w-full object-cover ${
                reducedMotion ? '' : 'transition-transform duration-300 group-hover:scale-[1.02]'
              }`}
            />
          </button>
        </div>

        {/* Single Synchronized Thumbnail Selector Strip (order-3 on mobile) */}
        <div
          role="tablist"
          aria-label={isAr ? 'اختر لعبة' : 'Select a game'}
          onKeyDown={handleStripKeyDown}
          className="order-3 grid grid-cols-1 gap-2 min-[380px]:grid-cols-2 sm:grid-cols-4 lg:col-span-12"
        >
          {games.map((g, idx) => {
            const gSeed = VERIFIED_GAMING_LIBRARY.find((s) => s.slug === g.slug);
            const isActive = idx === activeIdx;
            const gLandscape = (g.artworkOrientation ?? gSeed?.artworkOrientation) === 'landscape';
            const thumbSrc = gLandscape
              ? assetUrl(g.heroImage || gSeed?.heroImage || g.coverImage)
              : assetUrl(g.coverImage || gSeed?.coverImage || g.heroImage);
            const gGenre = isAr ? g.genreAr || gSeed?.genreAr || g.genre : g.genre;
            return (
              <button
                key={g.slug}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => selectIndex(idx)}
                className={`flex items-center gap-3 rounded-xl border p-2 text-start transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] ${
                  isActive
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] shadow-sm'
                    : 'border-[var(--hairline)] bg-[var(--bg-primary)]/70 hover:border-[var(--hairline-strong)]'
                }`}
              >
                <img
                  src={thumbSrc}
                  alt=""
                  aria-hidden="true"
                  loading="lazy"
                  decoding="async"
                  className={`h-11 shrink-0 rounded border border-[var(--hairline)] object-cover ${
                    gLandscape ? 'w-16' : 'w-8'
                  }`}
                />
                <div className="min-w-0 flex-1">
                  <p dir="ltr" className="truncate text-start text-xs font-semibold text-[var(--text-primary)]">
                    {g.title}
                  </p>
                  <p className="truncate text-[10px] text-[var(--text-muted)]">{gGenre}</p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Mobile Actions (order-4 strictly below game selector on mobile) */}
        <div className="order-4 flex flex-wrap items-center gap-3 lg:hidden">
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-elevated)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] transition hover:border-[var(--accent)]"
          >
            <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isAr ? 'معاينة كاملة' : 'Full Size View'}</span>
          </button>
          {showLoungeLink && (
            <Link
              to="/gaming"
              className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[var(--accent-hover)]"
            >
              <Gamepad2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isAr ? 'افتح غرفة الألعاب 3D' : 'Open 3D Gaming Room'}</span>
            </Link>
          )}
        </div>
      </div>

      {/* Full-Size Artwork Lightbox (native aspect ratio, zero cropping) */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={current.title}
          onClick={() => setModalOpen(false)}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/88 p-4 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[92vh] w-full max-w-5xl overflow-hidden rounded-2xl border border-[var(--hairline-strong)] bg-[var(--bg-surface)] shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              aria-label={isAr ? 'إغلاق المعاينة' : 'Close full-size preview'}
              className="absolute end-3 top-3 z-20 inline-flex h-10 w-10 items-center justify-center rounded-full bg-black/75 text-white hover:bg-[var(--accent)]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
            <img
              src={activeArtwork}
              alt={current.title}
              className="max-h-[80vh] w-full bg-[var(--studio-bg)] object-contain"
            />
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--hairline)] bg-[var(--bg-surface)] px-4 py-3 text-xs">
              <span dir="ltr" className="font-display font-bold text-[var(--text-primary)]">
                {current.title}
              </span>
              <span className="text-[var(--text-muted)]">
                {[platformLabel, genreLabel, releaseLabel].filter(Boolean).join(' · ')}
              </span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
