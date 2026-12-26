import { describe, expect, it } from 'vitest';
import {
  SOCIAL_REACH_PROFILES,
  computeSocialReachSummary,
  formatSocialCount,
  resolvePlatformMetric,
  type SocialPlatformConfig,
} from './socialReach.js';

const NOW = '2026-12-26T12:00:00.000Z';

function makeConfig(platform: SocialPlatformConfig['platform'], overrides: Partial<SocialPlatformConfig> = {}): SocialPlatformConfig {
  const base = SOCIAL_REACH_PROFILES.find((p) => p.platform === platform)!;
  return { ...base, ...overrides };
}

describe('socialReach aggregation engine', () => {
  it('sums exact counts across all five platforms with isPartial=false', () => {
    const metrics = [
      resolvePlatformMetric(makeConfig('github'), { ok: true, count: 42, precision: 'exact', verifiedAt: NOW }),
      resolvePlatformMetric(makeConfig('linkedin'), { ok: true, count: 310, precision: 'exact', verifiedAt: NOW }),
      resolvePlatformMetric(makeConfig('instagram'), { ok: true, count: 185, precision: 'exact', verifiedAt: NOW }),
      resolvePlatformMetric(makeConfig('facebook'), { ok: true, count: 90, precision: 'exact', verifiedAt: NOW }),
      resolvePlatformMetric(makeConfig('youtube'), { ok: true, count: 250, precision: 'exact', verifiedAt: NOW }),
    ];

    const summary = computeSocialReachSummary(metrics, NOW);
    expect(summary.totalCount).toBe(877);
    expect(summary.isPartial).toBe(false);
    expect(summary.hasRoundedValues).toBe(false);
    expect(summary.availableCount).toBe(5);
    expect(summary.unavailablePlatforms).toEqual([]);
    expect(formatSocialCount(summary.totalCount, 'exact')).toBe('877');
  });

  it('returns a partial total and lists unavailable platforms when counts are missing', () => {
    const metrics = [
      resolvePlatformMetric(makeConfig('github'), { ok: true, count: 15, precision: 'exact', verifiedAt: NOW }),
      resolvePlatformMetric(makeConfig('linkedin')),
      resolvePlatformMetric(makeConfig('instagram'), { ok: true, count: 120, precision: 'exact', verifiedAt: NOW }),
      resolvePlatformMetric(makeConfig('facebook')),
      resolvePlatformMetric(makeConfig('youtube')),
    ];

    const summary = computeSocialReachSummary(metrics, NOW);
    expect(summary.totalCount).toBe(135);
    expect(summary.isPartial).toBe(true);
    expect(summary.availableCount).toBe(2);
    expect(summary.unavailablePlatforms).toEqual(['linkedin', 'facebook', 'youtube']);
  });

  it('propagates rounded precision (e.g. YouTube >= 1,000 subscribers) into display formatting', () => {
    const metrics = [
      resolvePlatformMetric(makeConfig('github'), { ok: true, count: 25, precision: 'exact', verifiedAt: NOW }),
      resolvePlatformMetric(makeConfig('youtube'), { ok: true, count: 1200, precision: 'rounded', verifiedAt: NOW }),
      resolvePlatformMetric(makeConfig('linkedin')),
      resolvePlatformMetric(makeConfig('instagram')),
      resolvePlatformMetric(makeConfig('facebook')),
    ];

    const summary = computeSocialReachSummary(metrics, NOW);
    expect(summary.totalCount).toBe(1225);
    expect(summary.hasRoundedValues).toBe(true);
    expect(formatSocialCount(1200, 'rounded')).toBe('~1,200');
    expect(formatSocialCount(summary.totalCount, summary.hasRoundedValues ? 'rounded' : 'exact')).toBe('~1,225');
  });

  it('preserves the last verified count and timestamp during temporary provider failures', () => {
    const prevDate = '2026-12-20T09:00:00.000Z';
    const metric = resolvePlatformMetric(
      makeConfig('github'),
      { ok: false, error: 'HTTP 429 rate limited' },
      { count: 19, precision: 'exact', verifiedAt: prevDate },
    );

    expect(metric.count).toBe(19);
    expect(metric.source).toBe('cached_fallback');
    expect(metric.verifiedAt).toBe(prevDate);
    expect(metric.staleReason).toBe('HTTP 429 rate limited');
  });

  it('uses manually verified count and date when no live API attempt is present', () => {
    const metric = resolvePlatformMetric(
      makeConfig('linkedin', { manualCount: 412, manualPrecision: 'exact', manualVerifiedAt: '2026-12-26' }),
    );

    expect(metric.count).toBe(412);
    expect(metric.source).toBe('manual_verified');
    expect(metric.verifiedAt).toBe('2026-12-26');
  });

  it('returns totalCount=null when all five platforms are unavailable', () => {
    const summary = computeSocialReachSummary(
      SOCIAL_REACH_PROFILES.map((p) => resolvePlatformMetric(p)),
      NOW,
    );
    expect(summary.totalCount).toBeNull();
    expect(summary.isPartial).toBe(true);
    expect(summary.availableCount).toBe(0);
    expect(formatSocialCount(summary.totalCount)).toBe('N/A');
  });
});
