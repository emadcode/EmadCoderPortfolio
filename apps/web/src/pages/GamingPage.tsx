import { VERIFIED_GAMING_LIBRARY } from '@emadcoder/shared/core';
import { useQuery } from '@tanstack/react-query';
import { Box, ChevronLeft, ChevronRight, Gamepad2, RotateCcw, Sparkles, Trophy } from 'lucide-react';
import { Suspense, lazy, useEffect, useState } from 'react';
import { GamingShowcase, type ShowcaseGame } from '../components/GamingShowcase.js';
import { GameCaseShelf3D } from '../components/three/GameCase3D.js';
import { fetchGamingWithFallback } from '../lib/api.js';
import { useAppStore } from '../store/useAppStore.js';

const LazySceneContainer = lazy(() =>
  import('../components/three/SceneContainer.js').then((m) => ({ default: m.SceneContainer })),
);

const QUIZ_QUESTIONS = [
  {
    q: 'Which connector carries PCIe lanes directly from the CPU to a dedicated graphics card?',
    options: ['PCIe x16 Slot', 'SATA III Port', '24-Pin ATX', 'M.2 E-Key'],
    answer: 0,
  },
  {
    q: 'Which memory type is required by AMD AM5 motherboards?',
    options: ['DDR3', 'DDR4', 'DDR5', 'GDDR6'],
    answer: 2,
  },
  {
    q: 'What does an 80+ Gold rating on a Power Supply Unit measure?',
    options: ['RGB brightness', 'Energy conversion efficiency', 'Fan RPM', 'Cable length'],
    answer: 1,
  },
];

const MEMORY_CARDS = ['CPU', 'GPU', 'RAM', 'SSD', 'CPU', 'GPU', 'RAM', 'SSD'];

export function GamingPage() {
  const { language, theme, classicMode } = useAppStore();
  const isAr = language === 'ar';
  const isLight = theme === 'light';
  const baseUrl = import.meta.env.BASE_URL;
  const { data } = useQuery({ queryKey: ['gaming'], queryFn: fetchGamingWithFallback });

  const games: ShowcaseGame[] = (
    data?.games && data.games.length > 0 ? data.games : VERIFIED_GAMING_LIBRARY
  ).map((g: any) => {
    const seed = VERIFIED_GAMING_LIBRARY.find((s) => s.slug === g.slug);
    return {
      slug: String(g.slug),
      title: String(g.title),
      platform: String(g.platform || seed?.platform || 'PlayStation / PC'),
      platformAr: g.platformAr || seed?.platformAr,
      genre: String(g.genre || seed?.genre || 'Action'),
      genreAr: g.genreAr || seed?.genreAr,
      releaseYear: g.releaseYear || seed?.releaseYear,
      releaseStatusEn: g.releaseStatusEn || seed?.releaseStatusEn,
      releaseStatusAr: g.releaseStatusAr || seed?.releaseStatusAr,
      artworkOrientation: g.artworkOrientation || seed?.artworkOrientation || 'portrait',
      taglineEn: g.taglineEn || seed?.taglineEn,
      taglineAr: g.taglineAr || seed?.taglineAr,
      summaryEn: g.summaryEn || seed?.summaryEn,
      summaryAr: g.summaryAr || seed?.summaryAr,
      description_en: String(g.description_en || g.descriptionEn || seed?.descriptionEn || ''),
      description_ar: String(g.description_ar || g.descriptionAr || seed?.descriptionAr || ''),
      accent_color: String(g.accent_color || g.accentColor || seed?.accentColor || '#377DFF'),
      coverImage: g.coverImage || seed?.coverImage,
      heroImage: g.heroImage || seed?.heroImage,
    };
  });

  const [selectedSlug, setSelectedSlug] = useState<string>('marvels-spider-man-2');
  const [shelf3DEnabled, setShelf3DEnabled] = useState(true);
  const [resetTick, setResetTick] = useState(0);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false,
  );
  const [quizIdx, setQuizIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [quizDone, setQuizDone] = useState(false);

  const [deck] = useState(() => [...MEMORY_CARDS].sort(() => Math.random() - 0.5));
  const [flipped, setFlipped] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]);
  const [easterEgg, setEasterEgg] = useState(false);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 640);
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const activeIdx = Math.max(
    0,
    games.findIndex((g) => g.slug === selectedSlug),
  );
  const activeGame = games[activeIdx] ?? games[0];

  const stepGame = (delta: number) => {
    if (games.length === 0) return;
    const next = (activeIdx + delta + games.length) % games.length;
    setSelectedSlug(games[next].slug);
  };

  const handleShelfKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      stepGame(isAr ? -1 : 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      stepGame(isAr ? 1 : -1);
    } else if (e.key === '0') {
      e.preventDefault();
      setResetTick((t) => t + 1);
    }
  };

  const handleFlip = (idx: number) => {
    if (flipped.length === 2 || flipped.includes(idx) || matched.includes(idx)) return;
    const next = [...flipped, idx];
    setFlipped(next);
    if (next.length === 2) {
      const [a, b] = next;
      if (deck[a] === deck[b]) {
        setMatched((m) => [...m, a, b]);
        setFlipped([]);
      } else {
        setTimeout(() => setFlipped([]), 650);
      }
    }
  };

  const fallbackGallery = (
    <div className="flex h-full min-h-[280px] flex-col items-center justify-center p-4 sm:block sm:min-h-0">
      {/* Mobile: single centered readable cover synced with Prev/Next controls below */}
      {activeGame && (() => {
        const isLand = activeGame.artworkOrientation === 'landscape';
        const src = `${baseUrl}${(isLand ? activeGame.heroImage : activeGame.coverImage)?.replace(/^\//, '')}`;
        return (
          <div className="flex w-full items-center justify-center sm:hidden">
            <img
              src={src}
              alt={activeGame.title}
              className={`rounded-lg border border-[var(--hairline-strong)] object-cover shadow-sm ${
                isLand ? 'aspect-[16/9] max-h-[220px] w-full max-w-[340px]' : 'aspect-[2/3] h-[250px] w-auto max-w-full'
              }`}
            />
          </div>
        );
      })()}

      {/* Desktop/Tablet: 4-up synchronized artwork gallery */}
      <div className="hidden h-full grid-cols-4 items-center gap-3 sm:grid">
        {games.map((g) => {
          const isLand = g.artworkOrientation === 'landscape';
          const src = `${baseUrl}${(isLand ? g.heroImage : g.coverImage)?.replace(/^\//, '')}`;
          const active = g.slug === selectedSlug;
          return (
            <button
              key={g.slug}
              type="button"
              onClick={() => setSelectedSlug(g.slug)}
              className={`overflow-hidden rounded-lg border p-1 transition ${
                active
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                  : 'border-[var(--hairline-strong)] bg-[var(--bg-surface)]'
              }`}
            >
              <img
                src={src}
                alt={g.title}
                className={`w-full rounded object-cover ${isLand ? 'aspect-[16/9]' : 'aspect-[2/3]'}`}
              />
            </button>
          );
        })}
      </div>
    </div>
  );

  const PrevIcon = isAr ? ChevronRight : ChevronLeft;
  const NextIcon = isAr ? ChevronLeft : ChevronRight;

  return (
    <div className="mx-auto max-w-7xl space-y-14 px-4 py-10 sm:px-6">
      {/* Clean Gaming Header Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-[var(--hairline-strong)] bg-[var(--bg-surface)]">
        <img
          src={`${baseUrl}images/gaming-setup.jpg`}
          alt="PlayStation and PC gaming controller setup"
          className={`h-52 w-full object-cover sm:h-64 ${isLight ? 'opacity-90' : ''}`}
        />
        <div
          className={`absolute inset-0 ${
            isLight
              ? 'bg-gradient-to-t from-[#FFFFFF]/95 via-[#F7F5F0]/55 to-transparent'
              : 'bg-gradient-to-t from-[#06080C] via-[#06080C]/55 to-transparent'
          }`}
        />
        <div className="absolute bottom-5 start-5 end-5 flex flex-wrap items-end justify-between gap-4 sm:bottom-6 sm:start-6 sm:end-6">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 font-mono-tech text-xs font-semibold text-[var(--status-warning)]">
              <Gamepad2 className="h-4 w-4" aria-hidden="true" />
              <span>{isAr ? 'بعيداً عن الكود · كمبيوتر وبلايستيشن' : 'OFF THE CLOCK · PC & PLAYSTATION'}</span>
            </div>
            <h1 className={`font-display text-3xl font-bold sm:text-4xl lg:text-5xl ${isLight ? 'text-[var(--text-primary)]' : 'text-white'}`}>
              {isAr ? 'غرفة الألعاب والمكتبة التفاعلية' : 'Gaming Sanctuary & 3D Shelf'}
            </h1>
          </div>
          <button
            type="button"
            onClick={() => setEasterEgg(!easterEgg)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-mono-tech text-xs backdrop-blur transition hover:border-[var(--accent)] ${
              isLight
                ? 'border-[var(--hairline-strong)] bg-[var(--bg-surface)]/92 text-[var(--text-primary)]'
                : 'border-white/25 bg-black/60 text-white'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5 text-[var(--status-warning)]" aria-hidden="true" />
            <span>
              {easterEgg
                ? isAr ? 'مفاجأة: GG!' : 'KONAMI NODE: GG!'
                : isAr ? 'العقدة السرية' : 'Secret Node'}
            </span>
          </button>
        </div>
      </section>

      {/* Redesigned Daylight Showcase (native aspect ratios, single artwork panel, single selector strip) */}
      <GamingShowcase games={games} activeSlug={selectedSlug} onSelectSlug={setSelectedSlug} />

      {/* Redesigned Slim Matte 3D Shelf */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-mono-tech text-[11px] font-semibold uppercase tracking-widest text-[var(--accent-text)]">
              {isAr ? 'عرض ثلاثي الأبعاد تفاعلي' : 'INTERACTIVE 3D COLLECTION'}
            </p>
            <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
              {isAr ? 'رف الألعاب ثلاثي الأبعاد' : '3D Game Case Shelf'}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-mono-tech text-[11px] text-[var(--text-muted)]">
              {isAr
                ? 'اسحب للتدوير · اضغط أو استخدم الأسهم للتنقل'
                : 'Drag to orbit · Click or use arrow keys'}
            </span>
            <button
              type="button"
              onClick={() => setResetTick((t) => t + 1)}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-surface)] px-2.5 text-[11px] font-medium text-[var(--text-primary)] transition hover:border-[var(--accent)]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isAr ? 'إعادة ضبط العرض' : 'Reset View'}</span>
            </button>
            {!classicMode && (
              <button
                type="button"
                aria-pressed={shelf3DEnabled}
                onClick={() => setShelf3DEnabled((v) => !v)}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-surface)] px-2.5 text-[11px] font-medium text-[var(--text-primary)] transition hover:border-[var(--accent)]"
              >
                <Box className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{shelf3DEnabled ? (isAr ? 'عرض الصور' : '2D Gallery') : (isAr ? 'تفعيل 3D' : 'Load 3D')}</span>
              </button>
            )}
          </div>
        </div>

        <div
          tabIndex={0}
          onKeyDown={handleShelfKeyDown}
          aria-label={
            isAr
              ? 'رف الألعاب التفاعلي — استخدم الأسهم اليمنى واليسرى لاختيار اللعبة و0 لإعادة ضبط العرض'
              : 'Interactive 3D game shelf — use Left and Right arrow keys to select a game and 0 to reset view'
          }
          className="overflow-hidden rounded-2xl border border-[var(--hairline-strong)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          style={{
            background:
              'radial-gradient(circle at 50% 42%, var(--studio-bg-center) 0%, var(--studio-bg) 72%, var(--studio-bg-edge) 100%)',
          }}
        >
          {shelf3DEnabled && !classicMode ? (
            <Suspense fallback={<div className="min-h-[300px] sm:min-h-[340px]">{fallbackGallery}</div>}>
              <LazySceneContainer
                transparent
                className="h-[300px] w-full rounded-none border-0 sm:h-[340px]"
                fov={34}
                cameraPosition={isMobile ? [0, 0.14, 2.85] : [0, 0.18, 4.15]}
                ariaLabel={isAr ? 'رف الألعاب ثلاثي الأبعاد' : 'Interactive 3D Game Case Shelf'}
                fallback={fallbackGallery}
              >
                <GameCaseShelf3D
                  games={games.map((g) => ({
                    slug: g.slug,
                    title: g.title,
                    coverImage:
                      g.artworkOrientation === 'landscape'
                        ? g.heroImage || g.coverImage || ''
                        : g.coverImage || '',
                    artworkOrientation: g.artworkOrientation,
                    accentColor: g.accent_color,
                  }))}
                  selectedSlug={selectedSlug}
                  onSelect={setSelectedSlug}
                  isMobile={isMobile}
                  resetTick={resetTick}
                />
              </LazySceneContainer>
            </Suspense>
          ) : (
            <div className="min-h-[260px]">{fallbackGallery}</div>
          )}

          {/* Synchronized Bottom Controls Bar (within easy reach on mobile!) */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--hairline)] bg-[var(--bg-surface)] px-4 py-3 text-xs">
            <div className="min-w-0">
              <p dir="ltr" className="truncate font-display text-sm font-bold text-[var(--text-primary)]">
                {activeGame?.title}
              </p>
              <p className="font-mono-tech text-[10px] text-[var(--text-muted)]">
                {isAr
                  ? activeGame?.releaseStatusAr || activeGame?.genreAr
                  : activeGame?.releaseStatusEn || activeGame?.genre}
              </p>
            </div>
            <div className="flex items-center gap-2 font-mono-tech text-[11px]">
              <button
                type="button"
                onClick={() => stepGame(-1)}
                aria-label={isAr ? 'اللعبة السابقة' : 'Previous game'}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)] transition hover:border-[var(--accent)]"
              >
                <PrevIcon className="h-4 w-4" aria-hidden="true" />
              </button>
              <span dir="ltr" className="min-w-[46px] text-center text-[var(--text-secondary)]">
                {`${String(activeIdx + 1).padStart(2, '0')} / ${String(games.length).padStart(2, '0')}`}
              </span>
              <button
                type="button"
                onClick={() => stepGame(1)}
                aria-label={isAr ? 'اللعبة التالية' : 'Next game'}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)] transition hover:border-[var(--accent)]"
              >
                <NextIcon className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Original Playable Mini-Games */}
      <section className="grid gap-8 border-t border-[var(--border-subtle)] pt-12 md:grid-cols-2">
        <div className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/85 p-6 backdrop-blur">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold">
              {isAr ? 'تحدي معرفة الهاردوير' : 'Hardware Identification Quiz'}
            </h2>
            <Trophy className="h-5 w-5 text-[var(--status-warning)]" aria-hidden="true" />
          </div>
          {!quizDone ? (
            <>
              <p dir="ltr" className="text-start text-sm font-medium">{QUIZ_QUESTIONS[quizIdx].q}</p>
              <div className="grid gap-2">
                {QUIZ_QUESTIONS[quizIdx].options.map((opt, idx) => (
                  <button
                    key={opt}
                    type="button"
                    dir="ltr"
                    onClick={() => {
                      if (idx === QUIZ_QUESTIONS[quizIdx].answer) setScore((s) => s + 1);
                      if (quizIdx + 1 >= QUIZ_QUESTIONS.length) setQuizDone(true);
                      else setQuizIdx((i) => i + 1);
                    }}
                    className="rounded-lg border border-[var(--hairline-strong)] px-4 py-2.5 text-start text-sm transition hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]"
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div className="space-y-3">
              <p className="font-mono-tech text-lg font-bold text-[var(--status-success)]">
                Score: {score} / {QUIZ_QUESTIONS.length}
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuizIdx(0);
                  setScore(0);
                  setQuizDone(false);
                }}
                className="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
              >
                {isAr ? 'العب مجدداً' : 'Play Again'}
              </button>
            </div>
          )}
        </div>

        <div className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/85 p-6 backdrop-blur">
          <h2 className="font-display text-xl font-bold">
            {isAr ? 'لعبة ذاكرة المكونات' : 'Component Memory Puzzle'}
          </h2>
          <div className="grid grid-cols-4 gap-2.5">
            {deck.map((label, idx) => {
              const revealed = flipped.includes(idx) || matched.includes(idx);
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleFlip(idx)}
                  className={`h-16 rounded-lg border font-mono-tech text-sm font-bold transition ${
                    revealed
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                      : 'border-[var(--hairline-strong)] bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:border-[var(--accent)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {revealed ? label : '?'}
                </button>
              );
            })}
          </div>
          {matched.length === deck.length && (
            <p className="font-mono-tech text-xs text-[var(--status-success)]">
              {isAr ? 'تمت مطابقة جميع القطع!' : 'All hardware pairs matched!'}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
