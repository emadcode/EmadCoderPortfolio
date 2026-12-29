import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { lazy, Suspense, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AtmosphericCanvas } from './components/AtmosphericCanvas.js';
import { CustomCursor } from './components/CustomCursor.js';
import { Footer } from './components/Footer.js';
import { Navbar } from './components/Navbar.js';
import { NetworkStatusBanner } from './components/NetworkStatusBanner.js';
import { RouteProgressBar } from './components/RouteProgressBar.js';
import { apiFetch, hasLiveBackend } from './lib/api.js';
import { audioEngine } from './lib/audioEngine.js';
import {
  buildCanonicalUrl,
  DEFAULT_CANONICAL_ORIGIN,
  getRouteSeoMeta,
  isIndexableLocation,
} from './lib/seo.js';
import { useAppStore } from './store/useAppStore.js';

const HomePage = lazy(() => import('./pages/HomePage.js').then((m) => ({ default: m.HomePage })));
const AboutPage = lazy(() => import('./pages/AboutPage.js').then((m) => ({ default: m.AboutPage })));
const ProjectsPage = lazy(() => import('./pages/ProjectsPage.js').then((m) => ({ default: m.ProjectsPage })));
const ProjectDetailPage = lazy(() =>
  import('./pages/ProjectDetailPage.js').then((m) => ({ default: m.ProjectDetailPage })),
);
const HardwarePage = lazy(() => import('./pages/HardwarePage.js').then((m) => ({ default: m.HardwarePage })));
const HardwareDetailPage = lazy(() =>
  import('./pages/HardwareDetailPage.js').then((m) => ({ default: m.HardwareDetailPage })),
);
const ServicesPage = lazy(() => import('./pages/ServicesPage.js').then((m) => ({ default: m.ServicesPage })));
const GamingPage = lazy(() => import('./pages/GamingPage.js').then((m) => ({ default: m.GamingPage })));
const EmadOSPage = lazy(() => import('./pages/EmadOSPage.js').then((m) => ({ default: m.EmadOSPage })));
function Policy({privacy, ar}: {privacy:boolean; ar:boolean}) {
  const rows = privacy ? [
    [ar?'بيانات التواصل':'Contact details', ar?'نستخدم الاسم والبريد ورقم الهاتف الاختياري ونص الاستفسار للرد عليك. عند تفعيل الإرسال عبر الموقع يُحفظ الطلب في قاعدة البيانات وقد يصل إشعار بالبريد لصاحب الموقع.':'We use your name, email, optional phone and inquiry to respond. When direct submission is enabled, the request is stored in the site database and the owner may receive an email notification.'],
    [ar?'البريد وواتساب':'Email and WhatsApp', ar?'عند اختيار تطبيق خارجي تنتقل إليه المسودة. يتلقى واتساب الموضوع والرسالة في الرابط. راجع النص قبل المتابعة ولا تدرج كلمات مرور أو بيانات دفع.':'Choosing an external app passes it a draft. WhatsApp receives the subject and message in a URL. Review the text first and omit passwords and payment details.'],
    [ar?'التخزين والخدمات الخارجية':'Storage and external services',ar?'قد يحفظ المتصفح تفضيلاتك وتجميعاتك والصور محليًا. يمكنك مسحها من إعدادات الموقع. قد تعالج خدمات الاستضافة والحماية عنوان الشبكة لمنع إساءة الاستخدام. تخضع الروابط والفيديوهات الخارجية لسياسات مقدميها.':'Your browser may store preferences, builds and media locally. Clear site data to remove them. Hosting and abuse protection services may process network addresses. External websites and videos follow their providers’ policies.'],
    [ar?'طلبات الخصوصية':'Privacy requests',ar?'لطلب الاطلاع على استفسار أو تصحيحه أو حذفه، راسلنا من البريد الذي استخدمته.':'To request access, correction or deletion of an inquiry, contact us from the address used to submit it.']
  ] : [
    [ar?'الخدمات':'Services',ar?'إرسال استفسار لا يؤكد حجزًا أو شراءً. يتم الاتفاق على نطاق العمل والسعر والموعد قبل البدء.':'An inquiry does not confirm a booking or purchase. Scope, pricing and delivery dates are agreed before work begins.'],
    [ar?'العتاد والتجميعات':'Hardware and builds',ar?'المعاينات ثلاثية الأبعاد وتقديرات التوافق إرشادية. تحقق من رقم الإصدار والأبعاد والطاقة والضمان قبل الشراء. راجع دليل المصنع قبل الصيانة.':'3D previews and compatibility estimates are illustrative. Verify the exact revision, dimensions, power and warranty before purchasing. Follow the manufacturer’s service guide.'],
    [ar?'الأسعار وحقوق المحتوى':'Pricing and credits',ar?'الأسعار والتوافر لدى البائع قد يتغيران. تخضع الصور والمجسمات الخارجية لتراخيص أصحابها. لا تستخدم النماذج لإرسال رسائل مزعجة.':'Retailer pricing and stock may change. Third-party photos and models retain their respective licenses. Do not use the forms to send spam.']
  ];
  return <article className="mx-auto max-w-3xl px-5 py-10 sm:py-16"><h1 className="mb-8 font-display text-3xl font-bold">{privacy?(ar?'سياسة الخصوصية':'Privacy policy'):(ar?'شروط الاستخدام':'Terms of use')}</h1>
    {rows.map(([title,body])=><section key={title} className="border-t border-[var(--hairline)] py-5"><h2 className="mb-2 text-lg font-semibold">{title}</h2><p className="leading-8 text-[var(--text-secondary)]">{body}</p></section>)}
    <a dir="ltr" className="break-all underline" href="mailto:emad.abdelhalim.dev@gmail.com">emad.abdelhalim.dev@gmail.com</a></article>;
}
const ContactPage = lazy(() => import('./pages/ContactPage.js').then((m) => ({ default: m.ContactPage })));
const AdminPage = lazy(() => import('./pages/AdminPage.js').then((m) => ({ default: m.AdminPage })));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage.js').then((m) => ({ default: m.NotFoundPage })));
const LazyTerminalModal = lazy(() =>
  import('./components/TerminalWidget.js').then((m) => ({ default: m.TerminalModal })),
);
const LazyCommandPalette = lazy(() =>
  import('./components/CommandPalette.js').then((m) => ({ default: m.CommandPalette })),
);

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 60_000, retry: 1 } },
});

function RouteTracker() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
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
  const { language, theme, reducedMotion, terminalOpen, setTerminalOpen } = useAppStore();
  const [paletteOpen, setPaletteOpen] = useState(false);

  // Use the existing Web Audio UI cue for meaningful controls. Never autoplay sound.
  useEffect(()=>{
    let last=0;
    const onClick=(event:MouseEvent)=>{
      const target=event.target;
      if(!(target instanceof Element))return;
      const control=target.closest('main button:not(:disabled), main a[href], main summary');
      if(!control || control.hasAttribute('data-sound-managed') || control.getAttribute('aria-disabled')==='true' || performance.now()-last<60)return;
      const prefs=useAppStore.getState();
      if(!prefs.soundEnabled || prefs.audioMuted)return;
      last=performance.now();
      audioEngine.playUiTick(true,control.getAttribute('aria-pressed')==='true'?440:540);
    };
    document.addEventListener('click',onClick);
    return ()=>document.removeEventListener('click',onClick);
  },[]);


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
    const canonicalUrl = buildCanonicalUrl(pathname, canonicalOrigin);
    let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalUrl;

    // Route-specific localized SEO metadata
    const seo = getRouteSeoMeta(pathname, language);
    document.title = seo.title;
    const setMeta = (selector: string, attr: 'name' | 'property', key: string, value: string) => {
      let el = document.querySelector(selector) as HTMLMetaElement | null;
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.content = value;
    };
    setMeta('meta[name="description"]', 'name', 'description', seo.description);
    setMeta('meta[property="og:title"]', 'property', 'og:title', seo.title);
    setMeta('meta[property="og:description"]', 'property', 'og:description', seo.description);
    setMeta('meta[property="og:url"]', 'property', 'og:url', canonicalUrl);

    // hreflang alternates (EN, AR, x-default)
    for (const lang of ['en', 'ar', 'x-default']) {
      let link = document.querySelector(`link[rel="alternate"][hreflang="${lang}"]`) as HTMLLinkElement | null;
      if (!link) {
        link = document.createElement('link');
        link.rel = 'alternate';
        link.hreflang = lang;
        document.head.appendChild(link);
      }
      link.href = canonicalUrl;
    }
  }, [pathname, language]);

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
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      } else if (e.ctrlKey && e.key === '`') {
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
      <NetworkStatusBanner />
      <Navbar />

      <main
        id="main-content"
        tabIndex={-1}
        key={pathname}
        className={`relative z-10 min-h-screen flex-1 outline-none ${reducedMotion ? '' : 'route-enter'}`}
      >
        <Suspense fallback={<RouteLoader />}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/projects" element={<ProjectsPage />} />
            <Route path="/projects/:slug" element={<ProjectDetailPage />} />
            <Route path="/hardware" element={<HardwarePage />} />
            <Route path="/hardware/:id" element={<HardwareDetailPage />} />
            <Route path="/services" element={<ServicesPage />} />
            <Route path="/gaming" element={<GamingPage />} />
            <Route path="/os" element={<EmadOSPage />} />
            <Route path="/privacy" element={<Policy privacy ar={language === 'ar'} />} />
            <Route path="/terms" element={<Policy privacy={false} ar={language === 'ar'} />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route path="/preview" element={<Navigate to="/" replace />} />
            <Route path="/preview/*" element={<Navigate to="/" replace />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </main>

      <Footer />
      {terminalOpen && (
        <Suspense fallback={null}>
          <LazyTerminalModal />
        </Suspense>
      )}
      {paletteOpen && (
        <Suspense fallback={null}>
          <LazyCommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
        </Suspense>
      )}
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
