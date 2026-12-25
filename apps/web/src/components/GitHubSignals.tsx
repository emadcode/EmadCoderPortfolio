import { ExternalLink, GitBranch, Star } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAppStore } from '../store/useAppStore.js';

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

export function GitHubSignals() {
  const { language } = useAppStore();
  const isAr = language === 'ar';
  const [data, setData] = useState<GitHubSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const cachedRaw = localStorage.getItem(CACHE_KEY);
        if (cachedRaw) {
          const parsed = JSON.parse(cachedRaw) as { expiresAt: number; payload: GitHubSummary };
          if (parsed.expiresAt > Date.now()) {
            if (active) {
              setData({ ...parsed.payload, source: 'cache' });
              setLoading(false);
            }
            return;
          }
        }
      } catch {
        // Ignore storage errors
      }

      try {
        const [uRes, rRes, eRes] = await Promise.all([
          fetch('https://api.github.com/users/emadcode'),
          fetch('https://api.github.com/users/emadcode/repos?per_page=100&sort=updated'),
          fetch('https://api.github.com/users/emadcode/events/public?per_page=20'),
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

        const topRepos = [...ownRepos]
          .sort((a, b) => Number(b.stargazers_count ?? 0) - Number(a.stargazers_count ?? 0))
          .slice(0, 4)
          .map((r) => ({
            name: String(r.name ?? ''),
            description: r.description ? String(r.description) : null,
            language: r.language ? String(r.language) : null,
            stars: Number(r.stargazers_count ?? 0),
            forks: Number(r.forks_count ?? 0),
            htmlUrl: String(r.html_url ?? ''),
            updatedAt: String(r.updated_at ?? ''),
          }));

        const payload: GitHubSummary = {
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
          localStorage.setItem(CACHE_KEY, JSON.stringify({ expiresAt: Date.now() + CACHE_TTL_MS, payload }));
        } catch {
          // Ignore quota errors
        }
        if (active) setData(payload);
      } catch {
        if (active) {
          setData({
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
          });
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  const maxLang = Math.max(1, ...(data?.languages.map((l) => l.count) ?? [1]));

  return (
    <div className="space-y-10">
      {/* Live Metric Strip */}
      <div className="grid gap-8 border-y border-[var(--border-subtle)] py-8 sm:grid-cols-4">
        <div>
          <p className="font-display text-4xl font-bold text-[#377DFF] sm:text-5xl">
            {loading ? '—' : data?.source === 'unavailable' ? 'N/A' : data?.publicRepos}
          </p>
          <p className="mt-1 font-mono-tech text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
            {isAr ? 'مستودعات عامة' : 'PUBLIC REPOS'}
          </p>
        </div>
        <div>
          <p className="font-display text-4xl font-bold text-[var(--text-primary)] sm:text-5xl">
            {loading ? '—' : data?.source === 'unavailable' ? 'N/A' : data?.totalStars}
          </p>
          <p className="mt-1 font-mono-tech text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
            {isAr ? 'إجمالي النجوم' : 'PUBLIC STARS'}
          </p>
        </div>
        <div>
          <p className="font-display text-4xl font-bold text-[var(--text-primary)] sm:text-5xl">
            {loading ? '—' : data?.source === 'unavailable' ? 'N/A' : data?.followers}
          </p>
          <p className="mt-1 font-mono-tech text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
            {isAr ? 'متابعون' : 'FOLLOWERS'}
          </p>
        </div>
        <div className="flex flex-col justify-between">
          <a
            href="https://github.com/emadcode"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 font-mono-tech text-xs font-semibold text-[#377DFF] hover:underline"
          >
            <span>github.com/emadcode</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <p className="font-mono-tech text-[10px] uppercase text-[var(--text-muted)]">
            {data?.source === 'live'
              ? 'LIVE GITHUB API'
              : data?.source === 'cache'
                ? 'CACHED (15M TTL)'
                : 'API TEMPORARILY UNAVAILABLE'}
          </p>
        </div>
      </div>

      {/* 3D Perspective Language Tower Grid + Top Repos */}
      <div className="grid items-center gap-10 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <div
            className="relative flex h-56 items-end justify-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[#090D16]/85 p-6"
            style={{ perspective: '700px' }}
          >
            {data && data.languages.length > 0 ? (
              data.languages.map((lang, idx) => {
                const heightPct = Math.max(18, Math.round((lang.count / maxLang) * 100));
                return (
                  <div
                    key={lang.name}
                    className="group relative flex flex-1 flex-col items-center justify-end gap-2"
                    style={{ height: '100%' }}
                  >
                    <span className="font-mono-tech text-[10px] text-[var(--text-secondary)]">
                      {lang.count}
                    </span>
                    <div
                      className="w-full rounded-t-sm transition-all duration-500 group-hover:brightness-125"
                      style={{
                        height: `${heightPct}%`,
                        background:
                          idx === 0
                            ? 'linear-gradient(180deg, #38BDF8 0%, #377DFF 100%)'
                            : idx === 1
                              ? 'linear-gradient(180deg, #F59E0B 0%, #B45309 100%)'
                              : 'linear-gradient(180deg, #334155 0%, #1E293B 100%)',
                        boxShadow: idx === 0 ? '0 0 24px rgba(55,125,255,0.4)' : 'none',
                      }}
                    />
                    <span className="truncate w-full text-center font-mono-tech text-[10px] text-[var(--text-muted)]">
                      {lang.name}
                    </span>
                  </div>
                );
              })
            ) : (
              <p className="self-center font-mono-tech text-xs text-[var(--text-muted)]">
                {loading ? 'SYNCING PUBLIC GITHUB SIGNALS...' : 'Live GitHub rate limit reached. Visit github.com/emadcode directly.'}
              </p>
            )}
          </div>
        </div>

        <div className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)] lg:col-span-6">
          {(data?.topRepos ?? []).map((repo) => (
            <a
              key={repo.name}
              href={repo.htmlUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between gap-4 py-4 transition hover:bg-[var(--bg-elevated)]/40 hover:px-3"
            >
              <div className="min-w-0">
                <p className="font-mono-tech text-sm font-bold text-[#377DFF]">{repo.name}</p>
                <p className="truncate text-xs text-[var(--text-secondary)]">
                  {repo.description || 'Public GitHub repository'}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-3 font-mono-tech text-xs text-[var(--text-muted)]">
                {repo.language && <span>{repo.language}</span>}
                <span className="inline-flex items-center gap-1">
                  <Star className="h-3 w-3 text-[#F59E0B]" />
                  {repo.stars}
                </span>
                <span className="inline-flex items-center gap-1">
                  <GitBranch className="h-3 w-3" />
                  {repo.forks}
                </span>
              </div>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
