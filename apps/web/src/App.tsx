import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom';
import { AIAssistantWidget } from './components/AIAssistantWidget.js';
import { AtmosphericCanvas } from './components/AtmosphericCanvas.js';
import { CustomCursor } from './components/CustomCursor.js';
import { Navbar } from './components/Navbar.js';
import { TerminalModal } from './components/TerminalWidget.js';
import { apiFetch } from './lib/api.js';
import { audioEngine } from './lib/audioEngine.js';
import { useAppStore } from './store/useAppStore.js';

const HomePage = lazy(() => import('./pages/HomePage.js').then((m) => ({ default: m.HomePage })));
const AboutPage = lazy(() => import('./pages/AboutPage.js').then((m) => ({ default: m.AboutPage })));
const ProjectsPage = lazy(() => import('./pages/ProjectsPage.js').then((m) => ({ default: m.ProjectsPage })));
const ProjectDetailPage = lazy(() =>
  import('./pages/ProjectDetailPage.js').then((m) => ({ default: m.ProjectDetailPage })),
);
const HardwarePage = lazy(() => import('./pages/HardwarePage.js').then((m) => ({ default: m.HardwarePage })));
const ServicesPage = lazy(() => import('./pages/ServicesPage.js').then((m) => ({ default: m.ServicesPage })));
const GamingPage = lazy(() => import('./pages/GamingPage.js').then((m) => ({ default: m.GamingPage })));
const EmadOSPage = lazy(() => import('./pages/EmadOSPage.js').then((m) => ({ default: m.EmadOSPage })));
const ContactPage = lazy(() => import('./pages/ContactPage.js').then((m) => ({ default: m.ContactPage })));
const AdminPage = lazy(() => import('./pages/AdminPage.js').then((m) => ({ default: m.AdminPage })));

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 60_000, retry: 1 } },
});

function RouteTracker() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
    audioEngine.setSection(pathname);
    apiFetch('/api/v1/analytics/event', {
      method: 'POST',
      body: JSON.stringify({ eventType: 'page_view', path: pathname }),
    }).catch(() => {});
  }, [pathname]);
  return null;
}

function AppShell() {
  const { language, theme, setTerminalOpen } = useAppStore();

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
  }, [language]);

  useEffect(() => {
    const isProdDomain =
      window.location.hostname === 'emadcoder.com' ||
      window.location.hostname === 'www.emadcoder.com';
    let meta = document.querySelector('meta[name="robots"]') as HTMLMetaElement | null;
    if (!isProdDomain) {
      if (!meta) {
        meta = document.createElement('meta');
        meta.name = 'robots';
        document.head.appendChild(meta);
      }
      meta.content = 'noindex, nofollow';
    } else if (meta) {
      meta.content = 'index, follow';
    }
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    const isLight =
      theme === 'light' ||
      (theme === 'system' && window.matchMedia('(prefers-color-scheme: light)').matches);
    root.classList.toggle('light', isLight);
    root.classList.toggle('dark', !isLight);
  }, [theme]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key === '`') {
        e.preventDefault();
        setTerminalOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setTerminalOpen]);

  return (
    <div className="relative flex min-h-screen flex-col">
      <AtmosphericCanvas />
      <RouteTracker />
      <Navbar />
      <main className="relative z-10 flex-1">
        <Suspense
          fallback={
            <div className="flex h-64 items-center justify-center font-mono-tech text-xs text-[var(--text-muted)]">
              LOADING_MODULE...
            </div>
          }
        >
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/projects" element={<ProjectsPage />} />
            <Route path="/projects/:slug" element={<ProjectDetailPage />} />
            <Route path="/hardware" element={<HardwarePage />} />
            <Route path="/services" element={<ServicesPage />} />
            <Route path="/gaming" element={<GamingPage />} />
            <Route path="/os" element={<EmadOSPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/admin" element={<AdminPage />} />
          </Routes>
        </Suspense>
      </main>
      <footer className="relative z-10 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 px-4 py-6 pb-20 text-xs text-[var(--text-muted)] backdrop-blur sm:pb-6 sm:pe-40">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
          <p>© {new Date().getFullYear()} Emad Abdelhalim Ahmed (EMAD CODER). I Fix. I Build. I Code.</p>
          <div className="flex items-center gap-4">
            <a href="https://github.com/emadcode" target="_blank" rel="noreferrer" className="hover:text-[#377DFF]">
              GitHub
            </a>
            <Link to="/os" className="hover:text-[#377DFF]">
              EMAD OS
            </Link>
            <Link to="/admin" className="hover:text-[#377DFF]">
              Admin
            </Link>
          </div>
        </div>
      </footer>
      <TerminalModal />
      <AIAssistantWidget />
      <CustomCursor />
    </div>
  );
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <AppShell />
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
