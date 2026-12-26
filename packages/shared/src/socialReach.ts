export type SocialPlatformId = 'instagram' | 'facebook' | 'youtube' | 'github' | 'linkedin';

export type SocialMetricSource = 'live_api' | 'manual_verified' | 'cached_fallback' | 'unavailable';

export type SocialCountPrecision = 'exact' | 'rounded';

export interface SocialPlatformConfig {
  platform: SocialPlatformId;
  nameEn: string;
  nameAr: string;
  unitEn: 'followers' | 'subscribers';
  unitAr: 'متابع' | 'مشترك';
  profileUrl: string | null;
  handle: string | null;
  /** Manually verified count when an official API is unavailable or not yet connected. */
  manualCount: number | null;
  manualPrecision?: SocialCountPrecision;
  /** ISO date string (YYYY-MM-DD or full ISO timestamp) when manualCount was verified. */
  manualVerifiedAt: string | null;
}

export interface SocialPlatformMetric {
  platform: SocialPlatformId;
  nameEn: string;
  nameAr: string;
  unitEn: 'followers' | 'subscribers';
  unitAr: 'متابع' | 'مشترك';
  profileUrl: string | null;
  handle: string | null;
  count: number | null;
  precision: SocialCountPrecision;
  source: SocialMetricSource;
  verifiedAt: string | null;
  staleReason?: string;
}

export interface SocialLiveAttempt {
  ok: boolean;
  count?: number;
  precision?: SocialCountPrecision;
  verifiedAt?: string;
  error?: string;
}

export interface SocialLastVerifiedEntry {
  count: number;
  precision: SocialCountPrecision;
  verifiedAt: string;
}

export interface SocialReachSummary {
  totalCount: number | null;
  isPartial: boolean;
  hasRoundedValues: boolean;
  availableCount: number;
  totalPlatforms: 5;
  unavailablePlatforms: SocialPlatformId[];
  platforms: SocialPlatformMetric[];
  syncedAt: string;
  disclaimerEn: string;
  disclaimerAr: string;
}

/**
 * Single configuration list for Emad's five social platforms.
 * Only verified URLs are populated; never invent URLs or follower counts.
 * To add a verified Facebook Page or YouTube channel URL or a manually verified count:
 * update the entry below (or pass SOCIAL_REACH_MANUAL_JSON on the Cloudflare Worker).
 */
export const SOCIAL_REACH_PROFILES: SocialPlatformConfig[] = [
  {
    platform: 'github',
    nameEn: 'GitHub',
    nameAr: 'GitHub',
    unitEn: 'followers',
    unitAr: 'متابع',
    profileUrl: 'https://github.com/emadcode',
    handle: '@emadcode',
    manualCount: null,
    manualVerifiedAt: null,
  },
  {
    platform: 'linkedin',
    nameEn: 'LinkedIn',
    nameAr: 'LinkedIn',
    unitEn: 'followers',
    unitAr: 'متابع',
    profileUrl: 'https://www.linkedin.com/in/emad-abdel-halim-',
    handle: 'Emad Abdel Halim',
    manualCount: null,
    manualVerifiedAt: null,
  },
  {
    platform: 'instagram',
    nameEn: 'Instagram',
    nameAr: 'Instagram',
    unitEn: 'followers',
    unitAr: 'متابع',
    profileUrl: 'https://www.instagram.com/emadabdelhailm1/',
    handle: '@emadabdelhailm1',
    manualCount: null,
    manualVerifiedAt: null,
  },
  {
    platform: 'facebook',
    nameEn: 'Facebook Page',
    nameAr: 'صفحة فيسبوك',
    unitEn: 'followers',
    unitAr: 'متابع',
    profileUrl: null,
    handle: null,
    manualCount: null,
    manualVerifiedAt: null,
  },
  {
    platform: 'youtube',
    nameEn: 'YouTube',
    nameAr: 'YouTube',
    unitEn: 'subscribers',
    unitAr: 'مشترك',
    profileUrl: null,
    handle: null,
    manualCount: null,
    manualVerifiedAt: null,
  },
];

export const SOCIAL_REACH_DISCLAIMER_EN =
  'Sum across platforms — a person following multiple accounts is counted on each platform.';
export const SOCIAL_REACH_DISCLAIMER_AR =
  'مجموع عبر المنصات — من يتابع أكثر من حساب يُحتسب في كل منصة.';

export function resolvePlatformMetric(
  profile: SocialPlatformConfig,
  liveAttempt?: SocialLiveAttempt | null,
  lastVerified?: SocialLastVerifiedEntry | null,
): SocialPlatformMetric {
  const base = {
    platform: profile.platform,
    nameEn: profile.nameEn,
    nameAr: profile.nameAr,
    unitEn: profile.unitEn,
    unitAr: profile.unitAr,
    profileUrl: profile.profileUrl,
    handle: profile.handle,
  };

  if (
    liveAttempt &&
    liveAttempt.ok &&
    typeof liveAttempt.count === 'number' &&
    Number.isFinite(liveAttempt.count) &&
    liveAttempt.count >= 0
  ) {
    return {
      ...base,
      count: Math.floor(liveAttempt.count),
      precision: liveAttempt.precision ?? 'exact',
      source: 'live_api',
      verifiedAt: liveAttempt.verifiedAt ?? new Date().toISOString(),
    };
  }

  if (
    liveAttempt &&
    !liveAttempt.ok &&
    lastVerified &&
    typeof lastVerified.count === 'number' &&
    Number.isFinite(lastVerified.count) &&
    lastVerified.count >= 0
  ) {
    return {
      ...base,
      count: Math.floor(lastVerified.count),
      precision: lastVerified.precision,
      source: 'cached_fallback',
      verifiedAt: lastVerified.verifiedAt,
      staleReason: liveAttempt.error || 'Provider temporarily unavailable',
    };
  }

  if (
    typeof profile.manualCount === 'number' &&
    Number.isFinite(profile.manualCount) &&
    profile.manualCount >= 0
  ) {
    return {
      ...base,
      count: Math.floor(profile.manualCount),
      precision: profile.manualPrecision ?? 'exact',
      source: 'manual_verified',
      verifiedAt: profile.manualVerifiedAt,
    };
  }

  return {
    ...base,
    count: null,
    precision: 'exact',
    source: 'unavailable',
    verifiedAt: null,
  };
}

export function computeSocialReachSummary(
  platforms: SocialPlatformMetric[],
  syncedAt: string = new Date().toISOString(),
): SocialReachSummary {
  const available = platforms.filter(
    (p): p is SocialPlatformMetric & { count: number } =>
      typeof p.count === 'number' && Number.isFinite(p.count) && p.count >= 0,
  );
  const unavailablePlatforms = platforms
    .filter((p) => p.count === null || !Number.isFinite(p.count))
    .map((p) => p.platform);

  const totalCount =
    available.length > 0 ? available.reduce((sum, p) => sum + Math.floor(p.count), 0) : null;
  const hasRoundedValues = available.some((p) => p.precision === 'rounded');

  return {
    totalCount,
    isPartial: unavailablePlatforms.length > 0,
    hasRoundedValues,
    availableCount: available.length,
    totalPlatforms: 5,
    unavailablePlatforms,
    platforms,
    syncedAt,
    disclaimerEn: SOCIAL_REACH_DISCLAIMER_EN,
    disclaimerAr: SOCIAL_REACH_DISCLAIMER_AR,
  };
}

export function formatSocialCount(
  count: number | null,
  precision: SocialCountPrecision = 'exact',
  locale: string = 'en-US',
): string {
  if (count === null || !Number.isFinite(count)) return 'N/A';
  const formatted = Math.floor(count).toLocaleString(locale);
  return precision === 'rounded' ? `~${formatted}` : formatted;
}
