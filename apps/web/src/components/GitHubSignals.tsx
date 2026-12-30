import { formatSocialCount, type SocialReachSummary } from '@emadcoder/shared/core';
import { ExternalLink, GitBranch, RefreshCw, Star } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { fetchSocialReachWithFallback } from '../lib/api.js';
import { useAppStore } from '../store/useAppStore.js';
import { BezelPanel } from './BezelPanel.js';

interface GitHubSummary {
  username: string;
  publicRepos: number;
  followers: number;
  following: number;
  totalStars: number;
  languages: Array<{ name: string; count: number }>;
  topRepos: Array<{
    name: string;
    description: string | null;
    language: string | null;
    stars: number;
    forks: number;
    htmlUrl: string;
    updatedAt: string;
  }>;
  recentEvents: Array<{ id: string; type: string; repo: string; createdAt: string }>;
  syncedAt: string;
  source: 'live' | 'cache' | 'unavailable';
}

const CACHE_KEY = 'emadcoder-github-live-v1';
const CACHE_TTL_MS = 15 * 60 * 1000;

function formatVerifiedDate(iso: string | null, isAr: boolean): string {
  if (!iso) return isAr ? 'غير متاح' : 'Unavailable';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleDateString(isAr ? 'ar-EG' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function sourceLabel(
  source: SocialReachSummary['platforms'][number]['source'],
  isAr: boolean,
): string {
  if (source === 'live_api') return isAr ? 'مباشر' : 'Live';
  if (source === 'manual_verified') return isAr ? 'موثق يدوياً' : 'Manual';
  if (source === 'cached_fallback') return isAr ? 'آخر قيمة' : 'Last verified';
  return isAr ? 'غير متاح' : 'Unavailable';
}

export function GitHubSignals() {
  const { language } = useAppStore();
  const isAr = language === 'ar';
  const [data, setData] = useState<GitHubSummary | null>(null);
  const [socialReach, setSocialReach] = useState<SocialReachSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [retryCount, setRetryCount] = useState(0);

  const retry = useCallback(() => {
    try {
      localStorage.removeItem(CACHE_KEY);
    } catch {
      // Ignore storage errors
    }
    setLoading(true);
    setRetryCount((c) => c + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      let ghPayload: GitHubSummary | null = null;
      try {
        const cachedRaw = localStorage.getItem(CACHE_KEY);
        if (cachedRaw && retryCount === 0) {
          const parsed = JSON.parse(cachedRaw) as { expiresAt: number; payload: GitHubSummary };
          if (parsed.expiresAt > Date.now()) {
            ghPayload = { ...parsed.payload, source: 'cache' };
          }
        }
      } catch {
        // Ignore storage errors
      }

      if (!ghPayload) {
        try {
          const [uRes, rRes, eRes] = await Promise.all([
            fetch('https://api.github.com/users/emadcode', { signal: controller.signal }),
            fetch('https://api.github.com/users/emadcode/repos?per_page=100&sort=updated', {
              signal: controller.signal,
            }),
            fetch('https://api.github.com/users/emadcode/events/public?per_page=20', {
              signal: controller.signal,
            }),
          ]);
          if (!uRes.ok || !rRes.ok) throw new Error('GitHub API rate limit or error');
          const user = (await uRes.json()) as Record<string, unknown>;
          const repos = (await rRes.json()) as Array<Record<string, unknown>>;
          const events = eRes.ok ? ((await eRes.json()) as Array<Record<string, unknown>>) : [];

          const ownRepos = repos.filter((r) => !r.fork && !r.private);
          const langMap = new Map<string, number>();
          let totalStars = 0;
          for (const r of ownRepos) {
            totalStars += Number(r.stargazers_count ?? 0);
            const l = r.language ? String(r.language) : null;
            if (l) langMap.set(l, (langMap.get(l) ?? 0) + 1);
          }
          const languages = Array.from(langMap.entries())
            .map(([name, count]) => ({ name, count }))
            .sort((a, b) => b.count - a.count)
            .slice(0, 7);

          const topRepos = ownRepos.filter(r => ['smartservicesbot','noor-al-quran'].includes(String(r.name).toLowerCase()))
            .sort((a, b) => Number(b.stargazers_count ?? 0) - Number(a.stargazers_count ?? 0))
            .slice(0, 5)
            .map((r) => ({
              name: String(r.name ?? ''),
              description: r.description ? String(r.description) : null,
              language: r.language ? String(r.language) : null,
              stars: Number(r.stargazers_count ?? 0),
              forks: Number(r.forks_count ?? 0),
              htmlUrl: String(r.html_url ?? ''),
              updatedAt: String(r.updated_at ?? ''),
            }));

          ghPayload = {
            username: 'emadcode',
            publicRepos: Number(user.public_repos ?? ownRepos.length),
            followers: Number(user.followers ?? 0),
            following: Number(user.following ?? 0),
            totalStars,
            languages,
            topRepos,
            recentEvents: events.slice(0, 5).map((ev) => ({
              id: String(ev.id ?? ''),
              type: String(ev.type ?? ''),
              repo: String((ev.repo as { name?: string } | undefined)?.name ?? ''),
              createdAt: String(ev.created_at ?? ''),
            })),
            syncedAt: new Date().toISOString(),
            source: 'live',
          };

          try {
            localStorage.setItem(
              CACHE_KEY,
              JSON.stringify({ expiresAt: Date.now() + CACHE_TTL_MS, payload: ghPayload }),
            );
          } catch {
            // Ignore quota errors
          }
        } catch {
          ghPayload = {
            username: 'emadcode',
            publicRepos: 0,
            followers: 0,
            following: 0,
            totalStars: 0,
            languages: [],
            topRepos: [],
            recentEvents: [],
            syncedAt: new Date().toISOString(),
            source: 'unavailable',
          };
        }
      }

      const reach = await fetchSocialReachWithFallback({
        githubFollowers: ghPayload.source !== 'unavailable' ? ghPayload.followers : null,
        githubVerifiedAt: ghPayload.syncedAt,
        githubFailed: ghPayload.source === 'unavailable',
      });

      if (!controller.signal.aborted) {
        setData(ghPayload);
        setSocialReach(reach);
        setLoading(false);
      }
    };
    load();
    return () => controller.abort();
  }, [retryCount]);

  const maxLang = Math.max(1, ...(data?.languages.map((l) => l.count) ?? [1]));
  const totalDisplay = loading
    ? '—'
    : socialReach
      ? formatSocialCount(
          socialReach.totalCount,
          socialReach.hasRoundedValues ? 'rounded' : 'exact',
          'en-US',
        )
      : 'N/A';

  const unavailableNames = socialReach
    ? socialReach.platforms
        .filter((p) => p.count === null)
        .map((p) => (isAr ? p.nameAr : p.nameEn))
    : [];

  return (
    <div className="space-y-8">
      {/* Live Hairline Metric Strip — 5-Platform Social Reach replaces GitHub-only follower counter */}
      <div className="grid grid-cols-2 gap-8 border-y border-[var(--hairline)] py-7 sm:grid-cols-4">
        <div>
          <p className="num font-display text-4xl font-bold text-[var(--accent-text)] sm:text-5xl">
            {loading ? '—' : data?.source === 'unavailable' ? 'N/A' : data?.publicRepos}
          </p>
          <p className="mt-1.5 text-xs text-[var(--text-muted)]">
            {isAr ? 'مستودعات عامة' : 'Public repositories'}
          </p>
        </div>
        <div>
          <p className="num font-display text-4xl font-bold text-[var(--text-primary)] sm:text-5xl">
            {loading ? '—' : data?.source === 'unavailable' ? 'N/A' : data?.totalStars}
          </p>
          <p className="mt-1.5 text-xs text-[var(--text-muted)]">
            {isAr ? 'إجمالي النجوم' : 'Public stars'}
          </p>
        </div>
        <div>
          <div className="flex flex-wrap items-baseline gap-2">
            <p className="num font-display text-4xl font-bold text-[var(--text-primary)] sm:text-5xl">
              {totalDisplay}
            </p>
            {!loading && socialReach?.isPartial && (
              <span className="rounded-full border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] px-2 py-0.5 font-mono-tech text-[10px] font-semibold text-[var(--status-warning)]">
                {isAr ? 'إجمالي جزئي' : 'Partial total'}
              </span>
            )}
          </div>
          <p className="mt-1.5 text-xs text-[var(--text-muted)]">
            {isAr ? 'إجمالي المتابعين عبر المنصات' : 'Total followers across platforms'}
          </p>
        </div>
        <div className="flex flex-col justify-between gap-2">
          <a
            href="https://github.com/emadcode"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 font-mono-tech text-xs font-semibold text-[var(--accent-text)] hover:underline"
          >
            <bdi dir="ltr">github.com/emadcode</bdi>
            <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </a>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono-tech text-[11px] text-[var(--text-muted)]">
              {loading
                ? isAr ? 'جاري المزامنة...' : 'Syncing...'
                : data?.source === 'live'
                  ? isAr ? 'متصل مباشر' : 'Live API'
                  : data?.source === 'cache'
                    ? isAr ? 'نسخة مخبأة (15 د)' : 'Cached (15m)'
                    : isAr ? 'غير متاح مؤقتاً' : 'Temporarily unavailable'}
            </span>
            {!loading && data?.source === 'unavailable' && (
              <button
                type="button"
                onClick={retry}
                className="inline-flex items-center gap-1 rounded-full border border-[var(--hairline-strong)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)] transition hover:border-[var(--accent)]"
              >
                <RefreshCw className="h-3 w-3" aria-hidden="true" />
                <span>{isAr ? 'إعادة' : 'Retry'}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Five-Platform Social Reach Breakdown */}
      {socialReach && (
        <div className="space-y-3 rounded-2xl border border-[var(--hairline)] bg-[var(--bg-surface)] p-4 sm:p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
              {isAr ? 'تفصيل المتابعين حسب المنصة' : 'Breakdown by platform'}
            </h3>
            <span className="font-mono-tech text-[10px] text-[var(--text-muted)]">
              {isAr ? socialReach.disclaimerAr : socialReach.disclaimerEn}
            </span>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
            {socialReach.platforms.map((p) => {
              const label = isAr ? p.nameAr : p.nameEn;
              const unit = isAr ? p.unitAr : p.unitEn;
              const countStr =
                p.count !== null
                  ? `${formatSocialCount(p.count, p.precision, 'en-US')} ${unit}`
                  : isAr
                    ? 'غير متاح'
                    : 'Unavailable';
              const dateText = formatVerifiedDate(p.verifiedAt, isAr);

              const inner = (
                <div className="flex h-full flex-col justify-between gap-1.5">
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate text-xs font-semibold text-[var(--text-primary)]">
                      {label}
                    </span>
                    {p.profileUrl && (
                      <ExternalLink className="h-3 w-3 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
                    )}
                  </div>
                  <p className="num font-mono-tech text-xs font-medium text-[var(--accent-text)]">
                    {countStr}
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-1 font-mono-tech text-[10px] text-[var(--text-muted)]">
                    <span>{sourceLabel(p.source, isAr)}</span>
                    {p.verifiedAt && <span>{dateText}</span>}
                  </div>
                </div>
              );

              return p.profileUrl ? (
                <a
                  key={p.platform}
                  href={p.profileUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-xl border border-[var(--hairline-strong)] bg-[var(--bg-primary)]/60 p-3 transition hover:border-[var(--accent)]"
                >
                  {inner}
                </a>
              ) : (
                <div
                  key={p.platform}
                  className="rounded-xl border border-dashed border-[var(--hairline-strong)] bg-[var(--bg-elevated)]/40 p-3"
                >
                  {inner}
                </div>
              );
            })}
          </div>

          {unavailableNames.length > 0 && (
            <p className="font-mono-tech text-[11px] text-[var(--text-muted)]">
              {isAr
                ? `منصات غير متوفرة حالياً: ${unavailableNames.join('، ')}.`
                : `Currently unavailable: ${unavailableNames.join(', ')}.`}
            </p>
          )}
        </div>
      )}

      {/* Light/Dark-Compatible Language Chart + Repository Index */}
      <div className="grid items-stretch gap-8 lg:grid-cols-12">
        <BezelPanel className="lg:col-span-6" coreClassName="flex flex-col justify-between p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between text-xs">
            <span className="font-medium text-[var(--text-primary)]">
              {isAr ? 'توزيع اللغات البرمجية' : 'Language distribution'}
            </span>
            <span className="font-mono-tech text-[11px] text-[var(--text-muted)]">
              {isAr ? 'مستودعات أصلية' : 'Original repos'}
            </span>
          </div>

          <div className="flex h-48 items-end justify-center gap-3">
            {data && data.languages.length > 0 ? (
              data.languages.map((lang, idx) => {
                const heightPct = Math.max(18, Math.round((lang.count / maxLang) * 100));
                return (
                  <div
                    key={lang.name}
                    className="group relative flex h-full flex-1 flex-col items-center justify-end gap-2"
                  >
                    <span className="num font-mono-tech text-[11px] text-[var(--text-secondary)]">
                      {lang.count}
                    </span>
                    <div
                      className="w-full max-w-[44px] rounded-t-md transition-all duration-300 group-hover:brightness-110"
                      style={{
                        height: `${heightPct}%`,
                        background:
                          idx === 0
                            ? 'linear-gradient(180deg, #5A97FF 0%, #377DFF 100%)'
                            : idx === 1
                              ? 'linear-gradient(180deg, #F59E0B 0%, #B45309 100%)'
                              : 'var(--hairline-strong)',
                      }}
                    />
                    <span className="w-full truncate text-center font-mono-tech text-[10px] text-[var(--text-muted)]">
                      {lang.name}
                    </span>
                  </div>
                );
              })
            ) : (
              <div className="flex flex-col items-center gap-3 self-center text-center">
                <p className="font-mono-tech text-xs text-[var(--text-muted)]">
                  {loading
                    ? isAr ? 'جاري جلب بيانات GitHub...' : 'Syncing public GitHub signals...'
                    : isAr
                      ? 'تم الوصول لحد الطلبات المؤقت من GitHub.'
                      : 'GitHub public rate limit reached.'}
                </p>
                {!loading && (
                  <button
                    type="button"
                    onClick={retry}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--hairline-strong)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isAr ? 'إعادة المحاولة' : 'Try again'}</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </BezelPanel>

        <div className="divide-y divide-[var(--hairline)] border-y border-[var(--hairline)] lg:col-span-6">
          {data?.topRepos.some(r => ['smartservicesbot','noor-al-quran'].includes(r.name.toLowerCase())) ? (
            data.topRepos.filter(r => ['smartservicesbot','noor-al-quran'].includes(r.name.toLowerCase())).map((repo) => (
              <a
                key={repo.name}
                href={repo.htmlUrl}
                target="_blank"
                rel="noreferrer"
                className="group flex items-center justify-between gap-4 py-4 transition hover:bg-[var(--accent-soft)]/50 hover:px-3"
              >
                <div className="min-w-0">
                  <p className="font-mono-tech text-sm font-semibold text-[var(--accent-text)] group-hover:underline">
                    {repo.name}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-[var(--text-secondary)]">
                    {repo.description || (isAr ? 'مستودع مفتوح المصدر' : 'Public GitHub repository')}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-3 font-mono-tech text-xs text-[var(--text-muted)]">
                  {repo.language && <span className="hidden sm:inline">{repo.language}</span>}
                  <span className="num inline-flex items-center gap-1">
                    <Star className="h-3 w-3 text-[var(--accent-secondary)]" aria-hidden="true" />
                    {repo.stars}
                  </span>
                  <span className="num inline-flex items-center gap-1">
                    <GitBranch className="h-3 w-3" aria-hidden="true" />
                    {repo.forks}
                  </span>
                </div>
              </a>
            ))
          ) : (
            <div className="flex h-full min-h-[160px] items-center justify-center p-6 text-center text-xs text-[var(--text-muted)]">
              {loading
                ? isAr ? 'جاري تحميل أبرز المستودعات...' : 'Loading repositories...'
                : isAr ? 'يمكنك تصفح المستودعات مباشرة على GitHub.' : 'Browse all repositories directly on github.com/emadcode.'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
