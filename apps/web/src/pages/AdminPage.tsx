import { Database, Download, LogOut, RefreshCw, Shield, Sliders } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiFetch } from '../lib/api.js';
import { useAppStore } from '../store/useAppStore.js';

type AdminTab = 'overview' | 'profile' | 'projects' | 'inbox' | 'appearance' | 'system';

export function AdminPage() {
  const { language, setLanguage } = useAppStore();
  const isAr = language === 'ar';

  const [user, setUser] = useState<{ email: string; displayName: string } | null>(null);
  const [csrfToken, setCsrfToken] = useState<string>('');
  const [email, setEmail] = useState('emad.abdelhalim.dev@gmail.com');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [tab, setTab] = useState<AdminTab>('overview');

  const [overview, setOverview] = useState<any>(null);
  const [projects, setProjects] = useState<any[]>([]);
  const [inbox, setInbox] = useState<{ contactMessages: any[]; serviceRequests: any[]; pcBuilds: any[] }>({
    contactMessages: [],
    serviceRequests: [],
    pcBuilds: [],
  });
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [feedback, setFeedback] = useState<string | null>(null);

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
    quality_preset: 'auto',
    animation_intensity: 'normal',
    maintenance_mode: false,
    assistant_enabled: true,
  });

  const loadDashboard = async () => {
    try {
      const [ov, pr, ib, lg] = await Promise.all([
        apiFetch<{ ok: boolean; metrics: any }>('/api/v1/admin/overview'),
        apiFetch<{ ok: boolean; projects: any[] }>('/api/v1/admin/projects'),
        apiFetch<{ ok: boolean; contactMessages: any[]; serviceRequests: any[]; pcBuilds: any[] }>(
          '/api/v1/admin/messages',
        ),
        apiFetch<{ ok: boolean; logs: any[] }>('/api/v1/admin/audit-logs'),
      ]);
      setOverview(ov.metrics);
      setProjects(pr.projects);
      setInbox(ib);
      setAuditLogs(lg.logs);
    } catch {
      // Ignore if session expired
    }
  };

  useEffect(() => {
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
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Admin Email"
            className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm"
          />
          <input
            type="password"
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
            ['projects', isAr ? 'المشاريع' : 'Projects'],
            ['inbox', isAr ? 'الرسائل والطلبات' : 'Inbox & Requests'],
            ['appearance', isAr ? 'المظهر و 3D' : 'Appearance & 3D'],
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
                  },
                  theme: {
                    default_theme: appearance.default_theme,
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
