import { Cpu, Eye, Globe, Menu, Moon, Sun, Terminal, Volume2, VolumeX, X } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { translations } from '../lib/i18n.js';
import { playBootChime, playTick } from '../lib/sound.js';
import { useAppStore } from '../store/useAppStore.js';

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
    setTerminalOpen,
  } = useAppStore();
  const t = translations[language].nav;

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

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-primary)]/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-3 sm:px-6">
        <Link
          to="/"
          onClick={() => playTick(soundEnabled, 520)}
          className="flex items-center gap-2.5 font-display text-sm font-bold tracking-wider uppercase"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#377DFF] text-white">
            <Cpu className="h-4 w-4" />
          </span>
          <span>EMAD CODER</span>
        </Link>

        <nav aria-label="Primary Navigation" className="hidden items-center gap-1 lg:flex">
          {links.map((l) => {
            const active = pathname === l.to;
            return (
              <Link
                key={l.to}
                to={l.to}
                onClick={() => playTick(soundEnabled, 600)}
                className={`relative px-3 py-1.5 text-xs font-medium tracking-wide transition-colors ${
                  active
                    ? 'text-[#377DFF]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {l.label}
                {active && (
                  <span className="absolute inset-x-3 -bottom-[13px] h-[2px] bg-[#377DFF]" />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              const next = !soundEnabled;
              setSoundEnabled(next);
              if (next) playBootChime(true);
            }}
            title={soundEnabled ? 'Mute UI Sound' : 'Enable Subtle UI Sound'}
            aria-label="Toggle UI Sound"
            aria-pressed={soundEnabled}
            className={`rounded-md border p-1.5 transition ${
              soundEnabled
                ? 'border-[#377DFF] text-[#377DFF]'
                : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[#377DFF]'
            }`}
          >
            {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => {
              playTick(soundEnabled, 480);
              setTerminalOpen(true);
            }}
            title="Open Terminal (Ctrl+`)"
            aria-label="Open Interactive Terminal"
            className="rounded-md border border-[var(--border-subtle)] p-1.5 text-[var(--text-secondary)] hover:border-[#377DFF] hover:text-[#377DFF]"
          >
            <Terminal className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setClassicMode(!classicMode)}
            title={classicMode ? 'Enable 3D Studio' : 'Switch to Classic Accessible View'}
            aria-pressed={classicMode}
            className={`hidden items-center gap-1 rounded-md border px-2 py-1 font-mono-tech text-[11px] sm:flex ${
              classicMode
                ? 'border-[#377DFF] bg-[#377DFF]/15 text-[#377DFF]'
                : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[#377DFF]'
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            <span>{classicMode ? '2D' : '3D'}</span>
          </button>

          <button
            type="button"
            onClick={() => setLanguage(language === 'en' ? 'ar' : 'en')}
            aria-label="Switch Language"
            className="flex items-center gap-1 rounded-md border border-[var(--border-subtle)] px-2 py-1 text-xs font-medium text-[var(--text-secondary)] hover:border-[#377DFF]"
          >
            <Globe className="h-3.5 w-3.5" />
            <span>{language === 'en' ? 'عربي' : 'EN'}</span>
          </button>

          <button
            type="button"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            aria-label="Toggle Color Theme"
            className="rounded-md border border-[var(--border-subtle)] p-1.5 text-[var(--text-secondary)] hover:border-[#377DFF]"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle Navigation Menu"
            aria-expanded={mobileOpen}
            className="rounded-md border border-[var(--border-subtle)] p-1.5 text-[var(--text-secondary)] lg:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Clean Mobile Drawer (zero horizontal overflow) */}
      {mobileOpen && (
        <nav
          aria-label="Mobile Navigation"
          className="grid grid-cols-2 gap-1.5 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 lg:hidden"
        >
          {links.map((l) => {
            const active = pathname === l.to;
            return (
              <Link
                key={l.to}
                to={l.to}
                onClick={() => setMobileOpen(false)}
                className={`rounded-md px-3 py-2 text-xs font-medium ${
                  active ? 'bg-[#377DFF] text-white' : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
                }`}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>
      )}
    </header>
  );
}
