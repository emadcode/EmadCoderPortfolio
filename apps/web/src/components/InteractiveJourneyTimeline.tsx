import { ChevronDown } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { gsap, registerMotion } from '../lib/motion.js';
import { useAppStore } from '../store/useAppStore.js';

export interface JourneyStage {
  slug: string;
  stageLabel: string;
  domainAr?: string;
  titleEn: string;
  titleAr: string;
  descriptionEn: string;
  descriptionAr: string;
  highlightsEn: string[];
  highlightsAr: string[];
  relatedTech: string[];
  objectType: string;
}

interface InteractiveJourneyTimelineProps {
  stages: JourneyStage[];
  activeSlug: string | null;
  onSelectSlug: (slug: string | null) => void;
  isAr: boolean;
}

/**
 * Interactive 7-stage career journey replacing the static technical stack panel.
 * Scroll-linked vertical rail fill + clickable top narrative arc + smooth
 * grid-template-rows accordion expansion (cubic-bezier(0.16, 1, 0.3, 1)).
 * Zero invented dates or milestones.
 */
export function InteractiveJourneyTimeline({
  stages,
  activeSlug,
  onSelectSlug,
  isAr,
}: InteractiveJourneyTimelineProps) {
  const { reducedMotion } = useAppStore();
  const railRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;
    const fill = rail.querySelector<HTMLElement>('[data-journey-fill]');
    const comet = rail.querySelector<HTMLElement>('[data-journey-comet]');
    if (!fill) return;

    const prefersReduced =
      reducedMotion ||
      (typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    if (prefersReduced) {
      fill.style.transform = 'scaleY(1)';
      if (comet) comet.style.top = '100%';
      return;
    }

    registerMotion();
    const tween = gsap.fromTo(
      fill,
      { scaleY: 0 },
      {
        scaleY: 1,
        ease: 'none',
        scrollTrigger: {
          trigger: rail,
          start: 'top 78%',
          end: 'bottom 60%',
          scrub: true,
          onUpdate: (self) => {
            if (comet) comet.style.top = `${Math.round(self.progress * 100)}%`;
          },
        },
      },
    );

    return () => {
      tween.scrollTrigger?.kill();
      tween.kill();
    };
  }, [reducedMotion, stages.length]);

  const jumpToStage = (slug: string) => {
    onSelectSlug(slug);
    const el = document.getElementById(`stage-${slug}`);
    if (!el) return;
    const prefersReduced =
      reducedMotion ||
      (typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    el.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'nearest' });
  };

  return (
    <div className="space-y-8">
      {/* Clickable Narrative Arc Strip */}
      <nav
        aria-label={isAr ? 'مراحل المسار المهني' : 'Career progression arc'}
        className="flex flex-wrap items-center gap-x-1.5 gap-y-2"
      >
        {stages.map((stage, idx) => {
          const isActive = activeSlug === stage.slug;
          return (
            <div key={stage.slug} className="flex items-center gap-1.5">
              <button
                type="button"
                aria-pressed={isActive}
                onClick={() => jumpToStage(stage.slug)}
                className={`min-h-8 rounded-full border px-3 py-1 font-mono-tech text-[11px] font-medium transition-colors duration-200 ${
                  isActive
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                    : 'border-[var(--hairline-strong)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)]'
                }`}
              >
                {isAr ? stage.domainAr || stage.stageLabel : stage.stageLabel}
              </button>
              {idx < stages.length - 1 && (
                <span aria-hidden="true" className="text-xs text-[var(--text-muted)]">
                  {isAr ? '←' : '→'}
                </span>
              )}
            </div>
          );
        })}
      </nav>

      {/* Scroll-Linked Vertical Journey Rail */}
      <div ref={railRef} className="relative">
        <span
          aria-hidden="true"
          className="absolute bottom-3 start-4 top-3 w-0.5 -translate-x-1/2 rounded-full bg-[var(--hairline-strong)] rtl:translate-x-1/2 sm:start-5"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-3 start-4 top-3 w-0.5 -translate-x-1/2 overflow-hidden rounded-full rtl:translate-x-1/2 sm:start-5"
        >
          <span
            data-journey-fill
            className="block h-full w-full origin-top bg-[var(--accent)]"
            style={{ transform: reducedMotion ? 'scaleY(1)' : 'scaleY(0)' }}
          />
        </span>
        <span
          data-journey-comet
          aria-hidden="true"
          className="pointer-events-none absolute start-4 z-10 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--accent)] ring-4 ring-[var(--accent-soft)] rtl:translate-x-1/2 sm:start-5"
          style={{ top: reducedMotion ? '100%' : '0%' }}
        />

        <ol className="space-y-0">
          {stages.map((stage, idx) => {
            const isOpen = activeSlug === stage.slug;
            const highlights = isAr ? stage.highlightsAr : stage.highlightsEn;

            return (
              <li
                key={stage.slug}
                id={`stage-${stage.slug}`}
                className="relative scroll-mt-24 border-b border-[var(--hairline)] ps-10 last:border-b-0 sm:ps-14"
              >
                {/* Node dot centered directly on the rail axis */}
                <span
                  aria-hidden="true"
                  className={`absolute start-4 top-7 z-10 h-3 w-3 -translate-x-1/2 rounded-full border-2 border-[var(--bg-primary)] transition-transform duration-300 rtl:translate-x-1/2 sm:start-5 ${
                    isOpen ? 'scale-125 bg-[var(--accent)] ring-4 ring-[var(--accent-soft)]' : 'bg-[var(--hairline-strong)]'
                  }`}
                />

                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={`stage-panel-${stage.slug}`}
                  onClick={() => onSelectSlug(isOpen ? null : stage.slug)}
                  className="group flex w-full items-start justify-between gap-4 py-5 text-start focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono-tech text-[11px] font-semibold text-[var(--accent-text)]">
                        {String(idx + 1).padStart(2, '0')} · {isAr ? stage.domainAr || stage.stageLabel : stage.stageLabel}
                      </span>
                    </div>
                    <h3 className="font-display text-lg font-semibold leading-snug text-[var(--text-primary)] transition-colors group-hover:text-[var(--accent-text)] sm:text-xl">
                      {isAr ? stage.titleAr : stage.titleEn}
                    </h3>
                  </div>

                  <span
                    className={`mt-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--hairline-strong)] text-[var(--text-muted)] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
                      isOpen ? 'rotate-180 border-[var(--accent)] text-[var(--accent-text)]' : 'group-hover:border-[var(--accent)]'
                    }`}
                    aria-hidden="true"
                  >
                    <ChevronDown className="h-4 w-4" />
                  </span>
                </button>

                <div
                  id={`stage-panel-${stage.slug}`}
                  role="region"
                  className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
                    isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                  }`}
                >
                  <div className="min-h-0 overflow-hidden">
                    <div className="max-w-3xl space-y-4 pb-6">
                      <p className="text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
                        {isAr ? stage.descriptionAr : stage.descriptionEn}
                      </p>

                      {highlights.length > 0 && (
                        <ul className="space-y-1.5 text-sm text-[var(--text-secondary)]">
                          {highlights.map((item, i) => (
                            <li key={i} className="flex items-start gap-2.5">
                              <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      )}

                      {stage.relatedTech.length > 0 && (
                        <div className="flex flex-wrap gap-2 pt-1">
                          {stage.relatedTech.map((tech) => (
                            <span
                              key={tech}
                              dir="ltr"
                              className="rounded-md border border-[var(--hairline-strong)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono-tech text-[11px] text-[var(--text-secondary)]"
                            >
                              {tech}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
