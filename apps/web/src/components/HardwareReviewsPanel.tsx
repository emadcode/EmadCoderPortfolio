import {
  CURATED_HARDWARE_REVIEW_CHANNELS,
  type HardwareReviewVideo,
} from '@emadcoder/shared/hardware';
import { ExternalLink, Play, Video } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiFetch, hasLiveBackend } from '../lib/api.js';

interface VideoApiPayload {
  ok: boolean;
  configured: boolean;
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
  noteEn?: string;
  noteAr?: string;
}

export interface HardwareReviewsPanelProps {
  query: string;
  isAr: boolean;
  compact?: boolean;
}

/**
 * Click-to-load hardware review videos & curated channel search links.
 * - Zero fabricated video IDs.
 * - Zero auto-loading YouTube iframes (uses youtube-nocookie.com only on explicit click).
 */
export function HardwareReviewsPanel({ query, isAr, compact = false }: HardwareReviewsPanelProps) {
  const [langFilter, setLangFilter] = useState<'all' | 'en' | 'ar'>('all');
  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [videos, setVideos] = useState<HardwareReviewVideo[]>([]);
  const [apiConfigured, setApiConfigured] = useState(false);
  const [note, setNote] = useState<string>('');

  const encoded = encodeURIComponent(`${query} review`);
  const curatedChannels = CURATED_HARDWARE_REVIEW_CHANNELS.filter(
    (ch) => langFilter === 'all' || ch.language === langFilter,
  );

  useEffect(() => {
    setActiveVideoId(null);
    if (!query.trim() || !hasLiveBackend()) {
      setVideos([]);
      setApiConfigured(false);
      setNote('');
      return;
    }

    let cancelled = false;
    setLoading(true);
    apiFetch<VideoApiPayload>(
      `/api/v1/hardware/videos?q=${encodeURIComponent(query)}&lang=${langFilter}`,
    )
      .then((res) => {
        if (cancelled) return;
        setApiConfigured(Boolean(res.configured));
        setVideos(Array.isArray(res.videos) ? res.videos : []);
        setNote(isAr ? res.noteAr ?? '' : res.noteEn ?? '');
      })
      .catch(() => {
        if (cancelled) return;
        setApiConfigured(false);
        setVideos([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [query, langFilter, isAr]);

  return (
    <div
      className={`space-y-3 rounded-xl border border-[var(--hairline-strong)] bg-[var(--bg-surface)] ${
        compact ? 'p-3.5' : 'p-4 sm:p-5'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Video className="h-4 w-4 text-[var(--accent-text)]" aria-hidden="true" />
          <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
            {isAr ? `مراجعات الفيديو: ${query}` : `Video Reviews: ${query}`}
          </h3>
        </div>

        <div className="flex items-center gap-1" role="group" aria-label={isAr ? 'لغة المراجعات' : 'Review language'}>
          {(['all', 'en', 'ar'] as const).map((code) => (
            <button
              key={code}
              type="button"
              aria-pressed={langFilter === code}
              onClick={() => setLangFilter(code)}
              className={`rounded-md border px-2 py-0.5 font-mono-tech text-[10px] font-medium transition ${
                langFilter === code
                  ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                  : 'border-[var(--hairline)] bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:border-[var(--accent)]'
              }`}
            >
              {code === 'all' ? (isAr ? 'الكل' : 'All') : code.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Live click-to-load YouTube API results (only when server YOUTUBE_API_KEY is configured) */}
      {loading && (
        <p className="font-mono-tech text-[11px] text-[var(--text-muted)]">
          {isAr ? 'جاري التحقق من نتائج YouTube API...' : 'Checking YouTube Data API v3...'}
        </p>
      )}

      {activeVideoId && (
        <div className="space-y-2">
          <div className="aspect-video w-full overflow-hidden rounded-lg border border-[var(--hairline-strong)] bg-black">
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${activeVideoId}?autoplay=1`}
              title={`${query} hardware review`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="h-full w-full"
            />
          </div>
          <button
            type="button"
            onClick={() => setActiveVideoId(null)}
            className="font-mono-tech text-[10px] text-[var(--text-muted)] underline-offset-4 hover:text-[var(--accent-text)] hover:underline"
          >
            {isAr ? 'إغلاق المشغل' : 'Close video player'}
          </button>
        </div>
      )}

      {!loading && videos.length > 0 && (
        <div className={`grid gap-3 ${compact ? 'sm:grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-3'}`}>
          {videos.map((v) => (
            <button
              key={v.videoId}
              type="button"
              onClick={() => setActiveVideoId(v.videoId)}
              className="group flex flex-col overflow-hidden rounded-lg border border-[var(--hairline)] bg-[var(--bg-primary)] text-start transition hover:border-[var(--accent)]"
            >
              <div className="relative aspect-video w-full overflow-hidden bg-black/80">
                <img
                  src={v.thumbnailUrl}
                  alt={v.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition group-hover:scale-105"
                />
                <span className="absolute inset-0 flex items-center justify-center bg-black/35">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--accent)] text-white shadow">
                    <Play className="ms-0.5 h-4 w-4 fill-current" aria-hidden="true" />
                  </span>
                </span>
              </div>
              <div className="space-y-1 p-2.5">
                <p className="line-clamp-2 text-xs font-semibold text-[var(--text-primary)]">{v.title}</p>
                <p className="font-mono-tech text-[10px] text-[var(--text-muted)]">{v.channelTitle}</p>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Honest Fallback / Curated Trusted Reviewers */}
      {!apiConfigured && (
        <p className="rounded-lg border border-[var(--hairline)] bg-[var(--bg-primary)] px-3 py-2 text-[11px] leading-relaxed text-[var(--text-secondary)]">
          {note ||
            (isAr
              ? 'البحث المباشر عبر YouTube Data API v3 غير مفعّل في هذه النسخة — إليك روابط بحث مباشرة داخل قنوات مراجعة هاردوير موثوقة بدون أي روابط مُختلقة أو إطارات تلقائية.'
              : 'Live YouTube Data API v3 search is not configured here — browse direct searches on trusted hardware review channels below. Zero video IDs are fabricated and no iframes auto-load.')}
        </p>
      )}

      <div className={`grid gap-2 ${compact ? 'sm:grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-3'}`}>
        {curatedChannels.map((ch) => (
          <a
            key={ch.id}
            href={ch.searchUrlTemplate.replace('{QUERY}', encoded)}
            target="_blank"
            rel="noreferrer"
            className="flex flex-col justify-between gap-1.5 rounded-lg border border-[var(--hairline)] bg-[var(--bg-primary)] p-3 transition hover:border-[var(--accent)]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-xs font-bold text-[var(--text-primary)]">{ch.name}</span>
              <span className="flex items-center gap-1 font-mono-tech text-[9px] uppercase text-[var(--accent-text)]">
                {ch.language}
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </span>
            </div>
            <p className="text-[11px] leading-snug text-[var(--text-muted)]">
              {isAr ? ch.focusAr : ch.focusEn}
            </p>
          </a>
        ))}
      </div>
    </div>
  );
}
