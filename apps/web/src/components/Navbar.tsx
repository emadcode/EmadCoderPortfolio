import { Eye, Globe, Menu, Monitor, Moon, Music2, Sun, Terminal, Volume2, VolumeX, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { translations } from '../lib/i18n.js';
import { playBootChime, playTick, setAmbientMusic } from '../lib/sound.js';
import { useAppStore } from '../store/useAppStore.js';
import { AudioMixerPopover } from './AudioMixerPopover.js';

export function Navbar() {
  const { pathname } = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const menuBtnRef = useRef<HTMLButtonElement>(null);

  const {
    language,
    setLanguage,
    theme,
    setTheme,
    classicMode,
    setClassicMode,
    soundEnabled,
    setSoundEnabled,
    musicEnabled,
    setMusicEnabled,
    setTerminalOpen,
  } = useAppStore();
  const t = translations[language].nav;
  const isAr = language === 'ar';

  const links = [
    { to: '/', label: t.home },
    { to: '/about', label: t.about },
    { to: '/projects', label: t.projects },
    { to: '/services', label: t.services },
    { to: '/contact', label: t.contact },
  ];

  // Track subtle scrolled elevation without layout reads during render
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Accessible mobile drawer dismissal: Escape (+ focus return), outside click, desktop resize
  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
        menuBtnRef.current?.focus();
      }
    };
    const onPointerDown = (event: PointerEvent) => {
      if (!headerRef.current?.contains(event.target as Node)) {
        setMobileOpen(false);
      }
    };
    const mq = window.matchMedia('(min-width: 1280px)');
    const onResize = () => {
      if (mq.matches) setMobileOpen(false);
    };

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    mq.addEventListener('change', onResize);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
      mq.removeEventListener('change', onResize);
    };
  }, [mobileOpen]);

  const toggleMusic = () => {
    const next = !musicEnabled;
    setMusicEnabled(next);
    setAmbientMusic(next);
  };

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    if (next) playBootChime(true);
  };

  return (
    <header
      ref={headerRef}
      className={`sticky top-0 z-40 w-full border-b transition-colors duration-200 ${
        scrolled || mobileOpen
          ? 'border-[var(--hairline-strong)] bg-[var(--bg-primary)]/95 backdrop-blur-md'
          : 'border-[var(--hairline)] bg-[var(--bg-primary)]/85 backdrop-blur-sm'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3.5 sm:px-6 lg:px-8">
        {/* Bespoke Brand Identity */}
        <Link
          to="/"
          onClick={() => {
            setMobileOpen(false);
            playTick(soundEnabled, 520);
          }}
          className="group flex min-h-10 shrink-0 items-center gap-2.5 text-sm font-semibold tracking-tight"
        >
          <svg
            viewBox="0 0 36 36"
            className="h-7 w-7 shrink-0 transition-transform duration-300 group-hover:-rotate-6"
            aria-hidden="true"
          >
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
          <span className="font-mono-tech text-xs font-semibold tracking-wider text-[var(--text-primary)]">
            emad<span className="text-[var(--accent-text)]">.coder</span>
          </span>
        </Link>

        {/* Desktop Navigation (xl+ prevents overflow at 1024px–1279px & Arabic RTL) */}
        <nav aria-label="Primary Navigation" className="hidden items-center gap-1 xl:flex">
          {links.map((l) => {
            const active =
              l.to === '/' ? pathname === '/' : pathname === l.to || pathname.startsWith(`${l.to}/`);
            return (
              <Link
                key={l.to}
                to={l.to}
                aria-current={active ? 'page' : undefined}
                onClick={() => playTick(soundEnabled, 600)}
                className={`relative whitespace-nowrap px-3 py-2 text-[13px] font-medium transition-colors ${
                  active
                    ? 'text-[var(--text-primary)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {l.label}
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-3 bottom-1 h-[2px] origin-left rounded-full bg-[var(--accent)] transition-transform duration-300 ease-out rtl:origin-right ${
                    active ? 'scale-x-100' : 'scale-x-0'
                  }`}
                />
              </Link>
            );
          })}
        </nav>

        {/* Minimal Ghost Utilities (40px+ touch targets on mobile) */}
        <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
          <button
            type="button"
            onClick={toggleMusic}
            title={musicEnabled ? 'Pause Ambient Music' : 'Play Ambient Music'}
            aria-label={isAr ? 'تشغيل أو إيقاف الموسيقى' : 'Toggle Ambient Music'}
            aria-pressed={musicEnabled}
            className={`hidden h-10 w-10 items-center justify-center rounded-full transition md:inline-flex ${
              musicEnabled
                ? 'text-[var(--accent-secondary)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Music2 className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={toggleSound}
            title={soundEnabled ? 'Mute UI Sound' : 'Enable UI Sound'}
            aria-label={isAr ? 'تشغيل أو كتم مؤثرات الواجهة' : 'Toggle UI Sound'}
            aria-pressed={soundEnabled}
            className={`hidden h-10 w-10 items-center justify-center rounded-full transition sm:inline-flex ${
              soundEnabled
                ? 'text-[var(--accent-text)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            {soundEnabled ? <Volume2 className="h-4 w-4" aria-hidden="true" /> : <VolumeX className="h-4 w-4" aria-hidden="true" />}
          </button>

          <AudioMixerPopover />

          <button
            type="button"
            onClick={() => setClassicMode(!classicMode)}
            title={classicMode ? 'Enable 3D' : 'Classic 2D Mode'}
            aria-label={isAr ? 'التبديل بين الوضع ثلاثي وثنائي الأبعاد' : 'Toggle 3D / 2D Mode'}
            aria-pressed={classicMode}
            className={`hidden h-10 w-10 items-center justify-center rounded-full transition md:inline-flex ${
              classicMode
                ? 'text-[var(--accent-text)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Eye className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => setLanguage(language === 'en' ? 'ar' : 'en')}
            aria-label={isAr ? 'EN — تبديل اللغة إلى الإنجليزية' : 'AR — Switch Language to Arabic'}
            className="inline-flex h-10 items-center gap-1 rounded-full px-2.5 text-xs font-medium text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]"
          >
            <Globe className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{language === 'en' ? 'AR' : 'EN'}</span>
          </button>

          <button
            type="button"
            onClick={() => setTheme(theme === 'dark' ? 'light' : theme === 'light' ? 'system' : 'dark')}
            title={
              theme === 'dark'
                ? isAr ? 'داكن (اضغط للفاتح)' : 'Dark (switch to Light)'
                : theme === 'light'
                  ? isAr ? 'فاتح (اضغط لتلقائي النظام)' : 'Light (switch to System)'
                  : isAr ? 'تلقائي النظام (اضغط للداكن)' : 'System (switch to Dark)'
            }
            aria-label={isAr ? 'تبديل المظهر الفاتح أو الداكن أو النظام' : 'Cycle Color Theme (Dark / Light / System)'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[var(--text-muted)] transition hover:text-[var(--text-primary)]"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : theme === 'light' ? (
              <Moon className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Monitor className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              playTick(soundEnabled, 480);
              setTerminalOpen(true);
            }}
            aria-label={isAr ? 'فتح الطرفية التفاعلية' : 'Open Interactive Terminal'}
            className="hidden h-9 items-center gap-1.5 rounded-full border border-[var(--hairline-strong)] bg-[var(--bg-surface)] px-3.5 font-mono-tech text-[11px] font-medium text-[var(--text-primary)] transition hover:border-[var(--accent)] md:inline-flex"
          >
            <Terminal className="h-3 w-3 text-[var(--accent-text)]" aria-hidden="true" />
            <span>CLI</span>
          </button>

          <button
            ref={menuBtnRef}
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? (isAr ? 'إغلاق القائمة' : 'Close Navigation Menu') : (isAr ? 'فتح القائمة' : 'Open Navigation Menu')}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--hairline)] text-[var(--text-secondary)] transition hover:border-[var(--accent)] xl:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Responsive Tablet / Mobile Drawer */}
      {mobileOpen && (
        <div
          id="mobile-navigation"
          className="border-t border-[var(--hairline)] bg-[var(--bg-primary)] px-4 py-4 shadow-2xl xl:hidden"
        >
          <div className="bezel-shell mx-auto max-w-5xl">
            <div className="bezel-core space-y-4 p-3 sm:p-4">
              <nav aria-label="Mobile Navigation" className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                {links.map((l, idx) => {
                  const active =
                    l.to === '/' ? pathname === '/' : pathname === l.to || pathname.startsWith(`${l.to}/`);
                  return (
                    <Link
                      key={l.to}
                      to={l.to}
                      aria-current={active ? 'page' : undefined}
                      onClick={() => setMobileOpen(false)}
                      className={`flex min-h-11 items-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium transition ${
                        active
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                          : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <span className="num font-mono-tech text-[10px] text-[var(--text-muted)]">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="truncate">{l.label}</span>
                    </Link>
                  );
                })}
              </nav>

              <div className="flex flex-wrap items-center gap-2 border-t border-[var(--hairline)] pt-3 md:hidden">
                <button
                  type="button"
                  onClick={toggleSound}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-[var(--hairline)] px-3.5 py-1.5 text-xs text-[var(--text-secondary)] sm:hidden"
                >
                  {soundEnabled ? (
                    <Volume2 className="h-3.5 w-3.5 text-[var(--accent-text)]" aria-hidden="true" />
                  ) : (
                    <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{isAr ? 'الصوت' : 'Sound'}</span>
                </button>
                <button
                  type="button"
                  onClick={toggleMusic}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-[var(--hairline)] px-3.5 py-1.5 text-xs text-[var(--text-secondary)]"
                >
                  <Music2 className={`h-3.5 w-3.5 ${musicEnabled ? 'text-[var(--accent-secondary)]' : ''}`} aria-hidden="true" />
                  <span>{isAr ? 'الموسيقى' : 'Music'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setClassicMode(!classicMode)}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-[var(--hairline)] px-3.5 py-1.5 text-xs text-[var(--text-secondary)]"
                >
                  <Eye className={`h-3.5 w-3.5 ${classicMode ? 'text-[var(--accent-text)]' : ''}`} aria-hidden="true" />
                  <span>{classicMode ? (isAr ? 'وضع 2D' : '2D Mode') : (isAr ? 'وضع 3D' : '3D Mode')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    setTerminalOpen(true);
                  }}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-[var(--hairline)] px-3.5 py-1.5 font-mono-tech text-xs text-[var(--text-primary)]"
                >
                  <Terminal className="h-3.5 w-3.5 text-[var(--accent-text)]" aria-hidden="true" />
                  <span>CLI</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
