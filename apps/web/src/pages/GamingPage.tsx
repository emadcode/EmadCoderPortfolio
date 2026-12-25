import { useQuery } from '@tanstack/react-query';
import { Gamepad2, Sparkles, Trophy } from 'lucide-react';
import { useState } from 'react';
import { GamingRoomScene } from '../components/three/GamingRoomScene.js';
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
  const { data } = useQuery({ queryKey: ['gaming'], queryFn: fetchGamingWithFallback });
  const games = data?.games ?? [];

  const [selectedSlug, setSelectedSlug] = useState<string | null>('marvels-spider-man-2');
  const [quizIdx, setQuizIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [quizDone, setQuizDone] = useState(false);

  // Memory Puzzle
  const [deck] = useState(() => [...MEMORY_CARDS].sort(() => Math.random() - 0.5));
  const [flipped, setFlipped] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]);
  const [easterEgg, setEasterEgg] = useState(false);

  const selectedGame = games.find((g) => g.slug === selectedSlug) ?? games[0];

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
    <div className="mx-auto max-w-7xl space-y-14 px-4 py-12 sm:px-6">
      <section className="grid items-center gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          <div className="inline-flex items-center gap-2 font-mono-tech text-xs uppercase text-[#377DFF]">
            <Gamepad2 className="h-4 w-4" />
            <span>GAMING ZONE</span>
          </div>
          <h1 className="font-display text-3xl font-bold sm:text-4xl">
            {isAr ? 'غرفة الألعاب والتجارب التفاعلية' : 'PC & PlayStation Gaming Zone'}
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            {isAr
              ? 'اضغط على أي لعبة في الرف ثلاثي الأبعاد لاستعراضها، وجرّب تحديات الهاردوير والذاكرة.'
              : 'Click any game case on the 3D desk shelf to inspect it, or play the original hardware mini-games below.'}
          </p>

          {selectedGame && (
            <div className="surface-panel rounded-xl p-5">
              <span
                className="inline-block rounded px-2 py-0.5 font-mono-tech text-[11px] text-white"
                style={{ backgroundColor: String(selectedGame.accent_color || '#377DFF') }}
              >
                {String(selectedGame.platform)} • {String(selectedGame.genre)}
              </span>
              <h2 className="mt-2 font-display text-xl font-bold">{String(selectedGame.title)}</h2>
              <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
                {isAr ? String(selectedGame.description_ar) : String(selectedGame.description_en)}
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={() => setEasterEgg(!easterEgg)}
            className="inline-flex items-center gap-1.5 font-mono-tech text-xs text-[var(--text-muted)] hover:text-[#377DFF]"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>{easterEgg ? 'SYSTEM_EASTER_EGG: UNLOCKED (GG!)' : 'Inspect Hidden Node...'}</span>
          </button>
        </div>

        <div className="lg:col-span-7">
          <SceneContainer
            className="h-[360px] w-full"
            cameraPosition={[0, 1.5, 4.2]}
            ariaLabel="Interactive 3D Gaming Room"
            fallback={
              <div className="surface-panel grid h-full grid-cols-2 gap-3 rounded-xl p-5">
                {games.map((g) => (
                  <button
                    key={String(g.slug)}
                    type="button"
                    onClick={() => setSelectedSlug(String(g.slug))}
                    className="rounded-lg border border-[var(--border-subtle)] p-3 text-left"
                  >
                    <p className="font-display font-bold">{String(g.title)}</p>
                    <p className="text-xs text-[var(--text-muted)]">{String(g.genre)}</p>
                  </button>
                ))}
              </div>
            }
          >
            <GamingRoomScene selectedGameSlug={selectedSlug} onSelectGame={setSelectedSlug} />
          </SceneContainer>
        </div>
      </section>

      {/* Original Mini-Games */}
      <section className="grid gap-8 border-t border-[var(--border-subtle)] pt-12 md:grid-cols-2">
        {/* Hardware Tech Quiz */}
        <div className="surface-panel space-y-4 rounded-xl p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold">
              {isAr ? 'تحدي معرفة الهاردوير' : 'Hardware Identification Quiz'}
            </h2>
            <Trophy className="h-5 w-5 text-[#377DFF]" />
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
                    className="rounded-lg border border-[var(--border-subtle)] px-4 py-2 text-left text-sm hover:border-[#377DFF]"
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

        {/* Hardware Memory Puzzle */}
        <div className="surface-panel space-y-4 rounded-xl p-6">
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
                      : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-transparent hover:border-[#377DFF]'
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
