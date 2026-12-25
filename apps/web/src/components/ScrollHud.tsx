import { ArrowUp } from 'lucide-react';
import { useEffect, useState } from 'react';

interface ScrollHudProps {
  chapters: Array<{ id: string; label: string }>;
}

export function ScrollHud({ chapters }: ScrollHudProps) {
  const [percent, setPercent] = useState(0);
  const [activeIdx, setActiveIdx] = useState(0);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setVisible(y >= 140);

      const doc = document.documentElement;
      const max = Math.max(1, doc.scrollHeight - window.innerHeight);
      const p = Math.min(100, Math.max(0, Math.round((y / max) * 100)));
      setPercent(p);

      let current = 0;
      chapters.forEach((ch, idx) => {
        const el = document.getElementById(ch.id);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= window.innerHeight * 0.45) current = idx;
        }
      });
      setActiveIdx(current);
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [chapters]);

  if (!visible) return null;

  const active = chapters[activeIdx] || chapters[0];

  return (
    <div
      dir="ltr"
      className="fixed bottom-5 left-5 z-30 hidden items-center gap-3 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/85 px-3.5 py-2 font-mono-tech text-[11px] backdrop-blur-md sm:flex"
    >
      <span className="h-2 w-2 rounded-full bg-[#377DFF]" />
      <span className="text-[var(--text-primary)]">
        {String(activeIdx + 1).padStart(2, '0')} / {String(chapters.length).padStart(2, '0')}
      </span>
      <span className="text-[var(--text-muted)]">·</span>
      <span className="uppercase text-[#377DFF]">{active?.label}</span>
      <div className="h-1 w-14 overflow-hidden rounded-full bg-[var(--border-subtle)]">
        <div
          className="h-full rounded-full bg-[#377DFF] transition-all duration-150"
          style={{ width: `${percent}%` }}
        />
      </div>
      <span className="text-[var(--text-secondary)]">{percent}%</span>
      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        aria-label="Scroll to top"
        className="ml-0.5 rounded-full border border-[var(--border-subtle)] p-1 text-[var(--text-secondary)] hover:border-[#377DFF] hover:text-[#377DFF]"
      >
        <ArrowUp className="h-3 w-3" />
      </button>
    </div>
  );
}
