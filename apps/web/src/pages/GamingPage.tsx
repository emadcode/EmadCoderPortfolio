import { VERIFIED_GAMING_LIBRARY } from '@emadcoder/shared';
import { useQuery } from '@tanstack/react-query';
import { Gamepad2, Sparkles, Trophy } from 'lucide-react';
import { useState } from 'react';
import { GamingShowcase, type ShowcaseGame } from '../components/GamingShowcase.js';
import { GameCaseShelf3D } from '../components/three/GameCase3D.js';
import { SceneContainer } from '../components/three/SceneContainer.js';
import { fetchGamingWithFallback } from '../lib/api.js';
import { useAppStore } from '../store/useAppStore.js';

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
  const { language } = useAppStore();
  const isAr = language === 'ar';
  const baseUrl = import.meta.env.BASE_URL;
  const { data } = useQuery({ queryKey: ['gaming'], queryFn: fetchGamingWithFallback });

  const games: ShowcaseGame[] = (
    data?.games && data.games.length > 0 ? data.games : VERIFIED_GAMING_LIBRARY
  ).map((g: any) => {
    const seed = VERIFIED_GAMING_LIBRARY.find((s) => s.slug === g.slug);
    return {
      slug: String(g.slug),
      title: String(g.title),
      platform: String(g.platform || 'PlayStation / PC'),
      genre: String(g.genre || 'Action'),
      releaseYear: g.releaseYear || seed?.releaseYear,
      taglineEn: g.taglineEn || seed?.taglineEn,
      taglineAr: g.taglineAr || seed?.taglineAr,
      description_en: String(g.description_en || g.descriptionEn || seed?.descriptionEn || ''),
      description_ar: String(g.description_ar || g.descriptionAr || seed?.descriptionAr || ''),
      accent_color: String(g.accent_color || g.accentColor || seed?.accentColor || '#377DFF'),
      coverImage: g.coverImage || seed?.coverImage,
      heroImage: g.heroImage || seed?.heroImage,
    };
  });

  const [selectedSlug, setSelectedSlug] = useState<string>('marvels-spider-man-2');
  const [quizIdx, setQuizIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [quizDone, setQuizDone] = useState(false);

  const [deck] = useState(() => [...MEMORY_CARDS].sort(() => Math.random() - 0.5));
  const [flipped, setFlipped] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]);
  const [easterEgg, setEasterEgg] = useState(false);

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

  return (
    <div className="mx-auto max-w-7xl space-y-14 px-4 py-10 sm:px-6">
      {/* Cinematic Gaming Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-[#222836]">
        <img
          src={`${baseUrl}images/gaming-setup.jpg`}
          alt="PlayStation and PC gaming controller setup"
          className="h-64 w-full object-cover sm:h-80"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#06080C] via-[#06080C]/55 to-transparent" />
        <div className="absolute bottom-6 left-6 right-6 flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 font-mono-tech text-xs uppercase text-[#F59E0B]">
              <Gamepad2 className="h-4 w-4" />
              <span>OFF THE CLOCK · PC &amp; PLAYSTATION</span>
            </div>
            <h1 className="font-display text-3xl font-bold text-white sm:text-5xl">
              {isAr ? 'غرفة الألعاب والمكتبة التفاعلية' : 'Gaming Sanctuary & 3D Shelf'}
            </h1>
          </div>
          <button
            type="button"
            onClick={() => setEasterEgg(!easterEgg)}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/60 px-3.5 py-1.5 font-mono-tech text-xs text-white backdrop-blur hover:border-[#377DFF]"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#F59E0B]" />
            <span>{easterEgg ? 'KONAMI NODE: UNLOCKED (GG!)' : 'Inspect Secret Node'}</span>
          </button>
        </div>
      </section>

      {/* Full-Bleed Cinematic Game Cover Deck */}
      <GamingShowcase games={games} activeSlug={selectedSlug} onSelectSlug={setSelectedSlug} />

      {/* Interactive 3D Physical Game Case Shelf */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="font-mono-tech text-xs uppercase tracking-widest text-[#377DFF]">
              INTERACTIVE 3D COLLECTION
            </p>
            <h2 className="font-display text-2xl font-bold">
              {isAr ? 'رف الألعاب ثلاثي الأبعاد' : '3D Physical Game Case Shelf'}
            </h2>
          </div>
          <span className="font-mono-tech text-xs text-[var(--text-muted)]">
            {isAr ? 'اسحب للتدوير واضغط على أي علبة' : 'Drag to orbit · Click any case'}
          </span>
        </div>

        <SceneContainer
          className="h-[380px] w-full"
          cameraPosition={[0, 0.35, 4.9]}
          ariaLabel="Interactive 3D Game Case Shelf with official cover artwork"
          fallback={
            <div className="grid h-full grid-cols-2 gap-3 p-5 sm:grid-cols-4">
              {games.map((g) => (
                <img
                  key={g.slug}
                  src={`${baseUrl}${g.coverImage?.replace(/^\//, '')}`}
                  alt={g.title}
                  className="h-full w-full rounded-lg object-cover"
                />
              ))}
            </div>
          }
        >
          <GameCaseShelf3D
            games={games.map((g) => ({
              slug: g.slug,
              title: g.title,
              coverImage: g.coverImage || '',
              accentColor: g.accent_color,
            }))}
            selectedSlug={selectedSlug}
            onSelect={setSelectedSlug}
          />
        </SceneContainer>
      </section>

      {/* Original Playable Mini-Games */}
      <section className="grid gap-8 border-t border-[var(--border-subtle)] pt-12 md:grid-cols-2">
        <div className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/85 p-6 backdrop-blur">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold">
              {isAr ? 'تحدي معرفة الهاردوير' : 'Hardware Identification Quiz'}
            </h2>
            <Trophy className="h-5 w-5 text-[#F59E0B]" />
          </div>
          {!quizDone ? (
            <>
              <p className="text-sm font-medium">{QUIZ_QUESTIONS[quizIdx].q}</p>
              <div className="grid gap-2">
                {QUIZ_QUESTIONS[quizIdx].options.map((opt, idx) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      if (idx === QUIZ_QUESTIONS[quizIdx].answer) setScore((s) => s + 1);
                      if (quizIdx + 1 >= QUIZ_QUESTIONS.length) setQuizDone(true);
                      else setQuizIdx((i) => i + 1);
                    }}
                    className="rounded-lg border border-[var(--border-subtle)] px-4 py-2.5 text-left text-sm transition hover:border-[#377DFF] hover:bg-[#377DFF]/10"
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div className="space-y-3">
              <p className="font-mono-tech text-lg font-bold text-[#10B981]">
                Score: {score} / {QUIZ_QUESTIONS.length}
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuizIdx(0);
                  setScore(0);
                  setQuizDone(false);
                }}
                className="rounded-lg bg-[#377DFF] px-4 py-2 text-xs font-semibold text-white"
              >
                Play Again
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
                      ? 'border-[#377DFF] bg-[#377DFF]/20 text-[#377DFF]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:border-[#377DFF] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {revealed ? label : '?'}
                </button>
              );
            })}
          </div>
          {matched.length === deck.length && (
            <p className="font-mono-tech text-xs text-[#10B981]">All hardware pairs matched!</p>
          )}
        </div>
      </section>
    </div>
  );
}
