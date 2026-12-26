import {
  SOCIAL_REACH_PROFILES,
  computeSocialReachSummary,
  resolvePlatformMetric,
  type SocialCountPrecision,
  type SocialLastVerifiedEntry,
  type SocialLiveAttempt,
  type SocialPlatformConfig,
  type SocialPlatformId,
  type SocialReachSummary,
} from '@emadcoder/shared';
import { z } from 'zod';
import type { EnvBindings } from '../types.js';

const CACHE_KEY = 'social-reach:v1';
const LAST_VERIFIED_KEY = 'social-reach:last-verified:v1';
const CACHE_TTL_SEC = 3600; // 1 hour cache so homepage visits never hit 5 providers per load
const LAST_VERIFIED_TTL_SEC = 60 * 60 * 24 * 30; // 30 days fallback window

const ManualOverrideSchema = z.object({
  count: z.number().int().nonnegative().max(1_000_000_000),
  precision: z.enum(['exact', 'rounded']).optional(),
  verifiedAt: z.string().min(4).max(40),
  profileUrl: z.string().url().optional(),
  handle: z.string().max(100).optional(),
});

const ManualMapSchema = z.object({
  instagram: ManualOverrideSchema.optional(),
  facebook: ManualOverrideSchema.optional(),
  youtube: ManualOverrideSchema.optional(),
  github: ManualOverrideSchema.optional(),
  linkedin: ManualOverrideSchema.optional(),
});

type LastVerifiedMap = Partial<Record<SocialPlatformId, SocialLastVerifiedEntry>>;

function parseManualOverrides(raw?: string) {
  if (!raw || !raw.trim()) return {};
  try {
    const parsed = JSON.parse(raw);
    const res = ManualMapSchema.safeParse(parsed);
    return res.success ? res.data : {};
  } catch {
    return {};
  }
}

async function fetchJsonSafe(
  url: string,
  headers: Record<string, string>,
  fetchImpl: typeof fetch,
): Promise<{ ok: boolean; status: number; data?: Record<string, unknown>; error?: string }> {
  try {
    const res = await fetchImpl(url, {
      headers,
      signal: AbortSignal.timeout(6000),
      redirect: 'error',
    });
    if (!res.ok) return { ok: false, status: res.status, error: `HTTP ${res.status}` };
    const data = (await res.json()) as Record<string, unknown>;
    return { ok: true, status: res.status, data };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      error: err instanceof Error ? err.message.slice(0, 80) : 'Network error',
    };
  }
}

async function fetchPlatformLive(
  platform: SocialPlatformId,
  env: EnvBindings,
  fetchImpl: typeof fetch,
): Promise<SocialLiveAttempt | null> {
  const nowIso = new Date().toISOString();

  if (platform === 'github') {
    const username = encodeURIComponent(env.GITHUB_USERNAME || 'emadcode');
    const headers: Record<string, string> = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'EmadCoderPortfolio/1.0',
    };
    if (env.GITHUB_TOKEN) headers.Authorization = `Bearer ${env.GITHUB_TOKEN}`;
    const res = await fetchJsonSafe(`https://api.github.com/users/${username}`, headers, fetchImpl);
    if (!res.ok || !res.data || typeof res.data.followers !== 'number') {
      return { ok: false, error: res.error || 'GitHub unavailable' };
    }
    return { ok: true, count: Math.floor(res.data.followers), precision: 'exact', verifiedAt: nowIso };
  }

  if (platform === 'youtube') {
    if (!env.YOUTUBE_API_KEY || !env.YOUTUBE_CHANNEL_ID) return null;
    const url = `https://www.googleapis.com/youtube/v3/channels?part=statistics&id=${encodeURIComponent(
      env.YOUTUBE_CHANNEL_ID,
    )}&key=${encodeURIComponent(env.YOUTUBE_API_KEY)}`;
    const res = await fetchJsonSafe(url, { Accept: 'application/json' }, fetchImpl);
    const items = (res.data?.items as Array<{ statistics?: Record<string, unknown> }> | undefined) ?? [];
    const stats = items[0]?.statistics;
    if (!res.ok || !stats || stats.hiddenSubscriberCount === true || stats.subscriberCount == null) {
      return { ok: false, error: res.error || 'YouTube unavailable' };
    }
    const count = Number(stats.subscriberCount);
    if (!Number.isFinite(count) || count < 0) return { ok: false, error: 'Invalid YouTube count' };
    // YouTube Data API v3 rounds subscriberCount to 3 significant digits once >= 1,000.
    const precision: SocialCountPrecision = count >= 1000 ? 'rounded' : 'exact';
    return { ok: true, count: Math.floor(count), precision, verifiedAt: nowIso };
  }

  if (platform === 'instagram') {
    if (!env.INSTAGRAM_ACCESS_TOKEN || !env.INSTAGRAM_USER_ID) return null;
    const url = `https://graph.facebook.com/v21.0/${encodeURIComponent(
      env.INSTAGRAM_USER_ID,
    )}?fields=followers_count&access_token=${encodeURIComponent(env.INSTAGRAM_ACCESS_TOKEN)}`;
    const res = await fetchJsonSafe(url, { Accept: 'application/json' }, fetchImpl);
    const count = Number(res.data?.followers_count);
    if (!res.ok || !Number.isFinite(count) || count < 0) {
      return { ok: false, error: res.error || 'Instagram unavailable' };
    }
    return { ok: true, count: Math.floor(count), precision: 'exact', verifiedAt: nowIso };
  }

  if (platform === 'facebook') {
    if (!env.FACEBOOK_ACCESS_TOKEN || !env.FACEBOOK_PAGE_ID) return null;
    const url = `https://graph.facebook.com/v21.0/${encodeURIComponent(
      env.FACEBOOK_PAGE_ID,
    )}?fields=followers_count&access_token=${encodeURIComponent(env.FACEBOOK_ACCESS_TOKEN)}`;
    const res = await fetchJsonSafe(url, { Accept: 'application/json' }, fetchImpl);
    const count = Number(res.data?.followers_count);
    if (!res.ok || !Number.isFinite(count) || count < 0) {
      return { ok: false, error: res.error || 'Facebook unavailable' };
    }
    return { ok: true, count: Math.floor(count), precision: 'exact', verifiedAt: nowIso };
  }

  if (platform === 'linkedin') {
    if (!env.LINKEDIN_ACCESS_TOKEN || !env.LINKEDIN_PERSON_URN) return null;
    const url = `https://api.linkedin.com/v2/networkSizes/${encodeURIComponent(
      env.LINKEDIN_PERSON_URN,
    )}?edgeType=COMPANY_FOLLOWED_BY_MEMBER`;
    const res = await fetchJsonSafe(
      url,
      {
        Accept: 'application/json',
        Authorization: `Bearer ${env.LINKEDIN_ACCESS_TOKEN}`,
      },
      fetchImpl,
    );
    const count = Number(res.data?.firstDegreeSize);
    if (!res.ok || !Number.isFinite(count) || count < 0) {
      return { ok: false, error: res.error || 'LinkedIn unavailable' };
    }
    return { ok: true, count: Math.floor(count), precision: 'exact', verifiedAt: nowIso };
  }

  return null;
}

export async function getSocialReachSummary(
  env: EnvBindings,
  fetchImpl: typeof fetch = fetch,
  forceRefresh = false,
): Promise<SocialReachSummary> {
  if (!forceRefresh && env.CACHE_KV) {
    try {
      const cached = await env.CACHE_KV.get(CACHE_KEY, 'json');
      if (cached && typeof cached === 'object' && 'platforms' in cached) {
        return cached as SocialReachSummary;
      }
    } catch {
      // Proceed to recompute if KV read fails
    }
  }

  let lastVerified: LastVerifiedMap = {};
  if (env.CACHE_KV) {
    try {
      const stored = await env.CACHE_KV.get(LAST_VERIFIED_KEY, 'json');
      if (stored && typeof stored === 'object') {
        lastVerified = stored as LastVerifiedMap;
      }
    } catch {
      lastVerified = {};
    }
  }

  const manualOverrides = parseManualOverrides(env.SOCIAL_REACH_MANUAL_JSON);

  const configs: SocialPlatformConfig[] = SOCIAL_REACH_PROFILES.map((base) => {
    const manual = manualOverrides[base.platform];
    const urlOverride =
      base.platform === 'youtube' && env.YOUTUBE_CHANNEL_URL
        ? env.YOUTUBE_CHANNEL_URL
        : base.platform === 'facebook' && env.FACEBOOK_PAGE_URL
          ? env.FACEBOOK_PAGE_URL
          : undefined;
    return {
      ...base,
      profileUrl: manual?.profileUrl ?? urlOverride ?? base.profileUrl,
      handle: manual?.handle ?? base.handle,
      manualCount: manual?.count ?? base.manualCount,
      manualPrecision: manual?.precision ?? base.manualPrecision,
      manualVerifiedAt: manual?.verifiedAt ?? base.manualVerifiedAt,
    };
  });

  const attempts = await Promise.all(
    configs.map((cfg) => fetchPlatformLive(cfg.platform, env, fetchImpl)),
  );

  const nextLastVerified: LastVerifiedMap = { ...lastVerified };
  const metrics = configs.map((cfg, idx) => {
    const attempt = attempts[idx];
    const metric = resolvePlatformMetric(cfg, attempt, lastVerified[cfg.platform] ?? null);
    if (metric.source === 'live_api' && metric.count !== null && metric.verifiedAt) {
      nextLastVerified[cfg.platform] = {
        count: metric.count,
        precision: metric.precision,
        verifiedAt: metric.verifiedAt,
      };
    }
    return metric;
  });

  const summary = computeSocialReachSummary(metrics, new Date().toISOString());

  if (env.CACHE_KV) {
    try {
      await Promise.all([
        env.CACHE_KV.put(CACHE_KEY, JSON.stringify(summary), { expirationTtl: CACHE_TTL_SEC }),
        env.CACHE_KV.put(LAST_VERIFIED_KEY, JSON.stringify(nextLastVerified), {
          expirationTtl: LAST_VERIFIED_TTL_SEC,
        }),
      ]);
    } catch {
      // Non-fatal cache write failure
    }
  }

  return summary;
}
