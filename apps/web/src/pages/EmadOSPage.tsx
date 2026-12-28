import {
  VERIFIED_EDUCATION,
  VERIFIED_GAMING_LIBRARY,
  VERIFIED_PROFILE,
  VERIFIED_PROJECTS,
  VERIFIED_SERVICES,
  VERIFIED_SKILLS,
} from '@emadcoder/shared/core';
import {
  Award,
  Cpu,
  FileText,
  FolderGit2,
  Gamepad2,
  Github,
  Mail,
  Maximize2,
  Minimize2,
  Settings,
  Terminal,
  User,
  Wrench,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { TerminalPane } from '../components/TerminalWidget.js';
import { useAppStore } from '../store/useAppStore.js';

type OSAppId =
  | 'about'
  | 'projects'
  | 'skills'
  | 'hardware'
  | 'gaming'
  | 'github'
  | 'certificates'
  | 'cv'
  | 'terminal'
  | 'settings'
  | 'contact';

interface OSWindow {
  id: OSAppId;
  title: string;
  x: number;
  y: number;
  w: number;
  h: number;
  minimized: boolean;
  maximized: boolean;
  z: number;
}

const OS_APPS: Array<{ id: OSAppId; title: string; icon: any }> = [
  { id: 'about', title: 'About Emad', icon: User },
  { id: 'projects', title: 'Projects', icon: FolderGit2 },
  { id: 'skills', title: 'Skills', icon: Cpu },
  { id: 'hardware', title: 'Hardware Lab', icon: Wrench },
  { id: 'gaming', title: 'Gaming', icon: Gamepad2 },
  { id: 'github', title: 'GitHub', icon: Github },
  { id: 'certificates', title: 'Certificates', icon: Award },
  { id: 'cv', title: 'CV Viewer', icon: FileText },
  { id: 'terminal', title: 'Terminal', icon: Terminal },
  { id: 'settings', title: 'Settings', icon: Settings },
  { id: 'contact', title: 'Contact', icon: Mail },
];

export function EmadOSPage() {
  const { theme, setTheme, language, setLanguage, qualityPreset, setQualityPreset } = useAppStore();
  const [launcherOpen, setLauncherOpen] = useState(false);
  const [topZ, setTopZ] = useState(10);
  const [windows, setWindows] = useState<OSWindow[]>([
    { id: 'about', title: 'About Emad', x: 165, y: 20, w: 440, h: 320, minimized: false, maximized: false, z: 9 },
    { id: 'terminal', title: 'Terminal', x: 625, y: 36, w: 460, h: 330, minimized: false, maximized: false, z: 10 },
  ]);

  const openApp = (id: OSAppId) => {
    const appMeta = OS_APPS.find((a) => a.id === id)!;
    const nextZ = topZ + 1;
    setTopZ(nextZ);
    setLauncherOpen(false);
    setWindows((prev) => {
      const existing = prev.find((w) => w.id === id);
      if (existing) {
        return prev.map((w) => (w.id === id ? { ...w, minimized: false, z: nextZ } : w));
      }
      return [
        ...prev,
        {
          id,
          title: appMeta.title,
          x: 60 + prev.length * 24,
          y: 30 + prev.length * 20,
          w: 480,
          h: 350,
          minimized: false,
          maximized: false,
          z: nextZ,
        },
      ];
    });
  };

  const focusWindow = (id: OSAppId) => {
    const nextZ = topZ + 1;
    setTopZ(nextZ);
    setWindows((prev) => prev.map((w) => (w.id === id ? { ...w, z: nextZ } : w)));
  };

  const startDrag = (id: OSAppId, e: React.MouseEvent) => {
    const win = windows.find((w) => w.id === id);
    if (!win || win.maximized) return;
    focusWindow(id);
    const startX = e.clientX - win.x;
    const startY = e.clientY - win.y;

    const onMove = (ev: MouseEvent) => {
      setWindows((prev) =>
        prev.map((w) => (w.id === id ? { ...w, x: Math.max(0, ev.clientX - startX), y: Math.max(0, ev.clientY - startY) } : w)),
      );
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const renderAppContent = (id: OSAppId) => {
    switch (id) {
      case 'about':
        return (
          <div className="space-y-2 text-sm">
            <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">{VERIFIED_PROFILE.fullNameEn}</h3>
            <p className="text-xs font-medium text-[var(--accent-text)]">{VERIFIED_PROFILE.headlineEn}</p>
            <p className="text-[var(--text-secondary)]">{VERIFIED_PROFILE.bioEn}</p>
          </div>
        );
      case 'projects':
        return (
          <div className="space-y-2.5 text-xs">
            {VERIFIED_PROJECTS.map((p) => (
              <div key={p.slug} className="rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-primary)] p-3">
                <p className="font-display text-sm font-bold text-[var(--accent-text)]">{p.titleEn}</p>
                <p className="mt-1 text-[var(--text-secondary)]">{p.summaryEn}</p>
              </div>
            ))}
          </div>
        );
      case 'skills':
        return (
          <div className="flex flex-wrap gap-1.5">
            {VERIFIED_SKILLS.map((s) => (
              <span key={s.slug} className="rounded border border-[var(--hairline-strong)] bg-[var(--bg-primary)] px-2 py-1 font-mono-tech text-xs text-[var(--text-primary)]">
                {s.nameEn}
              </span>
            ))}
          </div>
        );
      case 'hardware':
        return (
          <ul className="space-y-2 text-xs">
            {VERIFIED_SERVICES.map((s) => (
              <li key={s.slug} className="rounded border border-[var(--hairline-strong)] bg-[var(--bg-primary)] p-2.5 text-[var(--text-secondary)]">
                <strong className="text-[var(--accent-text)]">{s.titleEn}:</strong> {s.descriptionEn}
              </li>
            ))}
          </ul>
        );
      case 'gaming':
        return (
          <div className="space-y-2 text-xs">
            {VERIFIED_GAMING_LIBRARY.map((g) => (
              <div key={g.slug} className="rounded border border-[var(--hairline-strong)] bg-[var(--bg-primary)] p-2.5">
                <p className="font-bold text-[var(--text-primary)]">{g.title}</p>
                <p className="text-[var(--text-muted)]">{g.platform} • {g.genre}</p>
              </div>
            ))}
          </div>
        );
      case 'github':
        return (
          <div className="space-y-2 text-xs text-[var(--text-secondary)]">
            <p>GitHub: <a href="https://github.com/emadcode" target="_blank" rel="noreferrer" className="text-[var(--accent-text)] underline">github.com/emadcode</a></p>
            <p>Featured: SmartServicesBot, LaRose.js, Noor Al-Quran, DeepVision.</p>
          </div>
        );
      case 'certificates':
        return (
          <div className="space-y-2 text-xs">
            {VERIFIED_EDUCATION.map((e) => (
              <div key={e.id} className="rounded border border-[var(--hairline-strong)] bg-[var(--bg-primary)] p-2.5">
                <p className="font-bold text-[var(--text-primary)]">{e.degreeEn}</p>
                <p className="text-[var(--text-muted)]">{e.institutionEn} ({e.status})</p>
              </div>
            ))}
          </div>
        );
      case 'cv':
        return (
          <div className="space-y-2 text-xs text-[var(--text-secondary)]">
            <h3 className="font-display text-base font-bold text-[var(--text-primary)]">{VERIFIED_PROFILE.fullNameEn}</h3>
            <p>Email: {VERIFIED_PROFILE.email}</p>
            <p>Education: Bachelor's Degree in Information Systems | ALX</p>
            <p>Experience: {VERIFIED_PROFILE.hardwareYears} years Hardware &amp; PC Building | {VERIFIED_PROFILE.programmingYears} years Programming</p>
          </div>
        );
      case 'terminal':
        return <TerminalPane embedded onExit={() => setWindows((w) => w.filter((x) => x.id !== 'terminal'))} />;
      case 'settings':
        return (
          <div className="space-y-3 text-xs text-[var(--text-primary)]">
            <div className="flex items-center justify-between">
              <span>Theme</span>
              <button
                type="button"
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                className="rounded border border-[var(--accent)] px-2.5 py-1 font-medium text-[var(--accent-text)]"
              >
                {theme}
              </button>
            </div>
            <div className="flex items-center justify-between">
              <span>Language</span>
              <button
                type="button"
                onClick={() => setLanguage(language === 'en' ? 'ar' : 'en')}
                className="rounded border border-[var(--accent)] px-2.5 py-1 font-medium text-[var(--accent-text)]"
              >
                {language.toUpperCase()}
              </button>
            </div>
            <div className="flex items-center justify-between">
              <span>3D Quality</span>
              <select
                value={qualityPreset}
                onChange={(e) => setQualityPreset(e.target.value as any)}
                className="rounded border border-[var(--hairline-strong)] bg-[var(--bg-primary)] px-2 py-1 text-[var(--text-primary)]"
              >
                <option value="auto">Auto</option>
                <option value="high">High</option>
                <option value="low">Low</option>
              </select>
            </div>
          </div>
        );
      case 'contact':
        return (
          <div className="space-y-2 text-xs text-[var(--text-secondary)]">
            <p>Email: <a href={`mailto:${VERIFIED_PROFILE.email}`} className="text-[var(--accent-text)] underline">{VERIFIED_PROFILE.email}</a></p>
            <p>WhatsApp: <a href="https://wa.me/201028835231" target="_blank" rel="noreferrer" className="text-[var(--accent-text)] underline">+20 102 883 5231</a></p>
          </div>
        );
    }
  };

  return (
    <div className="relative flex h-[calc(100vh-110px)] flex-col overflow-hidden bg-[var(--bg-primary)] grid-blueprint lg:h-[calc(100vh-64px)]">
      {/* Desktop Shortcuts */}
      <div className="grid grid-cols-3 gap-3 p-4 sm:flex sm:flex-col sm:flex-wrap sm:w-36">
        {OS_APPS.slice(0, 6).map((app) => {
          const Icon = app.icon;
          return (
            <button
              key={app.id}
              type="button"
              onClick={() => openApp(app.id)}
              className="flex flex-col items-center gap-1.5 rounded-lg p-2 text-center text-xs text-[var(--text-secondary)] transition hover:bg-[var(--accent-soft)] hover:text-[var(--text-primary)]"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--hairline-strong)] bg-[var(--bg-surface)] text-[var(--accent-text)] shadow-sm">
                <Icon className="h-5 w-5" />
              </span>
              <span>{app.title}</span>
            </button>
          );
        })}
      </div>

      {/* Draggable Desktop Windows (lg+) & Stacked Mobile Cards */}
      <div className="pointer-events-none absolute inset-0 hidden lg:block">
        {windows
          .filter((w) => !w.minimized)
          .map((w) => (
            <div
              key={w.id}
              onMouseDown={() => focusWindow(w.id)}
              style={{
                zIndex: w.z,
                left: w.maximized ? 0 : w.x,
                top: w.maximized ? 0 : w.y,
                width: w.maximized ? '100%' : w.w,
                height: w.maximized ? 'calc(100% - 48px)' : w.h,
              }}
              className="pointer-events-auto absolute flex flex-col overflow-hidden rounded-xl border border-[var(--hairline-strong)] bg-[var(--bg-surface)] shadow-2xl"
            >
              <div
                onMouseDown={(e) => startDrag(w.id, e)}
                className="flex cursor-move items-center justify-between border-b border-[var(--hairline)] bg-[var(--bg-elevated)] px-3 py-2 text-[var(--text-primary)]"
              >
                <span className="font-mono-tech text-xs font-semibold">{w.title}</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label={`Minimize ${w.title}`}
                    onClick={() =>
                      setWindows((prev) => prev.map((x) => (x.id === w.id ? { ...x, minimized: true } : x)))
                    }
                    className="rounded p-1 hover:bg-[var(--accent-soft)]"
                  >
                    <Minimize2 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Maximize ${w.title}`}
                    onClick={() =>
                      setWindows((prev) =>
                        prev.map((x) => (x.id === w.id ? { ...x, maximized: !x.maximized } : x)),
                      )
                    }
                    className="rounded p-1 hover:bg-[var(--accent-soft)]"
                  >
                    <Maximize2 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Close ${w.title}`}
                    onClick={() => setWindows((prev) => prev.filter((x) => x.id !== w.id))}
                    className="rounded p-1 hover:bg-[var(--status-danger-bg)] hover:text-[var(--status-danger)]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <div className={`flex-1 overflow-y-auto ${w.id === 'terminal' ? 'p-0' : 'p-4'}`}>
                {renderAppContent(w.id)}
              </div>
            </div>
          ))}
      </div>

      {/* Mobile-friendly OS Stack */}
      <div className="flex-1 space-y-3 overflow-y-auto p-4 lg:hidden">
        {windows.map((w) => (
          <div key={w.id} className="surface-panel rounded-xl p-4">
            <div className="mb-2 flex items-center justify-between border-b border-[var(--hairline)] pb-2">
              <span className="font-mono-tech text-xs font-bold text-[var(--text-primary)]">{w.title}</span>
              <button
                type="button"
                onClick={() => setWindows((prev) => prev.filter((x) => x.id !== w.id))}
                className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                Close
              </button>
            </div>
            {renderAppContent(w.id)}
          </div>
        ))}
      </div>

      {/* App Launcher Menu */}
      {launcherOpen && (
        <div className="absolute bottom-14 start-3 z-50 grid w-72 grid-cols-3 gap-2 rounded-xl border border-[var(--hairline-strong)] bg-[var(--bg-surface)] p-3 shadow-2xl">
          {OS_APPS.map((app) => {
            const Icon = app.icon;
            return (
              <button
                key={app.id}
                type="button"
                onClick={() => openApp(app.id)}
                className="flex flex-col items-center gap-1 rounded-lg p-2 text-[11px] text-[var(--text-secondary)] transition hover:bg-[var(--accent-soft)] hover:text-[var(--text-primary)]"
              >
                <Icon className="h-4 w-4 text-[var(--accent-text)]" />
                <span className="w-full truncate text-center">{app.title}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Taskbar */}
      <div className="z-40 mt-auto flex h-12 items-center justify-between border-t border-[var(--hairline-strong)] bg-[var(--bg-surface)]/95 px-3 backdrop-blur-md">
        <div className="flex items-center gap-2 overflow-x-auto">
          <button
            type="button"
            onClick={() => setLauncherOpen(!launcherOpen)}
            className="rounded-md bg-[var(--accent)] px-3 py-1.5 font-mono-tech text-xs font-bold text-white transition hover:bg-[var(--accent-hover)]"
          >
            EMAD OS
          </button>
          {windows.map((w) => (
            <button
              key={w.id}
              type="button"
              onClick={() =>
                setWindows((prev) =>
                  prev.map((x) => (x.id === w.id ? { ...x, minimized: false, z: topZ + 1 } : x)),
                )
              }
              className="rounded-md border border-[var(--hairline-strong)] bg-[var(--bg-elevated)] px-2.5 py-1 font-mono-tech text-xs text-[var(--text-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--text-primary)]"
            >
              {w.title}
            </button>
          ))}
        </div>
        <span className="hidden font-mono-tech text-xs text-[var(--text-muted)] sm:inline">
          {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </span>
      </div>
    </div>
  );
}
