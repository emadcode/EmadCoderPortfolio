import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AIAssistantWidget } from './components/AIAssistantWidget.js';
import { AtmosphericCanvas } from './components/AtmosphericCanvas.js';
import { CustomCursor } from './components/CustomCursor.js';
import { Footer } from './components/Footer.js';
import { Navbar } from './components/Navbar.js';
import { RouteProgressBar } from './components/RouteProgressBar.js';
import { TerminalModal } from './components/TerminalWidget.js';
import { apiFetch, hasLiveBackend } from './lib/api.js';
import { audioEngine } from './lib/audioEngine.js';
import { buildCanonicalUrl, DEFAULT_CANONICAL_ORIGIN, isIndexableLocation } from './lib/seo.js';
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
    if (hasLiveBackend()) {
      apiFetch('/api/v1/analytics/event', {
        method: 'POST',
        body: JSON.stringify({ eventType: 'page_view', path: pathname }),
      }).catch(() => {});
    }
  }, [pathname]);
  return null;
}

function RouteLoader() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="mx-auto flex min-h-[42vh] max-w-7xl flex-col items-center justify-center gap-3 px-4"
    >
      <div className="h-[2px] w-36 overflow-hidden rounded-full bg-[var(--hairline-strong)]">
        <div className="h-full w-1/2 animate-pulse rounded-full bg-[var(--accent)]" />
      </div>
      <span className="sr-only">Loading page</span>
    </div>
  );
}

function AppShell() {
  const { pathname } = useLocation();
  const { language, theme, reducedMotion, setTerminalOpen } = useAppStore();

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
  }, [language]);

  useEffect(() => {
    const indexable = isIndexableLocation(window.location.hostname, window.location.pathname);
    let meta = document.querySelector('meta[name="robots"]') as HTMLMetaElement | null;
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'robots';
      document.head.appendChild(meta);
    }
    meta.content = indexable ? 'index, follow' : 'noindex, nofollow';

    const canonicalOrigin = import.meta.env.VITE_CANONICAL_ORIGIN || DEFAULT_CANONICAL_ORIGIN;
    let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = buildCanonicalUrl(pathname, canonicalOrigin);
  }, [pathname]);

  useEffect(() => {
    const root = document.documentElement;
    const mq = window.matchMedia('(prefers-color-scheme: light)');
    const apply = () => {
      const isLight = theme === 'light' || (theme === 'system' && mq.matches);
      root.classList.toggle('light', isLight);
      root.classList.toggle('dark', !isLight);
    };
    apply();
    if (theme === 'system') {
      mq.addEventListener('change', apply);
      return () => mq.removeEventListener('change', apply);
    }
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
      {/* Accessible Skip Link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[100] focus:rounded-full focus:border focus:border-[var(--accent)] focus:bg-[var(--bg-surface)] focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-[var(--text-primary)] focus:shadow-lg"
      >
        {language === 'ar' ? 'تخطي إلى المحتوى' : 'Skip to content'}
      </a>

      <AtmosphericCanvas />
      <RouteProgressBar />
      <RouteTracker />
      <Navbar />

      <main
        id="main-content"
        tabIndex={-1}
        key={pathname}
        className={`relative z-10 flex-1 outline-none ${reducedMotion ? '' : 'route-enter'}`}
      >
        <Suspense fallback={<RouteLoader />}>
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
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </main>

      <Footer />
      <TerminalModal />
      <AIAssistantWidget />
      <CustomCursor />
      <div className="emad-grain" aria-hidden="true" />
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
