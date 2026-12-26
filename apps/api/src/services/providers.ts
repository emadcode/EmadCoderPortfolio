import {
  CURATED_HARDWARE_REVIEW_CHANNELS,
  type HardwareReviewVideo,
} from '@emadcoder/shared';
import type { EnvBindings } from '../types.js';

const FX_CACHE_KEY = 'market:fx:eur_egp:v1';
const FX_CACHE_TTL_SEC = 6 * 60 * 60; // 6 hours
const FX_ENDPOINT = 'https://open.er-api.com/v6/latest/EUR';
const YT_CACHE_TTL_SEC = 24 * 60 * 60; // 24 hours

export interface ReferenceFxRate {
  ok: boolean;
  base: 'EUR';
  target: 'EGP';
  rate: number | null;
  updatedAt: string | null;
  source: string;
  isReferenceOnly: true;
  message?: string;
}

export async function getEurToEgpReferenceRate(kv?: KVNamespace): Promise<ReferenceFxRate> {
  if (kv) {
    try {
      const cached = await kv.get(FX_CACHE_KEY);
      if (cached) {
        return JSON.parse(cached) as ReferenceFxRate;
      }
    } catch {
      // Cache miss is safe to ignore
    }
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(FX_ENDPOINT, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    }).finally(() => clearTimeout(timer));

    if (!res.ok) {
      return {
        ok: false,
        base: 'EUR',
        target: 'EGP',
        rate: null,
        updatedAt: null,
        source: 'ExchangeRate-API (open.er-api.com)',
        isReferenceOnly: true,
        message: `FX feed returned HTTP ${res.status}.`,
      };
    }

    const json = (await res.json()) as {
      result?: string;
      time_last_update_utc?: string;
      rates?: Record<string, number>;
    };
    const egp = json.rates?.EGP;
    if (json.result !== 'success' || typeof egp !== 'number' || !Number.isFinite(egp) || egp <= 0) {
      return {
        ok: false,
        base: 'EUR',
        target: 'EGP',
        rate: null,
        updatedAt: null,
        source: 'ExchangeRate-API (open.er-api.com)',
        isReferenceOnly: true,
        message: 'EUR/EGP rate unavailable in upstream response.',
      };
    }

    const payload: ReferenceFxRate = {
      ok: true,
      base: 'EUR',
      target: 'EGP',
      rate: Math.round(egp * 100) / 100,
      updatedAt: json.time_last_update_utc ?? new Date().toISOString(),
      source: 'ExchangeRate-API (open.er-api.com)',
      isReferenceOnly: true,
    };

    if (kv) {
      await kv.put(FX_CACHE_KEY, JSON.stringify(payload), { expirationTtl: FX_CACHE_TTL_SEC }).catch(() => {});
    }
    return payload;
  } catch {
    return {
      ok: false,
      base: 'EUR',
      target: 'EGP',
      rate: null,
      updatedAt: null,
      source: 'ExchangeRate-API (open.er-api.com)',
      isReferenceOnly: true,
      message: 'Reference FX endpoint unreachable; prices remain in native currency.',
    };
  }
}

export interface HardwareReviewVideosResponse {
  ok: true;
  configured: boolean;
  query: string;
  language: 'en' | 'ar' | 'all';
  videos: HardwareReviewVideo[];
  curatedLinks: Array<{
    id: string;
    name: string;
    language: 'en' | 'ar';
    focusEn: string;
    focusAr: string;
    searchUrl: string;
    channelUrl: string;
  }>;
  noteEn: string;
  noteAr: string;
}

export async function fetchHardwareReviewVideos(
  env: EnvBindings,
  rawQuery: string,
  lang: 'en' | 'ar' | 'all' = 'all',
): Promise<HardwareReviewVideosResponse> {
  const query = rawQuery.trim().slice(0, 120);
  const encodedQuery = encodeURIComponent(`${query} review`);
  const curatedLinks = CURATED_HARDWARE_REVIEW_CHANNELS.filter(
    (ch) => lang === 'all' || ch.language === lang,
  ).map((ch) => ({
    id: ch.id,
    name: ch.name,
    language: ch.language,
    focusEn: ch.focusEn,
    focusAr: ch.focusAr,
    searchUrl: ch.searchUrlTemplate.replace('{QUERY}', encodedQuery),
    channelUrl: ch.channelUrl,
  }));

  const apiKey = env.YOUTUBE_API_KEY?.trim();
  if (!apiKey || apiKey.length < 10) {
    return {
      ok: true,
      configured: false,
      query,
      language: lang,
      videos: [],
      curatedLinks,
      noteEn:
        'YouTube Data API v3 is not configured on this deployment (YOUTUBE_API_KEY). Use the curated reviewer search links below — zero video IDs are fabricated.',
      noteAr:
        'مفتاح YouTube Data API v3 غير مُفعّل حالياً (YOUTUBE_API_KEY). استخدم روابط البحث المباشرة لأشهر قنوات المراجعة أدناه دون اختلاق أي روابط.',
    };
  }

  const cacheKey = `yt:reviews:v1:${lang}:${query.toLowerCase()}`;
  if (env.CACHE_KV) {
    try {
      const cached = await env.CACHE_KV.get(cacheKey);
      if (cached) {
        return JSON.parse(cached) as HardwareReviewVideosResponse;
      }
    } catch {
      // Ignore cache error
    }
  }

  try {
    const url = new URL('https://www.googleapis.com/youtube/v3/search');
    url.searchParams.set('part', 'snippet');
    url.searchParams.set('type', 'video');
    url.searchParams.set('maxResults', '6');
    url.searchParams.set('safeSearch', 'strict');
    url.searchParams.set('q', `${query} hardware review`);
    if (lang === 'ar') url.searchParams.set('relevanceLanguage', 'ar');
    if (lang === 'en') url.searchParams.set('relevanceLanguage', 'en');
    url.searchParams.set('key', apiKey);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    const res = await fetch(url.toString(), { signal: controller.signal }).finally(() => clearTimeout(timer));

    if (!res.ok) {
      return {
        ok: true,
        configured: true,
        query,
        language: lang,
        videos: [],
        curatedLinks,
        noteEn: `YouTube API responded with HTTP ${res.status}. Showing curated reviewer search links instead.`,
        noteAr: `تعذر جلب النتائج من YouTube API (HTTP ${res.status}). تم عرض روابط البحث المباشرة بدلاً من ذلك.`,
      };
    }

    const data = (await res.json()) as {
      items?: Array<{
        id?: { videoId?: string };
        snippet?: {
          title?: string;
          channelTitle?: string;
          publishedAt?: string;
          thumbnails?: { medium?: { url?: string }; high?: { url?: string } };
        };
      }>;
    };

    const videos: HardwareReviewVideo[] = (data.items ?? [])
      .filter((item) => Boolean(item.id?.videoId && /^[a-zA-Z0-9_-]{8,15}$/.test(item.id.videoId)))
      .map((item) => {
        const videoId = item.id!.videoId!;
        return {
          videoId,
          title: item.snippet?.title ?? query,
          channelTitle: item.snippet?.channelTitle ?? 'YouTube',
          publishedAt: item.snippet?.publishedAt ?? '',
          thumbnailUrl:
            item.snippet?.thumbnails?.medium?.url ??
            item.snippet?.thumbnails?.high?.url ??
            `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`,
          url: `https://www.youtube.com/watch?v=${videoId}`,
        };
      });

    const payload: HardwareReviewVideosResponse = {
      ok: true,
      configured: true,
      query,
      language: lang,
      videos,
      curatedLinks,
      noteEn: 'Results loaded via official YouTube Data API v3. Videos load on click only.',
      noteAr: 'النتائج محمّلة عبر YouTube Data API v3 الرسمي. الفيديوهات لا تُحمّل إلا عند الضغط.',
    };

    if (env.CACHE_KV) {
      await env.CACHE_KV.put(cacheKey, JSON.stringify(payload), { expirationTtl: YT_CACHE_TTL_SEC }).catch(() => {});
    }
    return payload;
  } catch {
    return {
      ok: true,
      configured: true,
      query,
      language: lang,
      videos: [],
      curatedLinks,
      noteEn: 'YouTube API request timed out. Showing curated reviewer search links instead.',
      noteAr: 'انتهت مهلة الاتصال بـ YouTube API. تم عرض روابط البحث المباشرة بدلاً من ذلك.',
    };
  }
}
