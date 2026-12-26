import type { EnvBindings } from '../types.js';

export interface GitHubSyncPayload {
  username: string;
  syncedAt: string;
  source: 'live' | 'cache' | 'fallback';
  profile: {
    name: string | null;
    bio: string | null;
    avatarUrl: string;
    publicRepos: number;
    followers: number;
    following: number;
    htmlUrl: string;
  } | null;
  repositories: Array<{
    name: string;
    description: string | null;
    language: string | null;
    stars: number;
    forks: number;
    htmlUrl: string;
    homepage: string | null;
    updatedAt: string;
    isFork: boolean;
  }>;
  languages: Array<{ name: string; count: number }>;
  recentEvents: Array<{
    id: string;
    type: string;
    repo: string;
    createdAt: string;
  }>;
  error?: string;
}

async function fetchWithRetry(url: string, headers: Record<string, string>, retries = 2): Promise<Response> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, { headers, signal: AbortSignal.timeout(8000), redirect: 'error' });
      if (res.status === 403 || res.status === 429) {
        // Rate limited; do not hammer
        return res;
      }
      if (res.ok || res.status === 404) {
        return res;
      }
      lastErr = new Error(`GitHub HTTP ${res.status}`);
    } catch (err) {
      lastErr = err;
    }
    if (attempt < retries) {
      await new Promise((r) => setTimeout(r, 250 * 2 ** attempt));
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error('GitHub fetch failed');
}

export async function getGitHubMonitorData(
  db: D1Database,
  env: EnvBindings,
  forceRefresh = false,
): Promise<GitHubSyncPayload> {
  const username = env.GITHUB_USERNAME || 'emadcode';
  const cacheKey = `github:${username}`;

  if (!forceRefresh) {
    const cached = await db
      .prepare('SELECT payload_json, expires_at FROM github_cache WHERE cache_key = ?')
      .bind(cacheKey)
      .first<{ payload_json: string; expires_at: string }>();

    if (cached && new Date(cached.expires_at).getTime() > Date.now()) {
      const parsed = JSON.parse(cached.payload_json) as GitHubSyncPayload;
      return { ...parsed, source: 'cache' };
    }
  }

  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'EmadCoderPortfolio/1.0',
  };
  if (env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${env.GITHUB_TOKEN}`;
  }

  try {
    const [userRes, reposRes, eventsRes] = await Promise.all([
      fetchWithRetry(`https://api.github.com/users/${encodeURIComponent(username)}`, headers),
      fetchWithRetry(
        `https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=50&sort=updated`,
        headers,
      ),
      fetchWithRetry(
        `https://api.github.com/users/${encodeURIComponent(username)}/events/public?per_page=15`,
        headers,
      ),
    ]);

    if (!userRes.ok || !reposRes.ok) {
      throw new Error(`GitHub API unavailable (${userRes.status}/${reposRes.status})`);
    }

    const userJson = (await userRes.json()) as Record<string, unknown>;
    const reposJson = (await reposRes.json()) as Array<Record<string, unknown>>;
    const eventsJson = eventsRes.ok ? ((await eventsRes.json()) as Array<Record<string, unknown>>) : [];

    const repositories = reposJson
      .filter((r) => !r.private)
      .map((r) => ({
        name: String(r.name ?? ''),
        description: r.description ? String(r.description) : null,
        language: r.language ? String(r.language) : null,
        stars: Number(r.stargazers_count ?? 0),
        forks: Number(r.forks_count ?? 0),
        htmlUrl: String(r.html_url ?? ''),
        homepage: r.homepage ? String(r.homepage) : null,
        updatedAt: String(r.updated_at ?? ''),
        isFork: Boolean(r.fork),
      }));

    const langMap = new Map<string, number>();
    for (const repo of repositories) {
      if (repo.language && !repo.isFork) {
        langMap.set(repo.language, (langMap.get(repo.language) ?? 0) + 1);
      }
    }
    const languages = Array.from(langMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);

    const recentEvents = eventsJson.slice(0, 12).map((ev) => ({
      id: String(ev.id ?? ''),
      type: String(ev.type ?? ''),
      repo: String((ev.repo as { name?: string } | undefined)?.name ?? ''),
      createdAt: String(ev.created_at ?? ''),
    }));

    const nowIso = new Date().toISOString();
    const expiresIso = new Date(Date.now() + 30 * 60 * 1000).toISOString();

    const payload: GitHubSyncPayload = {
      username,
      syncedAt: nowIso,
      source: 'live',
      profile: {
        name: userJson.name ? String(userJson.name) : null,
        bio: userJson.bio ? String(userJson.bio) : null,
        avatarUrl: String(userJson.avatar_url ?? ''),
        publicRepos: Number(userJson.public_repos ?? repositories.length),
        followers: Number(userJson.followers ?? 0),
        following: Number(userJson.following ?? 0),
        htmlUrl: String(userJson.html_url ?? `https://github.com/${username}`),
      },
      repositories,
      languages,
      recentEvents,
    };

    await db
      .prepare(
        `INSERT INTO github_cache (cache_key, payload_json, synced_at, expires_at)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(cache_key) DO UPDATE SET
           payload_json = excluded.payload_json,
           synced_at = excluded.synced_at,
           expires_at = excluded.expires_at`,
      )
      .bind(cacheKey, JSON.stringify(payload), nowIso, expiresIso)
      .run();

    return payload;
  } catch (err) {
    const stale = await db
      .prepare('SELECT payload_json FROM github_cache WHERE cache_key = ?')
      .bind(cacheKey)
      .first<{ payload_json: string }>();

    if (stale) {
      const parsed = JSON.parse(stale.payload_json) as GitHubSyncPayload;
      return {
        ...parsed,
        source: 'cache',
        error: err instanceof Error ? err.message : 'Live sync failed; serving cached data.',
      };
    }

    return {
      username,
      syncedAt: new Date().toISOString(),
      source: 'fallback',
      profile: null,
      repositories: [],
      languages: [],
      recentEvents: [],
      error: err instanceof Error ? err.message : 'GitHub sync unavailable.',
    };
  }
}
