import { Cpu, Globe, Monitor, Moon, Sun, Terminal, Eye } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { translations } from '../lib/i18n.js';
import { useAppStore } from '../store/useAppStore.js';

export function Navbar() {
  const { pathname } = useLocation();
  const {
    language,
    setLanguage,
    theme,
    setTheme,
    classicMode,
    setClassicMode,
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
    <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-primary)]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link
          to="/"
          className="flex items-center gap-2.5 font-display text-sm font-bold tracking-wider uppercase"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#377DFF] text-white">
            <Cpu className="h-4 w-4" />
          </span>
          <span>EMAD CODER</span>
          <span className="hidden rounded border border-[#377DFF]/40 bg-[#377DFF]/10 px-1.5 py-0.5 font-mono-tech text-[10px] text-[#377DFF] sm:inline-block">
            ONLINE
          </span>
        </Link>

        <nav aria-label="Primary Navigation" className="hidden items-center gap-1 lg:flex">
          {links.map((l) => {
            const active = pathname === l.to;
            return (
              <Link
                key={l.to}
                to={l.to}
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[#377DFF]/15 text-[#377DFF]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                }`}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setTerminalOpen(true)}
            title="Open Terminal (Ctrl+`)"
            aria-label="Open Interactive Terminal"
            className="rounded-md border border-[var(--border-subtle)] p-2 text-[var(--text-secondary)] hover:border-[#377DFF] hover:text-[#377DFF]"
          >
            <Terminal className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setClassicMode(!classicMode)}
            title={classicMode ? 'Enable 3D Mode' : 'Switch to Classic Accessible View'}
            aria-pressed={classicMode}
            className={`flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs font-medium ${
              classicMode
                ? 'border-[#377DFF] bg-[#377DFF]/15 text-[#377DFF]'
                : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[#377DFF]'
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{classicMode ? '2D' : '3D'}</span>
          </button>

          <button
            type="button"
            onClick={() => setLanguage(language === 'en' ? 'ar' : 'en')}
            aria-label="Switch Language"
            className="flex items-center gap-1 rounded-md border border-[var(--border-subtle)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[#377DFF]"
          >
            <Globe className="h-3.5 w-3.5" />
            <span>{language === 'en' ? 'عربي' : 'EN'}</span>
          </button>

          <button
            type="button"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            aria-label="Toggle Color Theme"
            className="rounded-md border border-[var(--border-subtle)] p-2 text-[var(--text-secondary)] hover:border-[#377DFF]"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <Link
            to="/os"
            className="hidden items-center gap-1 rounded-md bg-[#377DFF] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#5390FF] sm:flex lg:hidden"
          >
            <Monitor className="h-3.5 w-3.5" />
            <span>OS</span>
          </Link>
        </div>
      </div>

      {/* Mobile horizontal nav */}
      <nav
        aria-label="Mobile Navigation"
        className="flex gap-1 overflow-x-auto border-t border-[var(--border-subtle)] px-4 py-2 lg:hidden"
      >
        {links.map((l) => {
          const active = pathname === l.to;
          return (
            <Link
              key={l.to}
              to={l.to}
              className={`shrink-0 rounded-md px-2.5 py-1 text-xs font-medium ${
                active ? 'bg-[#377DFF] text-white' : 'text-[var(--text-secondary)]'
              }`}
            >
              {l.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
