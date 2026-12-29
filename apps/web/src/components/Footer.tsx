import { ArrowUp, ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAppStore } from '../store/useAppStore.js';

export function Footer() {
  const { language, reducedMotion, setTerminalOpen } = useAppStore();
  const isAr = language === 'ar';

  const scrollTop = () => {
    window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
  };

  return (
    <footer className="relative z-10 border-t border-[var(--hairline)] bg-[var(--bg-primary)]/90 px-4 py-7 pb-10 sm:px-6 sm:pb-7">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-4 text-xs text-[var(--text-muted)]">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setTerminalOpen(true)}
            aria-label={isAr ? '© 2026 عماد عبد الحليم أحمد — فتح الطرفية التفاعلية' : '© 2026 Emad Abdelhalim Ahmed — Open interactive terminal'}
            title={isAr ? 'فتح الطرفية (Ctrl+`)' : 'Open CLI terminal (Ctrl+`)'}
            className="group flex min-h-11 items-center gap-2.5 text-start transition hover:text-[var(--text-primary)]"
          >
            <svg viewBox="0 0 36 36" className="h-7 w-7 shrink-0 transition-transform duration-300 group-hover:-rotate-6" aria-hidden="true">
              <rect width="36" height="36" rx="9" fill="#0B101B" stroke="#377DFF" strokeWidth="1.2" />
              <path d="M9.5 12H16.5M9.5 18H14.8M9.5 24H16.5M9.5 12V24" stroke="#F5F7FA" strokeWidth="2.3" strokeLinecap="round" />
              <path
                d="M26.5 13.6C25.4 12.4 24.1 11.9 22.6 11.9C19.8 11.9 18.5 14.3 18.5 18C18.5 21.7 19.8 24.1 22.6 24.1C24.2 24.1 25.5 23.6 26.5 22.3"
                stroke="#377DFF"
                strokeWidth="2.3"
                strokeLinecap="round"
                fill="none"
              />
              <circle cx="27.2" cy="9.6" r="1.9" fill="#F59E0B" />
            </svg>
            <span className="font-mono-tech text-[11px]">
              © {new Date().getFullYear()} Emad Abdelhalim Ahmed
            </span>
          </button>
          <span className="hidden text-[var(--border-subtle)] sm:inline" aria-hidden="true">|</span>
          <span className="hidden font-mono-tech text-[11px] sm:inline">
            {isAr ? 'القاهرة، مصر' : 'Cairo, Egypt'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 font-mono-tech text-[11px]">
          <a
            href="https://github.com/emadcode"
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-11 items-center gap-1 transition hover:text-[var(--accent-text)]"
          >
            <span>GitHub</span>
            <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
          </a>
          <Link to="/privacy" className="inline-flex min-h-11 items-center hover:underline">{isAr?'الخصوصية':'Privacy'}</Link>
          <Link to="/terms" className="inline-flex min-h-11 items-center hover:underline">{isAr?'شروط الاستخدام':'Terms'}</Link>
          <Link to="/projects" className="inline-flex min-h-11 items-center transition hover:text-[var(--accent-text)]">
            {isAr ? 'المشاريع' : 'Projects'}
          </Link>
          <Link to="/hardware" className="inline-flex min-h-11 items-center transition hover:text-[var(--accent-text)]">
            {isAr ? 'الهاردوير' : 'Hardware'}
          </Link>
          <Link to="/gaming" className="inline-flex min-h-11 items-center transition hover:text-[var(--accent-text)]">
            {isAr ? 'الألعاب' : 'Gaming'}
          </Link>
          <Link to="/os" className="inline-flex min-h-11 items-center transition hover:text-[var(--accent-text)]">
            EMAD OS
          </Link>
          <button
            type="button"
            onClick={scrollTop}
            className="inline-flex min-h-11 items-center gap-1.5 text-[var(--text-secondary)] transition hover:text-[var(--accent-text)]"
          >
            <span>{isAr ? 'للأعلى' : 'Back to top'}</span>
            <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </footer>
  );
}
