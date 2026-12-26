import { type ElementType, type ReactNode, useEffect, useRef } from 'react';
import { EMAD_DURATION, EMAD_STAGGER, gsap, registerMotion, SplitText } from '../lib/motion.js';
import { useAppStore } from '../store/useAppStore.js';

interface SplitHeadingProps {
  as?: ElementType;
  children: ReactNode;
  className?: string;
  trigger?: 'mount' | 'scroll';
  delay?: number;
  id?: string;
  style?: React.CSSProperties;
}

/**
 * Editorial masked heading reveal.
 * - English LTR: GSAP SplitText line mask (accessible aria="auto", autoSplit on font/resize).
 * - Arabic RTL: NEVER splits characters/words (preserves cursive ligatures) — uses clean masked block entrance.
 * - Reduced motion: renders static text immediately with zero animation.
 */
export function SplitHeading({
  as,
  children,
  className = '',
  trigger = 'scroll',
  delay = 0,
  id,
  style,
}: SplitHeadingProps) {
  const Tag = (as ?? 'h2') as ElementType;
  const ref = useRef<HTMLElement>(null);
  const { language, reducedMotion } = useAppStore();
  const isAr = language === 'ar';

  useEffect(() => {
    registerMotion();
    const el = ref.current;
    if (!el) return;

    const prefersReduced =
      reducedMotion ||
      (typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (prefersReduced) return;

    const canSplitLines = !isAr && typeof children === 'string';

    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      if (canSplitLines) {
        const split = SplitText.create(el, {
          type: 'lines',
          mask: 'lines',
          linesClass: 'ap-split-line',
          autoSplit: true,
          aria: 'auto',
          onSplit(self) {
            return gsap.from(self.lines, {
              yPercent: 108,
              duration: EMAD_DURATION.reveal,
              ease: 'emadExpo',
              stagger: EMAD_STAGGER.lines,
              delay,
              clearProps: 'transform',
              scrollTrigger:
                trigger === 'scroll'
                  ? { trigger: el, start: 'top 88%', once: true }
                  : undefined,
            });
          },
        });
        return () => split.revert();
      }

      // RTL-safe or rich-JSX heading reveal (never breaks Arabic ligatures)
      gsap.from(el, {
        y: 22,
        opacity: 0,
        duration: EMAD_DURATION.reveal,
        ease: 'emadExpo',
        delay,
        clearProps: 'transform,opacity',
        scrollTrigger:
          trigger === 'scroll'
            ? { trigger: el, start: 'top 88%', once: true }
            : undefined,
      });
    });

    return () => mm.revert();
  }, [children, delay, isAr, reducedMotion, trigger]);

  return (
    <Tag key={language} ref={ref} id={id} className={className} style={style}>
      {children}
    </Tag>
  );
}
