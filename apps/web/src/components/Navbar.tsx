import { Eye, Globe, Menu, Moon, Music2, Sun, Terminal, Volume2, VolumeX, X } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { translations } from '../lib/i18n.js';
import { playBootChime, playTick, setAmbientMusic } from '../lib/sound.js';
import { useAppStore } from '../store/useAppStore.js';
import { AudioMixerPopover } from './AudioMixerPopover.js';

export function Navbar() {
  const { pathname } = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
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
    { to: '/hardware', label: t.hardware },
    { to: '/services', label: t.services },
    { to: '/gaming', label: t.gaming },
    { to: '/os', label: t.os },
    { to: '/contact', label: t.contact },
  ];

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
    <header className="sticky top-0 z-40 w-full border-b border-[var(--border-subtle)]/70 bg-[var(--bg-primary)]/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3.5 py-3 sm:px-6 lg:px-8">
        {/* Bespoke Minimal Brand Identity */}
        <Link
          to="/"
          onClick={() => {
            setMobileOpen(false);
            playTick(soundEnabled, 520);
          }}
          className="flex shrink-0 items-center gap-2 text-sm font-semibold tracking-tight"
        >
          <svg viewBox="0 0 36 36" className="h-7 w-7 shrink-0" aria-hidden="true">
            <rect width="36" height="36" rx="9" fill="#0B101B" stroke="#377DFF" strokeWidth="1.2" />
            <path d="M9.5 12H16.5M9.5 18H14.8M9.5 24H16.5M9.5 12V24" stroke="#F5F7FA" strokeWidth="2.3" strokeLinecap="round" />
            <path
              d="M26.5 13.6C25.4 12.4 24.1 11.9 22.6 11.9C19.8 11.9 18.5 14.3 18.5 18C18.5 21.7 19.8 24.1 22.6 24.1C24.2 24.1 25.5 23.6 26.5 22.3"
              stroke="#377DFF"
              strokeWidth="2.3"
              strokeLinecap="round"
              fill="none"
            />
            <circle cx="27.2" cy="9.6" r="1.9" fill="#EF4444" />
          </svg>
          <span className="font-mono-tech text-xs font-semibold tracking-wider text-[var(--text-primary)]">
            emad<span className="text-[#377DFF]">.coder</span>
          </span>
        </Link>

        {/* Airy Editorial Center Navigation (xl+ prevents overflow at 1024px–1279px & Arabic RTL) */}
        <nav aria-label="Primary Navigation" className="hidden items-center gap-4 xl:flex xl:gap-5">
          {links.map((l) => {
            const active = pathname === l.to;
            return (
              <Link
                key={l.to}
                to={l.to}
                onClick={() => playTick(soundEnabled, 600)}
                className={`relative whitespace-nowrap py-1 text-[13px] font-medium transition-colors ${
                  active
                    ? 'text-[var(--text-primary)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {l.label}
                {active && (
                  <span className="absolute inset-x-0 -bottom-[13px] h-[2px] bg-[#377DFF]" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Minimal Ghost Utilities (compact on 320px, all tools inside drawer on < xl) */}
        <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
          <button
            type="button"
            onClick={toggleMusic}
            title={musicEnabled ? 'Pause Ambient Music' : 'Play Ambient Music'}
            aria-label="Toggle Ambient Music"
            aria-pressed={musicEnabled}
            className={`hidden rounded-full p-2 transition md:inline-flex ${
              musicEnabled ? 'text-[#F59E0B]' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Music2 className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={toggleSound}
            title={soundEnabled ? 'Mute UI Sound' : 'Enable UI Sound'}
            aria-label="Toggle UI Sound"
            aria-pressed={soundEnabled}
            className={`hidden rounded-full p-2 transition sm:inline-flex ${
              soundEnabled ? 'text-[#377DFF]' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>

          <AudioMixerPopover />

          <button
            type="button"
            onClick={() => setClassicMode(!classicMode)}
            title={classicMode ? 'Enable 3D' : 'Classic 2D Mode'}
            aria-label="Toggle 3D / 2D Mode"
            aria-pressed={classicMode}
            className={`hidden rounded-full p-2 transition md:inline-flex ${
              classicMode ? 'text-[#377DFF]' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Eye className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setLanguage(language === 'en' ? 'ar' : 'en')}
            aria-label="Switch Language"
            className="flex items-center gap-1 rounded-full px-2 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]"
          >
            <Globe className="h-3.5 w-3.5" />
            <span>{language === 'en' ? 'AR' : 'EN'}</span>
          </button>

          <button
            type="button"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            aria-label="Toggle Color Theme"
            className="rounded-full p-2 text-[var(--text-muted)] transition hover:text-[var(--text-primary)]"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => {
              playTick(soundEnabled, 480);
              setTerminalOpen(true);
            }}
            aria-label="Open Interactive Terminal"
            className="hidden items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 px-3 py-1.5 font-mono-tech text-[11px] font-medium text-[var(--text-primary)] transition hover:border-[#377DFF] md:inline-flex"
          >
            <Terminal className="h-3 w-3 text-[#377DFF]" />
            <span>CLI</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle Navigation Menu"
            aria-expanded={mobileOpen}
            className="rounded-full p-2 text-[var(--text-secondary)] xl:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Responsive Tablet / Mobile Drawer with ALL links + utility controls */}
      {mobileOpen && (
        <div className="space-y-3 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-4 xl:hidden">
          <nav aria-label="Mobile Navigation" className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {links.map((l) => {
              const active = pathname === l.to;
              return (
                <Link
                  key={l.to}
                  to={l.to}
                  onClick={() => setMobileOpen(false)}
                  className={`rounded-lg px-3 py-2 text-sm font-medium ${
                    active ? 'bg-[#377DFF] text-white' : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
                  }`}
                >
                  {l.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-3 md:hidden">
            <button
              type="button"
              onClick={toggleSound}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] px-3 py-1.5 text-xs text-[var(--text-secondary)] sm:hidden"
            >
              {soundEnabled ? <Volume2 className="h-3.5 w-3.5 text-[#377DFF]" /> : <VolumeX className="h-3.5 w-3.5" />}
              <span>{isAr ? 'الصوت' : 'Sound'}</span>
            </button>
            <button
              type="button"
              onClick={toggleMusic}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] px-3 py-1.5 text-xs text-[var(--text-secondary)]"
            >
              <Music2 className={`h-3.5 w-3.5 ${musicEnabled ? 'text-[#F59E0B]' : ''}`} />
              <span>{isAr ? 'الموسيقى' : 'Music'}</span>
            </button>
            <button
              type="button"
              onClick={() => setClassicMode(!classicMode)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] px-3 py-1.5 text-xs text-[var(--text-secondary)]"
            >
              <Eye className={`h-3.5 w-3.5 ${classicMode ? 'text-[#377DFF]' : ''}`} />
              <span>{classicMode ? '2D Mode' : '3D Mode'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                setTerminalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] px-3 py-1.5 font-mono-tech text-xs text-[var(--text-primary)]"
            >
              <Terminal className="h-3.5 w-3.5 text-[#377DFF]" />
              <span>CLI</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
