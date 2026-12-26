import { PC_BUILD_CATEGORIES, RGB_PRESETS, SKILL_CATEGORY_META, VERIFIED_PROFILE } from '@emadcoder/shared';
import { Database, Download, Gamepad2, LogOut, RefreshCw, Shield, Sliders, Upload } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch, hasLiveBackend } from '../lib/api.js';
import { useAppStore } from '../store/useAppStore.js';

type AdminTab = 'overview' | 'profile' | 'projects' | 'hardware' | 'gaming' | 'eco' | 'media' | 'inbox' | 'appearance' | 'preview' | 'system';

export function AdminPage() {
  const {
    language,
    setLanguage,
    cursorEnabled,
    setCursorEnabled,
    mouseSensitivity,
    setMouseSensitivity,
    soundEnabled,
    setSoundEnabled,
    musicEnabled,
    setMusicEnabled,
  } = useAppStore();
  const isAr = language === 'ar';

  const [user, setUser] = useState<{ email: string; displayName: string } | null>(null);
  const [csrfToken, setCsrfToken] = useState<string>('');
  const [email, setEmail] = useState('emad.abdelhalim.dev@gmail.com');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [tab, setTab] = useState<AdminTab>('overview');

  const [overview, setOverview] = useState<any>(null);
  const [projects, setProjects] = useState<any[]>([]);
  const [hardwareCatalog, setHardwareCatalog] = useState<any[]>([]);
  const [hwSyncOverview, setHwSyncOverview] = useState<any>(null);
  const [hwCategoryFilter, setHwCategoryFilter] = useState<string>('all');
  const [amazonSnapForm, setAmazonSnapForm] = useState({
    retailer: 'amazon_eg' as 'amazon_eg' | '2b_eg' | 'btech_eg' | 'sigma_eg' | 'elbadr_eg' | 'maximum_eg' | 'compumarts_eg',
    componentId: 'gpu-rtx-4070-super',
    asin: '',
    priceEgp: '',
    availability: 'in_stock' as 'in_stock' | 'out_of_stock',
    seller: 'Amazon.eg',
  });
  const [hwForm, setHwForm] = useState({
    id: '',
    category: 'gpu',
    name: '',
    brand: '',
    estimatedPriceEgp: '',
    priceType: 'estimated_egp' as 'estimated_egp' | 'live_egp',
    descriptionEn: '',
    descriptionAr: '',
    socket: '',
    ramType: '',
    tdpWatts: '',
    lengthMm: '',
    wattage: '',
  });
  const [inbox, setInbox] = useState<{ contactMessages: any[]; serviceRequests: any[]; pcBuilds: any[] }>({
    contactMessages: [],
    serviceRequests: [],
    pcBuilds: [],
  });
  // Audit & feedback state
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [feedback, setFeedback] = useState<string | null>(null);

  // E.C.O AI settings & knowledge state
  const [ecoSettings, setEcoSettings] = useState({
    assistantName: 'E.C.O',
    subtitleEn: 'Emad Cognitive Operator',
    subtitleAr: 'المشغل المعرفي لعماد',
    defaultVoice: 'en-male',
    welcomeEn: "E.C.O online. Ask about Emad's hardware experience, software projects, or PC configurations.",
    welcomeAr: 'أهلاً بك، أنا E.C.O. اسألني عن خبرة عماد في الهاردوير، المشاريع، أو استشارة تجميعة كمبيوتر.',
  });
  const [ecoKnowledge, setEcoKnowledge] = useState<any[]>([]);
  const [kbDraft, setKbDraft] = useState({ topic: '', contentEn: '', contentAr: '' });
  const [voiceStudio, setVoiceStudio] = useState({
    assistantName: 'E.C.O',
    voiceId: 'pNInz6obpgDQGcFmaJgB',
    modelId: 'eleven_flash_v2_5' as 'eleven_flash_v2_5' | 'eleven_multilingual_v2',
    stability: 0.45,
    similarityBoost: 0.78,
    style: 0.2,
    speed: 1.0,
    defaultLanguage: 'auto' as 'auto' | 'ar-EG' | 'en',
    personalityPrompt:
      'Calm, intelligent, concise personal portfolio guide inspired by the conversational polish of modern AI operators.',
    welcomeEn: "E.C.O online. Ask about Emad's hardware work, public projects, or compatible PC builds.",
    welcomeAr: 'أهلاً بك، أنا E.C.O. اسألني عن خبرة عماد في الهاردوير، مشاريعه، أو تجميعات الكمبيوتر.',
    dailyCharLimit: 15000,
    idleTimeoutSec: 120,
    enabled: true,
    portraitColorPreset: 'electric-blue' as 'electric-blue' | 'crimson' | 'ice-white' | 'emerald' | 'monochrome',
    portraitDefaultMode: 'hybrid' as 'hybrid' | 'points' | 'wireframe' | 'photo3d' | 'original',
  });
  const [elevenVoices, setElevenVoices] = useState<any[]>([]);
  const [connStatus, setConnStatus] = useState<string | null>(null);

  // Project form
  const [projForm, setProjForm] = useState({
    slug: '',
    titleEn: '',
    titleAr: '',
    summaryEn: '',
    summaryAr: '',
    repoUrl: '',
    liveUrl: '',
    featured: false,
  });

  // Appearance form
  const [appearance, setAppearance] = useState({
    default_theme: 'dark',
    accent_color: '#377DFF',
    quality_preset: 'auto',
    animation_intensity: 'normal',
    maintenance_mode: false,
    assistant_enabled: true,
    gaming_enabled: true,
    os_enabled: true,
    experiences_3d_enabled: true,
  });

  // Gaming item form
  const [gameForm, setGameForm] = useState({
    slug: '',
    title: '',
    platform: 'PlayStation / PC',
    genre: 'Action-Adventure',
    descriptionEn: '',
    descriptionAr: '',
    accentColor: '#377DFF',
  });

  // Media upload state
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [importedItems, setImportedItems] = useState([
    { id: 'imp-gh', source: 'GitHub API', field: 'Profile & Avatar (@emadcode)', value: 'Verified public avatar + 30+ public repos', status: 'approved' as 'pending' | 'approved' | 'rejected' },
    { id: 'imp-alx', source: 'Owner Input', field: 'ALX Program Details', value: 'Pending exact program name & certification status', status: 'pending' as 'pending' | 'approved' | 'rejected' },
    { id: 'imp-fb', source: 'Facebook', field: 'Public Facebook Profile', value: 'Unverified — awaiting owner-provided URL', status: 'pending' as 'pending' | 'approved' | 'rejected' },
  ]);

  // Profile form
  const [profileForm, setProfileForm] = useState({
    brandName: 'EMAD CODER',
    fullNameEn: 'Emad Abdelhalim Ahmed',
    fullNameAr: 'عماد عبد الحليم أحمد',
    taglinePrimaryEn: 'I Fix. I Build. I Code.',
    taglinePrimaryAr: 'أُصلِح. أبني. أُبرمج.',
    taglineSecondaryEn: 'From Hardware to Digital Worlds.',
    taglineSecondaryAr: 'من عالم الهاردوير إلى العوالم الرقمية.',
    headlineEn: VERIFIED_PROFILE.headlineEn,
    headlineAr: VERIFIED_PROFILE.headlineAr,
    bioEn: VERIFIED_PROFILE.bioEn,
    bioAr: VERIFIED_PROFILE.bioAr,
    locationEn: VERIFIED_PROFILE.locationEn,
    locationAr: VERIFIED_PROFILE.locationAr,
    email: VERIFIED_PROFILE.email,
    hardwareYears: VERIFIED_PROFILE.hardwareYears,
    programmingYears: VERIFIED_PROFILE.programmingYears,
    age: VERIFIED_PROFILE.age,
    birthDate: '',
    avatarUrl: '',
    cvUrl: '',
  });
  const [cmsSkills, setCmsSkills] = useState<any[]>([]);
  const [cmsTimeline, setCmsTimeline] = useState<any[]>([]);
  const [cmsEducation, setCmsEducation] = useState<any[]>([]);
  const [cmsSocials, setCmsSocials] = useState<any[]>([]);
  const [skillDraft, setSkillDraft] = useState({
    slug: '',
    nameEn: '',
    nameAr: '',
    categorySlug: 'frontend',
    tier: 'project' as 'core' | 'project' | 'learning',
  });
  const [timelineDraft, setTimelineDraft] = useState({
    slug: '',
    stageLabel: '',
    titleEn: '',
    titleAr: '',
    descriptionEn: '',
    descriptionAr: '',
    relatedTech: '',
    displayOrder: 10,
  });
  const [eduDraft, setEduDraft] = useState({
    id: '',
    institutionEn: '',
    institutionAr: '',
    degreeEn: '',
    degreeAr: '',
    verificationStatus: 'completed' as 'completed' | 'in_verification' | 'confirmed' | 'in_progress',
    descriptionEn: '',
    descriptionAr: '',
  });
  const [socialDraft, setSocialDraft] = useState({
    id: '',
    platform: '',
    url: '',
    handle: '',
  });

  const loadDashboard = async () => {
    try {
      const [ov, pr, ib, lg, hw, syncOv, profCms] = await Promise.all([
        apiFetch<{ ok: boolean; metrics: any }>('/api/v1/admin/overview'),
        apiFetch<{ ok: boolean; projects: any[] }>('/api/v1/admin/projects'),
        apiFetch<{ ok: boolean; contactMessages: any[]; serviceRequests: any[]; pcBuilds: any[] }>(
          '/api/v1/admin/messages',
        ),
        apiFetch<{ ok: boolean; logs: any[] }>('/api/v1/admin/audit-logs'),
        apiFetch<{ ok: boolean; components: any[] }>('/api/v1/admin/hardware').catch(() => ({
          ok: true,
          components: [],
        })),
        apiFetch<{ ok: boolean; overview: any }>('/api/v1/admin/hardware/sync-status').catch(() => ({
          ok: true,
          overview: null,
        })),
        apiFetch<{
          ok: boolean;
          profile: any;
          skills: any[];
          timeline: any[];
          education: any[];
          socialLinks: any[];
        }>('/api/v1/admin/profile').catch(() => null),
      ]);
      setOverview(ov.metrics);
      setProjects(pr.projects);
      setInbox(ib);
      setAuditLogs(lg.logs);
      setHardwareCatalog(hw.components ?? []);
      setHwSyncOverview(syncOv.overview ?? null);
      if (profCms?.profile) {
        const p = profCms.profile;
        setProfileForm((prev) => ({
          ...prev,
          brandName: p.brand_name ?? prev.brandName,
          fullNameEn: p.full_name_en ?? prev.fullNameEn,
          fullNameAr: p.full_name_ar ?? prev.fullNameAr,
          taglinePrimaryEn: p.tagline_primary_en ?? prev.taglinePrimaryEn,
          taglinePrimaryAr: p.tagline_primary_ar ?? prev.taglinePrimaryAr,
          taglineSecondaryEn: p.tagline_secondary_en ?? prev.taglineSecondaryEn,
          taglineSecondaryAr: p.tagline_secondary_ar ?? prev.taglineSecondaryAr,
          headlineEn: p.headline_en ?? prev.headlineEn,
          headlineAr: p.headline_ar ?? prev.headlineAr,
          bioEn: p.bio_en ?? prev.bioEn,
          bioAr: p.bio_ar ?? prev.bioAr,
          locationEn: p.location_en ?? prev.locationEn,
          locationAr: p.location_ar ?? prev.locationAr,
          email: p.email ?? prev.email,
          hardwareYears: Number(p.hardware_years ?? prev.hardwareYears),
          programmingYears: Number(p.programming_years ?? prev.programmingYears),
          age: Number(p.age ?? prev.age),
          birthDate: p.birth_date ?? '',
          avatarUrl: p.avatar_url ?? '',
          cvUrl: p.cv_url ?? '',
        }));
        setCmsSkills(profCms.skills ?? []);
        setCmsTimeline(profCms.timeline ?? []);
        setCmsEducation(profCms.education ?? []);
        setCmsSocials(profCms.socialLinks ?? []);
      }
    } catch {
      // Ignore if session expired
    }
  };

  useEffect(() => {
    if (!hasLiveBackend()) return;
    apiFetch<{ ok: boolean; user: { email: string; displayName: string; csrfToken: string } }>('/api/v1/admin/me')
      .then((res) => {
        setUser(res.user);
        setCsrfToken(res.user.csrfToken);
        loadDashboard();
      })
      .catch(() => {});
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    try {
      const res = await apiFetch<{ ok: boolean; user: any; csrfToken: string }>('/api/v1/admin/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setUser(res.user);
      setCsrfToken(res.csrfToken);
      setPassword('');
      loadDashboard();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Login failed.');
    }
  };

  const handleLogout = async () => {
    await apiFetch('/api/v1/admin/logout', {
      method: 'POST',
      headers: { 'X-CSRF-Token': csrfToken },
    }).catch(() => {});
    setUser(null);
  };

  if (!hasLiveBackend()) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <div className="surface-panel space-y-4 rounded-xl p-6">
          <div className="flex items-center gap-2 text-[#F59E0B]">
            <Shield className="h-5 w-5" />
            <h1 className="font-display text-xl font-bold">
              {isAr ? 'لوحة الإدارة تتطلب خادماً خلفياً' : 'Backend Required for Administration'}
            </h1>
          </div>
          <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
            {isAr
              ? 'هذا الإصدار مستضاف على GitHub Pages (استضافة ثابتة بدون خادم). لتشغيل لوحة الإدارة وقاعدة البيانات، اربط الواجهة بـ Cloudflare Workers API عبر المتغير VITE_API_BASE_URL.'
              : 'This deployment is hosted statically on GitHub Pages with no backend API attached. Owner authentication, D1 database edits, and media uploads require the Cloudflare Workers API configured via VITE_API_BASE_URL.'}
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to="/"
              className="rounded-lg bg-[#377DFF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#5390FF]"
            >
              {isAr ? 'العودة للرئيسية' : 'Back to Home'}
            </Link>
            <Link
              to="/hardware"
              className="rounded-lg border border-[var(--border-subtle)] px-4 py-2 text-xs font-semibold hover:border-[#377DFF]"
            >
              {isAr ? 'مُجمّع الكمبيوتر' : 'Open PC Builder'}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <form onSubmit={handleLogin} className="surface-panel space-y-4 rounded-xl p-6">
          <div className="flex items-center gap-2 text-[#377DFF]">
            <Shield className="h-5 w-5" />
            <h1 className="font-display text-xl font-bold">
              {isAr ? 'لوحة تحكم المالك' : 'Owner Administration Login'}
            </h1>
          </div>
          <p className="text-xs text-[var(--text-muted)]">
            Protected with PBKDF2-SHA256, HttpOnly session cookies, and CSRF validation.
          </p>
          <input
            id="admin-email"
            name="email"
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Admin Email"
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm"
          />
          <input
            id="admin-password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm"
          />
          {authError && <p className="text-xs text-red-400">{authError}</p>}
          <button
            type="submit"
            className="w-full rounded-lg bg-[#377DFF] py-2.5 text-sm font-semibold text-white hover:bg-[#5390FF]"
          >
            {isAr ? 'تسجيل الدخول' : 'Sign In'}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
        <div>
          <p className="font-mono-tech text-xs text-[#377DFF]">ADMINISTRATION CONSOLE</p>
          <h1 className="font-display text-2xl font-bold">
            {isAr ? 'لوحة إدارة البورتفوليو' : 'Portfolio CMS & Operations'}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setLanguage(language === 'en' ? 'ar' : 'en')}
            className="rounded-md border border-[var(--border-subtle)] px-3 py-1.5 text-xs"
          >
            {language === 'en' ? 'العربية' : 'English'}
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] px-3 py-1.5 text-xs hover:border-red-500"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>{isAr ? 'خروج' : 'Logout'}</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            ['overview', isAr ? 'نظرة عامة' : 'Overview'],
            ['profile', isAr ? 'الملف الشخصي' : 'Profile'],
            ['projects', isAr ? 'المشاريع' : 'Projects'],
            ['hardware', isAr ? 'معرض الهاردوير' : 'Hardware Lab'],
            ['gaming', isAr ? 'الألعاب' : 'Gaming'],
            ['media', isAr ? 'الوسائط و 3D' : 'Media & 3D'],
            ['inbox', isAr ? 'الرسائل والطلبات' : 'Inbox & Requests'],
            ['appearance', isAr ? 'المظهر و 3D' : 'Appearance & 3D'],
            ['eco', isAr ? 'مساعد E.C.O' : 'E.C.O AI'],
            ['preview', isAr ? 'معاينة حية' : 'Live Preview'],
            ['system', isAr ? 'النظام والنسخ الاحتياطي' : 'System & Backup'],
          ] as Array<[AdminTab, string]>
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold ${
              tab === key
                ? 'bg-[#377DFF] text-white'
                : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {feedback && <p className="rounded-lg bg-[#377DFF]/15 px-4 py-2 text-xs text-[#377DFF]">{feedback}</p>}

      {tab === 'overview' && overview && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="surface-panel rounded-xl p-5">
            <p className="text-xs text-[var(--text-muted)]">Page Views</p>
            <p className="mt-1 font-mono-tech text-2xl font-bold">{overview.visitors}</p>
          </div>
          <div className="surface-panel rounded-xl p-5">
            <p className="text-xs text-[var(--text-muted)]">Project Views</p>
            <p className="mt-1 font-mono-tech text-2xl font-bold">{overview.projectViews}</p>
          </div>
          <div className="surface-panel rounded-xl p-5">
            <p className="text-xs text-[var(--text-muted)]">Contact & Service Requests</p>
            <p className="mt-1 font-mono-tech text-2xl font-bold">
              {overview.contactMessages + overview.serviceRequests}
            </p>
          </div>
          <div className="surface-panel rounded-xl p-5">
            <p className="text-xs text-[var(--text-muted)]">Saved PC Configurations</p>
            <p className="mt-1 font-mono-tech text-2xl font-bold">{overview.pcBuilds}</p>
          </div>
        </div>
      )}

      {tab === 'profile' && (
        <div className="space-y-6">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await apiFetch('/api/v1/admin/profile', {
              method: 'PUT',
              headers: { 'X-CSRF-Token': csrfToken },
              body: JSON.stringify(profileForm),
            });
            setFeedback('Profile updated & synchronized with E.C.O knowledge base.');
          }}
          className="surface-panel grid gap-4 rounded-xl p-6 md:grid-cols-2"
        >
          <input
            type="text"
            value={profileForm.fullNameEn}
            onChange={(e) => setProfileForm({ ...profileForm, fullNameEn: e.target.value })}
            placeholder="Full Name (EN)"
            className="rounded border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs"
          />
          <input
            type="text"
            value={profileForm.fullNameAr}
            onChange={(e) => setProfileForm({ ...profileForm, fullNameAr: e.target.value })}
            placeholder="Full Name (AR)"
            className="rounded border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs"
          />
          <input
            type="text"
            value={profileForm.headlineEn}
            onChange={(e) => setProfileForm({ ...profileForm, headlineEn: e.target.value })}
            placeholder="Headline (EN)"
            className="rounded border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs"
          />
          <input
            type="text"
            value={profileForm.headlineAr}
            onChange={(e) => setProfileForm({ ...profileForm, headlineAr: e.target.value })}
            placeholder="Headline (AR)"
            className="rounded border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs"
          />
          <textarea
            rows={4}
            value={profileForm.bioEn}
            onChange={(e) => setProfileForm({ ...profileForm, bioEn: e.target.value })}
            placeholder="First-Person Bio (EN)"
            className="rounded border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs"
          />
          <textarea
            rows={4}
            value={profileForm.bioAr}
            onChange={(e) => setProfileForm({ ...profileForm, bioAr: e.target.value })}
            placeholder="First-Person Bio (AR)"
            className="rounded border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs"
          />
          <div className="grid grid-cols-3 gap-2">
            <label className="space-y-1 text-[10px] text-[var(--text-muted)]">
              <span>Hardware (yrs)</span>
              <input
                type="number"
                min={0}
                max={80}
                value={profileForm.hardwareYears}
                onChange={(e) => setProfileForm({ ...profileForm, hardwareYears: Number(e.target.value) || 0 })}
                className="w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2 py-1.5 text-xs text-[var(--text-primary)]"
              />
            </label>
            <label className="space-y-1 text-[10px] text-[var(--text-muted)]">
              <span>Coding (yrs)</span>
              <input
                type="number"
                min={0}
                max={80}
                value={profileForm.programmingYears}
                onChange={(e) => setProfileForm({ ...profileForm, programmingYears: Number(e.target.value) || 0 })}
                className="w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2 py-1.5 text-xs text-[var(--text-primary)]"
              />
            </label>
            <label className="space-y-1 text-[10px] text-[var(--text-muted)]">
              <span>Age (static)</span>
              <input
                type="number"
                min={15}
                max={100}
                value={profileForm.age}
                onChange={(e) => setProfileForm({ ...profileForm, age: Number(e.target.value) || 24 })}
                className="w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2 py-1.5 text-xs text-[var(--text-primary)]"
              />
            </label>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <label className="space-y-1 text-[10px] text-[var(--text-muted)]">
              <span>Birth Date (optional dynamic age)</span>
              <input
                type="date"
                value={profileForm.birthDate}
                onChange={(e) => setProfileForm({ ...profileForm, birthDate: e.target.value })}
                className="w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2 py-1.5 text-xs text-[var(--text-primary)]"
              />
            </label>
            <label className="space-y-1 text-[10px] text-[var(--text-muted)]">
              <span>Approved CV URL (https:// or /api/...)</span>
              <input
                type="text"
                value={profileForm.cvUrl}
                onChange={(e) => setProfileForm({ ...profileForm, cvUrl: e.target.value })}
                placeholder="Leave blank if no public CV"
                className="w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2 py-1.5 text-xs text-[var(--text-primary)]"
              />
            </label>
          </div>
          <button
            type="button"
            onClick={() => {
              setProfileForm({
                ...profileForm,
                avatarUrl: 'https://avatars.githubusercontent.com/u/165240908?v=4',
              });
              setFeedback('Synced GitHub avatar URL. Click Save Profile to persist.');
            }}
            className="w-fit rounded-lg border border-[#377DFF] px-4 py-2 text-xs font-semibold text-[#377DFF]"
          >
            Sync GitHub Avatar
          </button>
          <button
            type="submit"
            className="w-fit rounded-lg bg-[#377DFF] px-5 py-2 text-xs font-semibold text-white"
          >
            Save Profile &amp; Sync E.C.O
          </button>

          <div className="space-y-2.5 border-t border-[var(--border-subtle)] pt-4 md:col-span-2">
            <h3 className="font-display text-sm font-bold text-[#377DFF]">
              Imported Public Information Review
            </h3>
            {importedItems.map((item) => (
              <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded border border-[var(--border-subtle)] p-3 text-xs">
                <div>
                  <p className="font-semibold">{item.field} <span className="font-mono-tech text-[10px] text-[var(--text-muted)]">({item.source})</span></p>
                  <p className="text-[var(--text-secondary)]">{item.value}</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="font-mono-tech text-[10px] uppercase text-[#F59E0B]">{item.status}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setImportedItems((prev) =>
                        prev.map((x) => (x.id === item.id ? { ...x, status: 'approved' } : x)),
                      )
                    }
                    className="rounded border border-[#10B981]/50 px-2 py-0.5 text-[10px] text-[#10B981]"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setImportedItems((prev) =>
                        prev.map((x) => (x.id === item.id ? { ...x, status: 'rejected' } : x)),
                      )
                    }
                    className="rounded border border-red-500/40 px-2 py-0.5 text-[10px] text-red-400"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        </form>

        {/* About CMS — Skills, Career Milestones, Education & Social Links */}
        <div className="grid gap-6 lg:grid-cols-2">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await apiFetch('/api/v1/admin/skills', {
                method: 'POST',
                headers: { 'X-CSRF-Token': csrfToken },
                body: JSON.stringify(skillDraft),
              });
              setFeedback('Skill saved & E.C.O synchronized.');
              setSkillDraft({ slug: '', nameEn: '', nameAr: '', categorySlug: 'frontend', tier: 'project' });
              loadDashboard();
            }}
            className="surface-panel space-y-3 rounded-xl p-5"
          >
            <h3 className="font-display text-base font-bold">Technical Skills ({cmsSkills.length})</h3>
            <div className="grid gap-2 sm:grid-cols-2">
              <input required placeholder="slug (e.g. react)" value={skillDraft.slug} onChange={(e) => setSkillDraft({ ...skillDraft, slug: e.target.value })} className="rounded border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1.5 text-xs" />
              <select value={skillDraft.categorySlug} onChange={(e) => setSkillDraft({ ...skillDraft, categorySlug: e.target.value })} className="rounded border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1.5 text-xs">
                {SKILL_CATEGORY_META.map((c) => <option key={c.slug} value={c.slug}>{c.nameEn}</option>)}
              </select>
              <input required placeholder="Name (EN)" value={skillDraft.nameEn} onChange={(e) => setSkillDraft({ ...skillDraft, nameEn: e.target.value })} className="rounded border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1.5 text-xs" />
              <input required placeholder="Name (AR)" value={skillDraft.nameAr} onChange={(e) => setSkillDraft({ ...skillDraft, nameAr: e.target.value })} className="rounded border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1.5 text-xs" />
            </div>
            <button type="submit" className="rounded-lg bg-[#377DFF] px-4 py-1.5 text-xs font-semibold text-white">Add / Update Skill</button>
            <div className="max-h-40 divide-y divide-[var(--border-subtle)] overflow-y-auto pt-2 text-xs">
              {cmsSkills.map((sk) => (
                <div key={sk.slug} className="flex items-center justify-between py-1.5">
                  <span>{sk.name_en} <span className="text-[var(--text-muted)]">({sk.category_slug})</span></span>
                  <button type="button" onClick={async () => { await apiFetch(`/api/v1/admin/skills/${sk.slug}`, { method: 'DELETE', headers: { 'X-CSRF-Token': csrfToken } }); loadDashboard(); }} className="text-red-400 hover:underline">Delete</button>
                </div>
              ))}
            </div>
          </form>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await apiFetch('/api/v1/admin/timeline', {
                method: 'POST',
                headers: { 'X-CSRF-Token': csrfToken },
                body: JSON.stringify({
                  ...timelineDraft,
                  relatedTech: timelineDraft.relatedTech.split(',').map((s) => s.trim()).filter(Boolean),
                }),
              });
              setFeedback('Career milestone saved & E.C.O synchronized.');
              setTimelineDraft({ slug: '', stageLabel: '', titleEn: '', titleAr: '', descriptionEn: '', descriptionAr: '', relatedTech: '', displayOrder: 10 });
              loadDashboard();
            }}
            className="surface-panel space-y-3 rounded-xl p-5"
          >
            <h3 className="font-display text-base font-bold">Career Milestones ({cmsTimeline.length})</h3>
            <div className="grid gap-2 sm:grid-cols-2">
              <input required placeholder="slug" value={timelineDraft.slug} onChange={(e) => setTimelineDraft({ ...timelineDraft, slug: e.target.value })} className="rounded border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1.5 text-xs" />
              <input required placeholder="Label (e.g. Hardware)" value={timelineDraft.stageLabel} onChange={(e) => setTimelineDraft({ ...timelineDraft, stageLabel: e.target.value })} className="rounded border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1.5 text-xs" />
              <input required placeholder="Title (EN)" value={timelineDraft.titleEn} onChange={(e) => setTimelineDraft({ ...timelineDraft, titleEn: e.target.value })} className="rounded border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1.5 text-xs" />
              <input required placeholder="Title (AR)" value={timelineDraft.titleAr} onChange={(e) => setTimelineDraft({ ...timelineDraft, titleAr: e.target.value })} className="rounded border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1.5 text-xs" />
            </div>
            <textarea required rows={2} placeholder="Description (EN)" value={timelineDraft.descriptionEn} onChange={(e) => setTimelineDraft({ ...timelineDraft, descriptionEn: e.target.value })} className="w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1.5 text-xs" />
            <textarea required rows={2} placeholder="Description (AR)" value={timelineDraft.descriptionAr} onChange={(e) => setTimelineDraft({ ...timelineDraft, descriptionAr: e.target.value })} className="w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1.5 text-xs" />
            <input placeholder="Related tech (comma-separated)" value={timelineDraft.relatedTech} onChange={(e) => setTimelineDraft({ ...timelineDraft, relatedTech: e.target.value })} className="w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1.5 text-xs" />
            <button type="submit" className="rounded-lg bg-[#377DFF] px-4 py-1.5 text-xs font-semibold text-white">Save Milestone</button>
            <div className="max-h-32 divide-y divide-[var(--border-subtle)] overflow-y-auto pt-2 text-xs">
              {cmsTimeline.map((tl) => (
                <div key={tl.slug} className="flex items-center justify-between py-1.5">
                  <span>{tl.stage_label} — {tl.title_en}</span>
                  <button type="button" onClick={async () => { await apiFetch(`/api/v1/admin/timeline/${tl.slug}`, { method: 'DELETE', headers: { 'X-CSRF-Token': csrfToken } }); loadDashboard(); }} className="text-red-400 hover:underline">Delete</button>
                </div>
              ))}
            </div>
          </form>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await apiFetch('/api/v1/admin/education', {
                method: 'POST',
                headers: { 'X-CSRF-Token': csrfToken },
                body: JSON.stringify(eduDraft),
              });
              setFeedback('Education record saved & E.C.O synchronized.');
              setEduDraft({ id: '', institutionEn: '', institutionAr: '', degreeEn: '', degreeAr: '', verificationStatus: 'completed', descriptionEn: '', descriptionAr: '' });
              loadDashboard();
            }}
            className="surface-panel space-y-3 rounded-xl p-5"
          >
            <h3 className="font-display text-base font-bold">Education ({cmsEducation.length})</h3>
            <div className="grid gap-2 sm:grid-cols-2">
              <input required placeholder="id (e.g. edu-alx)" value={eduDraft.id} onChange={(e) => setEduDraft({ ...eduDraft, id: e.target.value })} className="rounded border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1.5 text-xs" />
              <select value={eduDraft.verificationStatus} onChange={(e) => setEduDraft({ ...eduDraft, verificationStatus: e.target.value as any })} className="rounded border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1.5 text-xs">
                <option value="completed">Completed</option>
                <option value="in_verification">Pending Verification</option>
                <option value="confirmed">Confirmed</option>
                <option value="in_progress">In Progress</option>
              </select>
              <input required placeholder="Institution (EN)" value={eduDraft.institutionEn} onChange={(e) => setEduDraft({ ...eduDraft, institutionEn: e.target.value })} className="rounded border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1.5 text-xs" />
              <input required placeholder="Institution (AR)" value={eduDraft.institutionAr} onChange={(e) => setEduDraft({ ...eduDraft, institutionAr: e.target.value })} className="rounded border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1.5 text-xs" />
              <input required placeholder="Degree (EN)" value={eduDraft.degreeEn} onChange={(e) => setEduDraft({ ...eduDraft, degreeEn: e.target.value })} className="rounded border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1.5 text-xs" />
              <input required placeholder="Degree (AR)" value={eduDraft.degreeAr} onChange={(e) => setEduDraft({ ...eduDraft, degreeAr: e.target.value })} className="rounded border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1.5 text-xs" />
            </div>
            <button type="submit" className="rounded-lg bg-[#377DFF] px-4 py-1.5 text-xs font-semibold text-white">Save Education</button>
            <div className="divide-y divide-[var(--border-subtle)] pt-2 text-xs">
              {cmsEducation.map((ed) => (
                <div key={ed.id} className="flex items-center justify-between py-1.5">
                  <span>{ed.degree_en}</span>
                  <button type="button" onClick={async () => { await apiFetch(`/api/v1/admin/education/${ed.id}`, { method: 'DELETE', headers: { 'X-CSRF-Token': csrfToken } }); loadDashboard(); }} className="text-red-400 hover:underline">Delete</button>
                </div>
              ))}
            </div>
          </form>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await apiFetch('/api/v1/admin/social-links', {
                method: 'POST',
                headers: { 'X-CSRF-Token': csrfToken },
                body: JSON.stringify(socialDraft),
              });
              setFeedback('Social link saved.');
              setSocialDraft({ id: '', platform: '', url: '', handle: '' });
              loadDashboard();
            }}
            className="surface-panel space-y-3 rounded-xl p-5"
          >
            <h3 className="font-display text-base font-bold">Social Links ({cmsSocials.length})</h3>
            <div className="grid gap-2 sm:grid-cols-2">
              <input required placeholder="id (e.g. soc-1)" value={socialDraft.id} onChange={(e) => setSocialDraft({ ...socialDraft, id: e.target.value })} className="rounded border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1.5 text-xs" />
              <input required placeholder="Platform (e.g. GitHub)" value={socialDraft.platform} onChange={(e) => setSocialDraft({ ...socialDraft, platform: e.target.value })} className="rounded border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1.5 text-xs" />
              <input required type="url" placeholder="https://..." value={socialDraft.url} onChange={(e) => setSocialDraft({ ...socialDraft, url: e.target.value })} className="rounded border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1.5 text-xs" />
              <input placeholder="Handle (@...)" value={socialDraft.handle} onChange={(e) => setSocialDraft({ ...socialDraft, handle: e.target.value })} className="rounded border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1.5 text-xs" />
            </div>
            <button type="submit" className="rounded-lg bg-[#377DFF] px-4 py-1.5 text-xs font-semibold text-white">Save Social Link</button>
            <div className="divide-y divide-[var(--border-subtle)] pt-2 text-xs">
              {cmsSocials.map((s) => (
                <div key={s.id} className="flex items-center justify-between py-1.5">
                  <span>{s.platform} — {s.handle}</span>
                  <button type="button" onClick={async () => { await apiFetch(`/api/v1/admin/social-links/${s.id}`, { method: 'DELETE', headers: { 'X-CSRF-Token': csrfToken } }); loadDashboard(); }} className="text-red-400 hover:underline">Delete</button>
                </div>
              ))}
            </div>
          </form>
        </div>
        </div>
      )}

      {tab === 'projects' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await apiFetch('/api/v1/admin/projects', {
                method: 'POST',
                headers: { 'X-CSRF-Token': csrfToken },
                body: JSON.stringify(projForm),
              });
              setFeedback('Project saved.');
              loadDashboard();
            }}
            className="surface-panel space-y-3 rounded-xl p-5 lg:col-span-5"
          >
            <h2 className="font-display text-lg font-bold">Add / Update Project</h2>
            <input
              type="text"
              required
              placeholder="slug (e.g. my-app)"
              value={projForm.slug}
              onChange={(e) => setProjForm({ ...projForm, slug: e.target.value })}
              className="w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs"
            />
            <input
              type="text"
              required
              placeholder="Title (EN)"
              value={projForm.titleEn}
              onChange={(e) => setProjForm({ ...projForm, titleEn: e.target.value })}
              className="w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs"
            />
            <input
              type="text"
              required
              placeholder="Title (AR)"
              value={projForm.titleAr}
              onChange={(e) => setProjForm({ ...projForm, titleAr: e.target.value })}
              className="w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs"
            />
            <textarea
              required
              placeholder="Summary (EN)"
              value={projForm.summaryEn}
              onChange={(e) => setProjForm({ ...projForm, summaryEn: e.target.value })}
              className="w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs"
            />
            <textarea
              required
              placeholder="Summary (AR)"
              value={projForm.summaryAr}
              onChange={(e) => setProjForm({ ...projForm, summaryAr: e.target.value })}
              className="w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs"
            />
            <button type="submit" className="rounded-lg bg-[#377DFF] px-4 py-2 text-xs font-semibold text-white">
              Save Project
            </button>
          </form>

          <div className="space-y-3 lg:col-span-7">
            {projects.map((p) => (
              <div key={p.slug} className="surface-panel flex items-center justify-between rounded-xl p-4">
                <div>
                  <p className="font-display font-bold">{p.title_en}</p>
                  <p className="font-mono-tech text-xs text-[var(--text-muted)]">
                    /{p.slug} • {p.status} • {p.views_count} views
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await apiFetch(`/api/v1/admin/projects/${p.slug}`, {
                      method: 'DELETE',
                      headers: { 'X-CSRF-Token': csrfToken },
                    });
                    loadDashboard();
                  }}
                  className="text-xs text-red-400 hover:underline"
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'gaming' && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await apiFetch('/api/v1/admin/gaming', {
              method: 'POST',
              headers: { 'X-CSRF-Token': csrfToken },
              body: JSON.stringify(gameForm),
            });
            setFeedback('Game saved to library.');
          }}
          className="surface-panel max-w-2xl space-y-3 rounded-xl p-6"
        >
          <div className="flex items-center gap-2 text-[#F59E0B]">
            <Gamepad2 className="h-5 w-5" />
            <h2 className="font-display text-lg font-bold">Gaming Library &amp; Artwork Manager</h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              required
              placeholder="slug (e.g. marvels-spider-man-2)"
              value={gameForm.slug}
              onChange={(e) => setGameForm({ ...gameForm, slug: e.target.value })}
              className="rounded border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs"
            />
            <input
              type="text"
              required
              placeholder="Game Title"
              value={gameForm.title}
              onChange={(e) => setGameForm({ ...gameForm, title: e.target.value })}
              className="rounded border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs"
            />
            <input
              type="text"
              placeholder="Platform"
              value={gameForm.platform}
              onChange={(e) => setGameForm({ ...gameForm, platform: e.target.value })}
              className="rounded border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs"
            />
            <input
              type="text"
              placeholder="Genre"
              value={gameForm.genre}
              onChange={(e) => setGameForm({ ...gameForm, genre: e.target.value })}
              className="rounded border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs"
            />
          </div>
          <textarea
            rows={2}
            placeholder="Description (EN)"
            value={gameForm.descriptionEn}
            onChange={(e) => setGameForm({ ...gameForm, descriptionEn: e.target.value })}
            className="w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs"
          />
          <textarea
            rows={2}
            placeholder="Description (AR)"
            value={gameForm.descriptionAr}
            onChange={(e) => setGameForm({ ...gameForm, descriptionAr: e.target.value })}
            className="w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs"
          />
          <label className="flex items-center gap-3 text-xs">
            <span>Accent Color</span>
            <input
              type="color"
              value={gameForm.accentColor}
              onChange={(e) => setGameForm({ ...gameForm, accentColor: e.target.value })}
            />
          </label>
          <button type="submit" className="rounded-lg bg-[#377DFF] px-5 py-2 text-xs font-semibold text-white">
            Save Game Entry
          </button>
        </form>
      )}

      {tab === 'media' && (
        <div className="surface-panel max-w-2xl space-y-4 rounded-xl p-6">
          <div className="flex items-center gap-2 text-[#377DFF]">
            <Upload className="h-5 w-5" />
            <h2 className="font-display text-lg font-bold">Media, Covers &amp; 3D Model (.glb) Upload</h2>
          </div>
          <p className="text-xs text-[var(--text-muted)]">
            Supports PNG, JPEG, WEBP, PDF, and glTF Binary (.glb) up to 15 MB. Files upload securely to Cloudflare R2 via /api/v1/admin/media/upload.
          </p>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp,application/pdf,.glb"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              setUploadStatus('Uploading...');
              try {
                const fd = new FormData();
                fd.append('file', file);
                const res = await apiFetch<{ ok: boolean; publicUrl: string; r2Stored: boolean }>(
                  '/api/v1/admin/media/upload',
                  {
                    method: 'POST',
                    headers: { 'X-CSRF-Token': csrfToken },
                    body: fd,
                  },
                );
                setUploadStatus(`Uploaded: ${res.publicUrl} (R2: ${res.r2Stored ? 'stored' : 'local metadata'})`);
              } catch (err) {
                setUploadStatus(err instanceof Error ? err.message : 'Upload failed.');
              }
            }}
            className="block w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-2 text-xs"
          />
          {uploadStatus && <p className="font-mono-tech text-xs text-[#38BDF8]">{uploadStatus}</p>}
        </div>
      )}

      {tab === 'inbox' && (
        <div className="space-y-6">
          <div className="surface-panel rounded-xl p-5">
            <h2 className="font-display text-lg font-bold">Contact Messages ({inbox.contactMessages.length})</h2>
            <div className="mt-3 space-y-2 text-xs">
              {inbox.contactMessages.map((m) => (
                <div key={m.id} className="rounded border border-[var(--border-subtle)] p-3">
                  <p className="font-bold">
                    {m.name} ({m.email}) — {m.inquiry_type}
                  </p>
                  <p className="mt-1 text-[var(--text-secondary)]">{m.message}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="surface-panel rounded-xl p-5">
            <h2 className="font-display text-lg font-bold">Service Requests ({inbox.serviceRequests.length})</h2>
            <div className="mt-3 space-y-2 text-xs">
              {inbox.serviceRequests.map((r) => (
                <div key={r.id} className="rounded border border-[var(--border-subtle)] p-3">
                  <p className="font-bold">
                    {r.name} — {r.service_slug} ({r.device_type})
                  </p>
                  <p className="mt-1 text-[var(--text-secondary)]">{r.issue_summary}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'appearance' && (
        <div className="surface-panel max-w-xl space-y-4 rounded-xl p-6">
          <div className="flex items-center gap-2 text-[#377DFF]">
            <Sliders className="h-4 w-4" />
            <h2 className="font-display text-lg font-bold">Appearance & 3D Experience Controls</h2>
          </div>
          <label className="flex items-center justify-between text-sm">
            <span>Quality Preset</span>
            <select
              value={appearance.quality_preset}
              onChange={(e) => setAppearance({ ...appearance, quality_preset: e.target.value })}
              className="rounded border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-1.5 text-xs"
            >
              <option value="auto">Auto</option>
              <option value="high">High</option>
              <option value="low">Low</option>
            </select>
          </label>
          <label className="flex items-center justify-between text-sm">
            <span>Custom Cursor Enabled</span>
            <input
              type="checkbox"
              checked={cursorEnabled}
              onChange={(e) => setCursorEnabled(e.target.checked)}
            />
          </label>
          <label className="flex items-center justify-between gap-4 text-sm">
            <span>Mouse Tracking Sensitivity ({mouseSensitivity.toFixed(1)}×)</span>
            <input
              type="range"
              min="0.5"
              max="1.8"
              step="0.1"
              value={mouseSensitivity}
              onChange={(e) => setMouseSensitivity(Number(e.target.value))}
            />
          </label>
          <label className="flex items-center justify-between text-sm">
            <span>UI Sound Effects Enabled</span>
            <input
              type="checkbox"
              checked={soundEnabled}
              onChange={(e) => setSoundEnabled(e.target.checked)}
            />
          </label>
          <label className="flex items-center justify-between text-sm">
            <span>Ambient Music Default</span>
            <input
              type="checkbox"
              checked={musicEnabled}
              onChange={(e) => setMusicEnabled(e.target.checked)}
            />
          </label>
          <label className="flex items-center justify-between text-sm">
            <span>Accent Color</span>
            <input
              type="color"
              value={appearance.accent_color}
              onChange={(e) => setAppearance({ ...appearance, accent_color: e.target.value })}
            />
          </label>
          <label className="flex items-center justify-between text-sm">
            <span>3D Experiences Enabled</span>
            <input
              type="checkbox"
              checked={appearance.experiences_3d_enabled}
              onChange={(e) => setAppearance({ ...appearance, experiences_3d_enabled: e.target.checked })}
            />
          </label>
          <label className="flex items-center justify-between text-sm">
            <span>Gaming Section Enabled</span>
            <input
              type="checkbox"
              checked={appearance.gaming_enabled}
              onChange={(e) => setAppearance({ ...appearance, gaming_enabled: e.target.checked })}
            />
          </label>
          <label className="flex items-center justify-between text-sm">
            <span>EMAD OS Enabled</span>
            <input
              type="checkbox"
              checked={appearance.os_enabled}
              onChange={(e) => setAppearance({ ...appearance, os_enabled: e.target.checked })}
            />
          </label>
          <label className="flex items-center justify-between text-sm">
            <span>AI Assistant Enabled</span>
            <input
              type="checkbox"
              checked={appearance.assistant_enabled}
              onChange={(e) => setAppearance({ ...appearance, assistant_enabled: e.target.checked })}
            />
          </label>
          <label className="flex items-center justify-between text-sm">
            <span>Maintenance Mode</span>
            <input
              type="checkbox"
              checked={appearance.maintenance_mode}
              onChange={(e) => setAppearance({ ...appearance, maintenance_mode: e.target.checked })}
            />
          </label>
          <button
            type="button"
            onClick={async () => {
              await apiFetch('/api/v1/admin/settings', {
                method: 'PUT',
                headers: { 'X-CSRF-Token': csrfToken },
                body: JSON.stringify({
                  settings: {
                    maintenance_mode: appearance.maintenance_mode,
                    assistant_enabled: appearance.assistant_enabled,
                    gaming_enabled: appearance.gaming_enabled,
                    os_enabled: appearance.os_enabled,
                    '3d_experiences_enabled': appearance.experiences_3d_enabled,
                  },
                  theme: {
                    default_theme: appearance.default_theme,
                    accent_color: appearance.accent_color,
                    animation_intensity: appearance.animation_intensity,
                    quality_preset: appearance.quality_preset,
                  },
                }),
              });
              setFeedback('Settings updated.');
            }}
            className="rounded-lg bg-[#377DFF] px-4 py-2 text-xs font-semibold text-white"
          >
            Save Settings
          </button>
        </div>
      )}

      {tab === 'hardware' && (
        <div className="space-y-6">
          {/* Amazon Egypt Price Sync Status, Alerts & Verified Price Snapshot Recorder */}
          <div className="surface-panel space-y-4 rounded-xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold">
                  {isAr ? 'مزامنة أسعار Amazon Egypt والتنبيهات' : 'Amazon Egypt Price Sync & Alerts'}
                </h2>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  {hwSyncOverview?.setupNote ??
                    'Scheduled Cloudflare cron runs every 6 hours when authorized Amazon Egypt API secrets are configured.'}
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  const res = await apiFetch<{ ok: boolean; result: any; overview: any }>(
                    '/api/v1/admin/hardware/sync',
                    { method: 'POST', headers: { 'X-CSRF-Token': csrfToken } },
                  );
                  setHwSyncOverview(res.overview);
                  setFeedback(`Sync completed: ${res.result.status} — ${res.result.message}`);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#377DFF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#5390FF]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>{isAr ? 'مزامنة الآن' : 'Manual Sync Now'}</span>
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3">
                <p className="font-mono-tech text-[10px] uppercase text-[var(--text-muted)]">Provider</p>
                <p className="mt-1 font-display text-sm font-bold text-[#F59E0B]">
                  {hwSyncOverview?.providerConfigured ? hwSyncOverview.providerName : 'Unconfigured'}
                </p>
              </div>
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3">
                <p className="font-mono-tech text-[10px] uppercase text-[var(--text-muted)]">Approx. 3D Models</p>
                <p className="num mt-1 font-display text-sm font-bold">
                  {hwSyncOverview?.alerts?.missingModelIds?.length ?? '—'}
                </p>
              </div>
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3">
                <p className="font-mono-tech text-[10px] uppercase text-[var(--text-muted)]">Unmapped ASINs</p>
                <p className="num mt-1 font-display text-sm font-bold">
                  {hwSyncOverview?.alerts?.unmappedAsinIds?.length ?? '—'}
                </p>
              </div>
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3">
                <p className="font-mono-tech text-[10px] uppercase text-[var(--text-muted)]">Stale Prices (&gt;48h)</p>
                <p className="num mt-1 font-display text-sm font-bold">
                  {hwSyncOverview?.alerts?.stalePriceIds?.length ?? 0}
                </p>
              </div>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await apiFetch(`/api/v1/admin/hardware/${amazonSnapForm.componentId}/price`, {
                  method: 'POST',
                  headers: { 'X-CSRF-Token': csrfToken },
                  body: JSON.stringify({
                    retailer: amazonSnapForm.retailer,
                    asin: amazonSnapForm.asin.trim() || undefined,
                    priceEgp: Number(amazonSnapForm.priceEgp),
                    availability: amazonSnapForm.availability,
                    seller: amazonSnapForm.seller.trim() || amazonSnapForm.retailer,
                  }),
                });
                setFeedback(`Recorded verified ${amazonSnapForm.retailer} snapshot for ${amazonSnapForm.componentId}.`);
                setAmazonSnapForm((prev) => ({ ...prev, priceEgp: '' }));
                loadDashboard();
              }}
              className="grid gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-4 sm:grid-cols-2 lg:grid-cols-6"
            >
              <select
                value={amazonSnapForm.retailer}
                onChange={(e) => {
                  const retailer = e.target.value as typeof amazonSnapForm.retailer;
                  setAmazonSnapForm({ ...amazonSnapForm, retailer, seller: retailer === 'amazon_eg' ? 'Amazon.eg' : retailer });
                }}
                aria-label="Egyptian Retailer"
                className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs"
              >
                <option value="amazon_eg">Amazon.eg</option>
                <option value="2b_eg">2B Egypt</option>
                <option value="btech_eg">B.TECH</option>
                <option value="sigma_eg">Sigma Computer</option>
                <option value="elbadr_eg">El Badr Group</option>
                <option value="maximum_eg">Maximum Hardware</option>
                <option value="compumarts_eg">Compumarts</option>
              </select>
              <input
                required
                placeholder="Component ID"
                value={amazonSnapForm.componentId}
                onChange={(e) => setAmazonSnapForm({ ...amazonSnapForm, componentId: e.target.value })}
                className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs"
              />
              <input
                placeholder="Amazon.eg ASIN (10 chars)"
                value={amazonSnapForm.asin}
                onChange={(e) => setAmazonSnapForm({ ...amazonSnapForm, asin: e.target.value })}
                className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs"
              />
              <input
                required
                type="number"
                placeholder="Verified Price (EGP)"
                value={amazonSnapForm.priceEgp}
                onChange={(e) => setAmazonSnapForm({ ...amazonSnapForm, priceEgp: e.target.value })}
                className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs"
              />
              <select
                value={amazonSnapForm.availability}
                onChange={(e) =>
                  setAmazonSnapForm({
                    ...amazonSnapForm,
                    availability: e.target.value as 'in_stock' | 'out_of_stock',
                  })
                }
                className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs"
              >
                <option value="in_stock">In Stock</option>
                <option value="out_of_stock">Out of Stock</option>
              </select>
              <button
                type="submit"
                className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
              >
                Record Verified Price
              </button>
            </form>

            {Array.isArray(hwSyncOverview?.recentLogs) && hwSyncOverview.recentLogs.length > 0 && (
              <div className="divide-y divide-[var(--border-subtle)] rounded-lg border border-[var(--border-subtle)] text-[11px]">
                {hwSyncOverview.recentLogs.slice(0, 5).map((log: any) => (
                  <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
                    <span className="font-mono-tech text-[#377DFF]">{log.triggerType.toUpperCase()} · {log.status}</span>
                    <span className="flex-1 text-[var(--text-secondary)]">{log.message}</span>
                    <span className="font-mono-tech text-[10px] text-[var(--text-muted)]">{log.finishedAt}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Hardware Components Catalog CRUD */}
          <div className="surface-panel space-y-5 rounded-xl p-5">
            <div>
              <h2 className="font-display text-lg font-bold">
                {isAr ? 'إدارة قطع الهاردوير والأسعار التقديرية (EGP)' : 'PC Builder Components & EGP Pricing'}
              </h2>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                {isAr
                  ? 'أضف أو عدّل قطع الكمبيوتر والأسعار التقديرية ومواصفات التوافق مباشرة في قاعدة البيانات.'
                  : 'Add, update, or remove PC Builder components, estimated/live EGP prices, and compatibility specs.'}
              </p>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const specs: Record<string, unknown> = {};
                if (hwForm.socket.trim()) specs.socket = hwForm.socket.trim();
                if (hwForm.ramType.trim()) specs.ramType = hwForm.ramType.trim();
                if (hwForm.tdpWatts) specs.tdpWatts = Number(hwForm.tdpWatts);
                if (hwForm.lengthMm) specs.lengthMm = Number(hwForm.lengthMm);
                if (hwForm.wattage) specs.wattage = Number(hwForm.wattage);
                await apiFetch('/api/v1/admin/hardware', {
                  method: 'POST',
                  headers: { 'X-CSRF-Token': csrfToken },
                  body: JSON.stringify({
                    id: hwForm.id.trim(),
                    category: hwForm.category,
                    name: hwForm.name.trim(),
                    brand: hwForm.brand.trim(),
                    estimatedPriceEgp: hwForm.estimatedPriceEgp ? Number(hwForm.estimatedPriceEgp) : undefined,
                    priceType: hwForm.priceType,
                    descriptionEn: hwForm.descriptionEn.trim(),
                    descriptionAr: hwForm.descriptionAr.trim(),
                    specs,
                  }),
                });
                setFeedback(`Saved hardware component "${hwForm.name.trim()}".`);
                setHwForm({
                  id: '',
                  category: hwForm.category,
                  name: '',
                  brand: '',
                  estimatedPriceEgp: '',
                  priceType: 'estimated_egp',
                  descriptionEn: '',
                  descriptionAr: '',
                  socket: '',
                  ramType: '',
                  tdpWatts: '',
                  lengthMm: '',
                  wattage: '',
                });
                loadDashboard();
              }}
              className="grid gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-4 sm:grid-cols-2 lg:grid-cols-4"
            >
              <input
                required
                placeholder="ID (e.g. gpu-rtx-4070-ti)"
                value={hwForm.id}
                onChange={(e) => setHwForm({ ...hwForm, id: e.target.value })}
                className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs"
              />
              <select
                value={hwForm.category}
                onChange={(e) => setHwForm({ ...hwForm, category: e.target.value })}
                className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs"
              >
                {['cpu', 'motherboard', 'gpu', 'ram', 'storage', 'hdd', 'psu', 'cooling', 'case', 'fans', 'accessory'].map((cat) => (
                  <option key={cat} value={cat}>{cat.toUpperCase()}</option>
                ))}
              </select>
              <input
                required
                placeholder="Component Name"
                value={hwForm.name}
                onChange={(e) => setHwForm({ ...hwForm, name: e.target.value })}
                className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs"
              />
              <input
                required
                placeholder="Brand (e.g. NVIDIA / AMD)"
                value={hwForm.brand}
                onChange={(e) => setHwForm({ ...hwForm, brand: e.target.value })}
                className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs"
              />
              <input
                type="number"
                placeholder="Price (EGP)"
                value={hwForm.estimatedPriceEgp}
                onChange={(e) => setHwForm({ ...hwForm, estimatedPriceEgp: e.target.value })}
                className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs"
              />
              <select
                value={hwForm.priceType}
                onChange={(e) => setHwForm({ ...hwForm, priceType: e.target.value as 'estimated_egp' | 'live_egp' })}
                className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs"
              >
                <option value="estimated_egp">Estimated EGP</option>
                <option value="live_egp">Live Retail EGP</option>
              </select>
              <input
                placeholder="Socket (AM5 / LGA1700)"
                value={hwForm.socket}
                onChange={(e) => setHwForm({ ...hwForm, socket: e.target.value })}
                className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs"
              />
              <input
                placeholder="RAM Type (DDR4 / DDR5)"
                value={hwForm.ramType}
                onChange={(e) => setHwForm({ ...hwForm, ramType: e.target.value })}
                className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs"
              />
              <input
                type="number"
                placeholder="TDP (W)"
                value={hwForm.tdpWatts}
                onChange={(e) => setHwForm({ ...hwForm, tdpWatts: e.target.value })}
                className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs"
              />
              <input
                type="number"
                placeholder="GPU Length (mm)"
                value={hwForm.lengthMm}
                onChange={(e) => setHwForm({ ...hwForm, lengthMm: e.target.value })}
                className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs"
              />
              <input
                type="number"
                placeholder="PSU Wattage (W)"
                value={hwForm.wattage}
                onChange={(e) => setHwForm({ ...hwForm, wattage: e.target.value })}
                className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="rounded-lg bg-[#377DFF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#5390FF]"
              >
                {isAr ? 'حفظ القطعة' : 'Save Component'}
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-2">
              {['all', 'cpu', 'motherboard', 'gpu', 'ram', 'storage', 'hdd', 'psu', 'cooling', 'case', 'fans'].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setHwCategoryFilter(cat)}
                  className={`rounded-full border px-3 py-1 font-mono-tech text-[10px] uppercase ${
                    hwCategoryFilter === cat
                      ? 'border-[#377DFF] bg-[#377DFF]/15 text-[#377DFF]'
                      : 'border-[var(--border-subtle)] text-[var(--text-muted)]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)]">
              {hardwareCatalog
                .filter((c) => hwCategoryFilter === 'all' || c.category === hwCategoryFilter)
                .map((c) => (
                  <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-xs">
                    <div className="min-w-0">
                      <p className="font-semibold">{c.name}</p>
                      <p className="font-mono-tech text-[10px] text-[var(--text-muted)]">
                        {c.category.toUpperCase()} · {c.brand} · {c.estimatedPriceEgp ? `${Number(c.estimatedPriceEgp).toLocaleString()} EGP (${c.priceType})` : 'No price'}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          setHwForm({
                            id: c.id,
                            category: c.category,
                            name: c.name,
                            brand: c.brand,
                            estimatedPriceEgp: c.estimatedPriceEgp ? String(c.estimatedPriceEgp) : '',
                            priceType: c.priceType === 'live_egp' ? 'live_egp' : 'estimated_egp',
                            descriptionEn: c.descriptionEn || '',
                            descriptionAr: c.descriptionAr || '',
                            socket: c.specs?.socket || '',
                            ramType: c.specs?.ramType || '',
                            tdpWatts: c.specs?.tdpWatts ? String(c.specs.tdpWatts) : '',
                            lengthMm: c.specs?.lengthMm ? String(c.specs.lengthMm) : '',
                            wattage: c.specs?.wattage ? String(c.specs.wattage) : '',
                          })
                        }
                        className="text-[#377DFF] hover:underline"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await apiFetch(`/api/v1/admin/hardware/${c.id}`, {
                            method: 'DELETE',
                            headers: { 'X-CSRF-Token': csrfToken },
                          });
                          loadDashboard();
                        }}
                        className="text-red-400 hover:underline"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              {hardwareCatalog.length === 0 && (
                <p className="px-4 py-6 text-center text-xs text-[var(--text-muted)]">
                  No components loaded from DB yet. Use the form above to add or override entries.
                </p>
              )}
            </div>
          </div>

          <div className="surface-panel rounded-xl p-5">
            <h2 className="font-display text-lg font-bold">
              {isAr ? 'إدارة تجميعات معرض الهاردوير (9 فئات)' : 'Hardware Showroom Build Presets (9 Categories)'}
            </h2>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              {isAr
                ? 'يمكنك تعديل صور التجميعات أو نماذج GLB أو إعدادات RGB الافتراضية وحفظها عبر إعدادات النظام.'
                : 'Manage reference images, default RGB presets, and visibility for all nine Hardware Showroom builds.'}
            </p>
            <div className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {PC_BUILD_CATEGORIES.map((b) => (
                <div key={b.id} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3">
                  <img
                    src={`${import.meta.env.BASE_URL}${b.image}`}
                    alt={b.titleEn}
                    className="aspect-[16/10] w-full rounded-lg object-cover"
                  />
                  <p className="mt-2 font-display text-sm font-bold">{isAr ? b.titleAr : b.titleEn}</p>
                  <p className="font-mono-tech text-[10px] text-[#377DFF]">
                    RGB: {RGB_PRESETS.find((r) => r.id === b.defaultRgbPreset)?.labelEn ?? b.defaultRgbPreset} · {b.gpuModelVariant.toUpperCase()} / {b.coolerModelVariant.toUpperCase()}
                  </p>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={async () => {
                await apiFetch('/api/v1/admin/settings', {
                  method: 'PUT',
                  headers: { 'X-CSRF-Token': csrfToken },
                  body: JSON.stringify({
                    theme: {
                      hardware_showroom_enabled: true,
                      hardware_rgb_default: 'arctic-white',
                    },
                  }),
                });
                setFeedback('Hardware Showroom configuration saved.');
              }}
              className="mt-4 rounded-lg bg-[#377DFF] px-4 py-2 text-xs font-semibold text-white"
            >
              {isAr ? 'حفظ إعدادات المعرض' : 'Save Hardware Settings'}
            </button>
          </div>
        </div>
      )}

      {tab === 'eco' && (
        <div className="space-y-6">
          {/* ElevenLabs Voice Studio & 3D Portrait Controls */}
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await apiFetch('/api/v1/admin/eco/studio', {
                method: 'PUT',
                headers: { 'X-CSRF-Token': csrfToken },
                body: JSON.stringify(voiceStudio),
              });
              setFeedback('E.C.O Voice Studio & 3D Portrait settings saved.');
            }}
            className="surface-panel grid gap-4 rounded-xl p-6 md:grid-cols-2"
          >
            <div className="md:col-span-2 flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold">E.C.O Voice Studio (ElevenLabs)</h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Store API key strictly via Cloudflare Worker secret: <code className="font-mono-tech text-[#38BDF8]">npx wrangler secret put ELEVENLABS_API_KEY</code>
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    const res = await apiFetch<{ ok: boolean; voices: any[] }>('/api/v1/admin/eco/voices');
                    setElevenVoices(res.voices || []);
                  }}
                  className="rounded-lg border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-semibold hover:border-[#38BDF8]"
                >
                  Load Voices
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const res = await apiFetch<any>('/api/v1/admin/eco/test-connection', {
                        method: 'POST',
                        headers: { 'X-CSRF-Token': csrfToken },
                      });
                      setConnStatus(`Connected (${res.latencyMs}ms) · Tier: ${res.tier} · Remaining: ${res.remainingCharacters} chars`);
                    } catch (err) {
                      setConnStatus(err instanceof Error ? err.message : 'Not configured.');
                    }
                  }}
                  className="rounded-lg bg-[#38BDF8]/15 px-3 py-1.5 text-xs font-semibold text-[#38BDF8]"
                >
                  Test ElevenLabs
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const res = await apiFetch<{ ok: boolean; model?: string; message?: string }>(
                        '/api/v1/admin/eco/test-gemini',
                        { method: 'POST', headers: { 'X-CSRF-Token': csrfToken } },
                      );
                      setConnStatus(`Gemini Live: ${res.message || 'Connected'} (${res.model || ''})`);
                    } catch (err) {
                      setConnStatus(`Gemini Live: ${err instanceof Error ? err.message : 'Not configured.'}`);
                    }
                  }}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
                >
                  Test Gemini Live
                </button>
              </div>
            </div>
            {connStatus && (
              <p className="md:col-span-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 font-mono-tech text-xs text-[#38BDF8]">
                {connStatus}
              </p>
            )}
            <label className="space-y-1 text-xs">
              <span className="text-[var(--text-muted)]">Model</span>
              <select
                value={voiceStudio.modelId}
                onChange={(e) => setVoiceStudio({ ...voiceStudio, modelId: e.target.value as any })}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm"
              >
                <option value="eleven_flash_v2_5">eleven_flash_v2_5 (Ultra-low latency multilingual)</option>
                <option value="eleven_multilingual_v2">eleven_multilingual_v2 (High expressiveness)</option>
              </select>
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-[var(--text-muted)]">ElevenLabs Voice ID</span>
              <select
                value={voiceStudio.voiceId}
                onChange={(e) => setVoiceStudio({ ...voiceStudio, voiceId: e.target.value })}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm"
              >
                {(elevenVoices.length > 0 ? elevenVoices : [{ id: 'pNInz6obpgDQGcFmaJgB', name: 'Adam — Calm Cinematic Guide' }, { id: 'EXAVITQu4vr4xnSDxMaL', name: 'Sarah — Warm Multilingual Female' }, { id: 'onwK4e9ZLuTAKqWW03F9', name: 'Daniel — Authoritative English Male' }]).map((v: any) => (
                  <option key={v.id} value={v.id}>{v.name}</option>
                ))}
              </select>
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-[var(--text-muted)]">Speed ({voiceStudio.speed.toFixed(2)}×)</span>
              <input type="range" min={0.7} max={1.2} step={0.05} value={voiceStudio.speed} onChange={(e) => setVoiceStudio({ ...voiceStudio, speed: Number(e.target.value) })} className="w-full accent-[#377DFF]" />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-[var(--text-muted)]">Stability ({Math.round(voiceStudio.stability * 100)}%)</span>
              <input type="range" min={0} max={1} step={0.05} value={voiceStudio.stability} onChange={(e) => setVoiceStudio({ ...voiceStudio, stability: Number(e.target.value) })} className="w-full accent-[#377DFF]" />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-[var(--text-muted)]">Similarity ({Math.round(voiceStudio.similarityBoost * 100)}%)</span>
              <input type="range" min={0} max={1} step={0.05} value={voiceStudio.similarityBoost} onChange={(e) => setVoiceStudio({ ...voiceStudio, similarityBoost: Number(e.target.value) })} className="w-full accent-[#377DFF]" />
            </label>
            {voiceStudio.modelId === 'eleven_multilingual_v2' && (
              <label className="space-y-1 text-xs">
                <span className="text-[var(--text-muted)]">Expressiveness / Style ({Math.round(voiceStudio.style * 100)}%)</span>
                <input type="range" min={0} max={1} step={0.05} value={voiceStudio.style} onChange={(e) => setVoiceStudio({ ...voiceStudio, style: Number(e.target.value) })} className="w-full accent-[#377DFF]" />
              </label>
            )}
            <label className="space-y-1 text-xs">
              <span className="text-[var(--text-muted)]">Daily Character Limit</span>
              <input type="number" min={500} max={500000} value={voiceStudio.dailyCharLimit} onChange={(e) => setVoiceStudio({ ...voiceStudio, dailyCharLimit: Number(e.target.value) })} className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm" />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-[var(--text-muted)]">3D Portrait Color Preset</span>
              <select
                value={voiceStudio.portraitColorPreset}
                onChange={(e) => setVoiceStudio({ ...voiceStudio, portraitColorPreset: e.target.value as any })}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm"
              >
                <option value="electric-blue">Electric Blue</option>
                <option value="crimson">Crimson</option>
                <option value="ice-white">Ice White</option>
                <option value="emerald">Emerald</option>
                <option value="monochrome">Monochrome</option>
              </select>
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-[var(--text-muted)]">3D Portrait Default Mode</span>
              <select
                value={voiceStudio.portraitDefaultMode}
                onChange={(e) => setVoiceStudio({ ...voiceStudio, portraitDefaultMode: e.target.value as any })}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm"
              >
                <option value="hybrid">Hybrid Scan (Default)</option>
                <option value="points">Point Cloud</option>
                <option value="wireframe">Wireframe</option>
                <option value="photo3d">3D Photo Relief</option>
                <option value="original">Original Photo</option>
              </select>
            </label>
            <div className="md:col-span-2 flex flex-wrap gap-2">
              <button type="submit" className="rounded-lg bg-[#377DFF] px-5 py-2 text-xs font-semibold text-white">
                Save Voice Studio &amp; Portrait Settings
              </button>
              <button
                type="button"
                onClick={async () => {
                  try {
                    const apiBase = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
                    const res = await fetch(`${apiBase}/api/v1/admin/eco/preview-voice`, {
                      method: 'POST',
                      credentials: 'include',
                      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken },
                      body: JSON.stringify({ voiceId: voiceStudio.voiceId, modelId: voiceStudio.modelId, stability: voiceStudio.stability, similarityBoost: voiceStudio.similarityBoost, style: voiceStudio.style, speed: voiceStudio.speed }),
                    });
                    if (!res.ok) {
                      setConnStatus(`Voice preview unavailable (HTTP ${res.status}) — configure ELEVENLABS_API_KEY secret.`);
                      return;
                    }
                    const blob = await res.blob();
                    const audio = new Audio(URL.createObjectURL(blob));
                    await audio.play();
                  } catch {
                    setConnStatus('Preview requires live Worker backend with ELEVENLABS_API_KEY.');
                  }
                }}
                className="rounded-lg border border-[var(--border-subtle)] px-4 py-2 text-xs font-semibold"
              >
                Preview Voice
              </button>
            </div>
          </form>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await apiFetch('/api/v1/admin/assistant/settings', {
                method: 'PUT',
                headers: { 'X-CSRF-Token': csrfToken },
                body: JSON.stringify(ecoSettings),
              });
              setFeedback('E.C.O assistant settings saved.');
            }}
            className="surface-panel grid gap-4 rounded-xl p-6 md:grid-cols-2"
          >
            <div className="md:col-span-2">
              <h2 className="font-display text-lg font-bold">E.C.O Identity &amp; Voice Defaults</h2>
              <p className="text-xs text-[var(--text-muted)]">
                API keys (OPENAI_API_KEY / GEMINI_API_KEY) remain strictly server-side in Cloudflare Worker secrets.
              </p>
            </div>
            <input
              type="text"
              placeholder="Assistant Name"
              value={ecoSettings.assistantName}
              onChange={(e) => setEcoSettings({ ...ecoSettings, assistantName: e.target.value })}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm"
            />
            <select
              value={ecoSettings.defaultVoice}
              onChange={(e) => setEcoSettings({ ...ecoSettings, defaultVoice: e.target.value })}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm"
            >
              <option value="ar-eg-male">Egyptian Arabic (Male)</option>
              <option value="ar-eg-female">Egyptian Arabic (Female)</option>
              <option value="en-male">English (Male)</option>
              <option value="en-female">English (Female)</option>
            </select>
            <input
              type="text"
              placeholder="Subtitle EN"
              value={ecoSettings.subtitleEn}
              onChange={(e) => setEcoSettings({ ...ecoSettings, subtitleEn: e.target.value })}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm"
            />
            <input
              type="text"
              placeholder="Subtitle AR"
              value={ecoSettings.subtitleAr}
              onChange={(e) => setEcoSettings({ ...ecoSettings, subtitleAr: e.target.value })}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm"
            />
            <textarea
              placeholder="Welcome EN"
              value={ecoSettings.welcomeEn}
              onChange={(e) => setEcoSettings({ ...ecoSettings, welcomeEn: e.target.value })}
              rows={2}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm"
            />
            <textarea
              placeholder="Welcome AR"
              value={ecoSettings.welcomeAr}
              onChange={(e) => setEcoSettings({ ...ecoSettings, welcomeAr: e.target.value })}
              rows={2}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm"
            />
            <div className="md:col-span-2 flex gap-2">
              <button type="submit" className="rounded-lg bg-[#377DFF] px-5 py-2 text-xs font-semibold text-white">
                Save E.C.O Settings
              </button>
              <button
                type="button"
                onClick={async () => {
                  const res = await apiFetch<{ ok: boolean; entries: any[] }>('/api/v1/admin/assistant/knowledge');
                  setEcoKnowledge(res.entries || []);
                }}
                className="rounded-lg border border-[var(--border-subtle)] px-4 py-2 text-xs font-semibold"
              >
                Load Knowledge Base
              </button>
            </div>
          </form>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await apiFetch('/api/v1/admin/assistant/knowledge', {
                method: 'POST',
                headers: { 'X-CSRF-Token': csrfToken },
                body: JSON.stringify({ ...kbDraft, isActive: true }),
              });
              setKbDraft({ topic: '', contentEn: '', contentAr: '' });
              setFeedback('Knowledge entry saved.');
              const res = await apiFetch<{ ok: boolean; entries: any[] }>('/api/v1/admin/assistant/knowledge');
              setEcoKnowledge(res.entries || []);
            }}
            className="surface-panel space-y-3 rounded-xl p-6"
          >
            <h3 className="font-display text-base font-bold">Add / Update Verified Knowledge</h3>
            <input
              type="text"
              required
              placeholder="topic-slug (e.g. hardware-pricing)"
              value={kbDraft.topic}
              onChange={(e) => setKbDraft({ ...kbDraft, topic: e.target.value })}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm"
            />
            <div className="grid gap-3 md:grid-cols-2">
              <textarea
                required
                placeholder="Verified English fact"
                value={kbDraft.contentEn}
                onChange={(e) => setKbDraft({ ...kbDraft, contentEn: e.target.value })}
                rows={3}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm"
              />
              <textarea
                required
                placeholder="Verified Arabic fact"
                value={kbDraft.contentAr}
                onChange={(e) => setKbDraft({ ...kbDraft, contentAr: e.target.value })}
                rows={3}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm"
              />
            </div>
            <button type="submit" className="rounded-lg bg-[#377DFF] px-5 py-2 text-xs font-semibold text-white">
              Save Knowledge Entry
            </button>
            {ecoKnowledge.length > 0 && (
              <div className="mt-4 divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)] pt-3">
                {ecoKnowledge.map((entry) => (
                  <div key={entry.id} className="flex items-start justify-between gap-3 py-2 text-xs">
                    <div>
                      <p className="font-mono-tech font-bold text-[#377DFF]">{entry.topic}</p>
                      <p className="text-[var(--text-secondary)]">{entry.content_en}</p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await apiFetch(`/api/v1/admin/assistant/knowledge/${encodeURIComponent(entry.id)}`, {
                          method: 'DELETE',
                          headers: { 'X-CSRF-Token': csrfToken },
                        });
                        setEcoKnowledge((prev) => prev.filter((x) => x.id !== entry.id));
                      }}
                      className="text-[#EF4444] hover:underline"
                    >
                      Delete
                    </button>
                  </div>
                ))}
              </div>
            )}
          </form>
        </div>
      )}

      {tab === 'preview' && (
        <div className="surface-panel overflow-hidden rounded-xl">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-2 text-xs">
            <span className="font-mono-tech text-[#377DFF]">LIVE WEBSITE PREVIEW (/)</span>
            <a href="/" target="_blank" rel="noreferrer" className="text-[#377DFF] hover:underline">
              Open in New Tab ↗
            </a>
          </div>
          <iframe title="Live Portfolio Preview" src="/" className="h-[620px] w-full border-0" />
        </div>
      )}

      {tab === 'system' && (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={async () => {
                await apiFetch('/api/v1/admin/github/sync', {
                  method: 'POST',
                  headers: { 'X-CSRF-Token': csrfToken },
                });
                setFeedback('GitHub repositories synchronized.');
                loadDashboard();
              }}
              className="inline-flex items-center gap-2 rounded-lg bg-[#377DFF] px-4 py-2 text-xs font-semibold text-white"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Sync GitHub Now</span>
            </button>

            <button
              type="button"
              onClick={async () => {
                const res = await apiFetch<any>('/api/v1/admin/backup/export');
                const blob = new Blob([JSON.stringify(res, null, 2)], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `emadcoder-backup-${Date.now()}.json`;
                a.click();
                URL.revokeObjectURL(url);
              }}
              className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] px-4 py-2 text-xs font-semibold"
            >
              <Download className="h-4 w-4" />
              <span>Export JSON Backup</span>
            </button>
          </div>

          <div className="surface-panel rounded-xl p-5">
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-[#377DFF]" />
              <h2 className="font-display text-lg font-bold">Security Audit Logs</h2>
            </div>
            <div className="mt-3 max-h-72 space-y-1.5 overflow-y-auto font-mono-tech text-xs">
              {auditLogs.map((l) => (
                <div key={l.id} className="flex justify-between border-b border-[var(--border-subtle)] py-1.5">
                  <span>
                    {l.action} ({l.target_type}:{l.target_id}) — {l.actor_email}
                  </span>
                  <span className="text-[var(--text-muted)]">{l.created_at}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
