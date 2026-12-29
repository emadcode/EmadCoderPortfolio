import {
  SOCIAL_REACH_PROFILES,
  VERIFIED_EDUCATION,
  VERIFIED_GAMING_LIBRARY,
  VERIFIED_PROFILE,
  VERIFIED_PROJECTS,
  VERIFIED_SERVICES,
  VERIFIED_SKILLS,
  VERIFIED_SOCIAL_LINKS,
  VERIFIED_TIMELINE,
  computeSocialReachSummary,
  resolvePlatformMetric,
  type SocialLastVerifiedEntry,
  type SocialReachSummary,
} from '@emadcoder/shared/core';
import type { PCComponentSpec } from '@emadcoder/shared/hardware';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
export const IS_STATIC_GH_PAGES =
  !API_BASE &&
  typeof window !== 'undefined' &&
  (window.location.hostname.endsWith('.github.io') ||
    (window.location.hostname === '127.0.0.1' && window.location.port === '4173') ||
    (window.location.hostname === 'localhost' && window.location.port === '4173'));

export function hasLiveBackend(): boolean {
  return !IS_STATIC_GH_PAGES;
}

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  if (IS_STATIC_GH_PAGES) {
    throw new Error('STATIC_PREVIEW_MODE');
  }
  const res = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    ...init,
    headers: {
      ...(init?.body && !(init.body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}),
      ...(init?.headers ?? {}),
    },
  });
  const data = (await res.json().catch(() => ({ ok: false, error: 'INVALID_JSON' }))) as T & {
    ok?: boolean;
    message?: string;
    error?: string;
  };
  if (!res.ok) {
    throw new Error(data.message || data.error || `HTTP ${res.status}`);
  }
  return data;
}

/** Only public read requests use a bounded timeout; writes/auth are unchanged. */
export async function publicRead<T>(path: string): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    return await apiFetch<T>(path, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export function localServicesData() {
  return {
    ok: true,
    services: VERIFIED_SERVICES.map((s) => ({
      slug: s.slug,
      title_en: s.titleEn,
      title_ar: s.titleAr,
      description_en: s.descriptionEn,
      description_ar: s.descriptionAr,
      category: s.category,
    })),
  };
}

export async function fetchProfileWithFallback() {
  try {
    return await publicRead<{ ok: boolean; profile: Record<string, unknown>; socialLinks: Array<Record<string, unknown>> }>(
      '/api/v1/profile',
    );
  } catch {
    return {
      ok: true,
      profile: {
        brand_name: VERIFIED_PROFILE.brandName,
        full_name_en: VERIFIED_PROFILE.fullNameEn,
        full_name_ar: VERIFIED_PROFILE.fullNameAr,
        tagline_primary_en: VERIFIED_PROFILE.taglinePrimaryEn,
        tagline_primary_ar: VERIFIED_PROFILE.taglinePrimaryAr,
        tagline_secondary_en: VERIFIED_PROFILE.taglineSecondaryEn,
        tagline_secondary_ar: VERIFIED_PROFILE.taglineSecondaryAr,
        headline_en: VERIFIED_PROFILE.headlineEn,
        headline_ar: VERIFIED_PROFILE.headlineAr,
        bio_en: VERIFIED_PROFILE.bioEn,
        bio_ar: VERIFIED_PROFILE.bioAr,
        location_en: VERIFIED_PROFILE.locationEn,
        location_ar: VERIFIED_PROFILE.locationAr,
        email: VERIFIED_PROFILE.email,
        hardware_years: VERIFIED_PROFILE.hardwareYears,
        programming_years: VERIFIED_PROFILE.programmingYears,
        age: VERIFIED_PROFILE.age,
        birth_date: VERIFIED_PROFILE.birthDate,
        cv_url: VERIFIED_PROFILE.cvUrl,
      },
      socialLinks: VERIFIED_SOCIAL_LINKS,
    };
  }
}

export async function fetchProjectsWithFallback() {
  try {
    return await publicRead<{ ok: boolean; projects: Array<Record<string, unknown>> }>('/api/v1/projects');
  } catch {
    return {
      ok: true,
      projects: VERIFIED_PROJECTS.map((p) => ({
        ...p,
        title_en: p.titleEn,
        title_ar: p.titleAr,
        summary_en: p.summaryEn,
        summary_ar: p.summaryAr,
        problem_en: p.problemEn,
        problem_ar: p.problemAr,
        solution_en: p.solutionEn,
        solution_ar: p.solutionAr,
        challenges_en: p.challengesEn,
        challenges_ar: p.challengesAr,
        results_en: p.resultsEn,
        results_ar: p.resultsAr,
        repo_url: p.repoUrl,
        live_url: p.liveUrl,
        project_status: p.projectStatus,
        architecture_mermaid: p.architectureMermaid,
        previewImage: p.previewImage,
      })),
    };
  }
}

export async function fetchSkillsWithFallback() {
  try {
    return await publicRead<{ ok: boolean; skills: Array<Record<string, unknown>> }>('/api/v1/skills');
  } catch {
    return {
      ok: true,
      skills: VERIFIED_SKILLS.map((s) => ({
        slug: s.slug,
        name_en: s.nameEn,
        name_ar: s.nameAr,
        category_slug: s.category,
        tier: s.tier,
      })),
    };
  }
}

export async function fetchServicesWithFallback() {
  if (!hasLiveBackend()) return localServicesData();
  try {
    return await publicRead<{ ok: boolean; services: Array<Record<string, unknown>> }>('/api/v1/services');
  } catch {
    return localServicesData();
  }
}

export async function fetchTimelineWithFallback() {
  try {
    return await publicRead<{ ok: boolean; events: Array<Record<string, unknown>> }>('/api/v1/timeline');
  } catch {
    return {
      ok: true,
      events: VERIFIED_TIMELINE.map((e) => ({
        slug: e.slug,
        stage_label: e.stageLabel,
        title_en: e.titleEn,
        title_ar: e.titleAr,
        description_en: e.descriptionEn,
        description_ar: e.descriptionAr,
        highlights_json: JSON.stringify({ en: e.highlightsEn, ar: e.highlightsAr }),
        related_tech_json: JSON.stringify(e.relatedTech),
        object_type: e.objectType,
      })),
    };
  }
}

export async function fetchEducationWithFallback() {
  try {
    return await publicRead<{
      ok: boolean;
      education: Array<Record<string, unknown>>;
      certificates: Array<Record<string, unknown>>;
    }>('/api/v1/education');
  } catch {
    return {
      ok: true,
      education: VERIFIED_EDUCATION.map((e) => ({
        id: e.id,
        institution_en: e.institutionEn,
        institution_ar: e.institutionAr,
        degree_en: e.degreeEn,
        degree_ar: e.degreeAr,
        verification_status: e.status,
        description_en: e.descriptionEn,
        description_ar: e.descriptionAr,
      })),
      certificates: [],
    };
  }
}

export async function fetchGamingWithFallback() {
  try {
    return await publicRead<{ ok: boolean; games: Array<Record<string, unknown>> }>('/api/v1/gaming');
  } catch {
    return {
      ok: true,
      games: VERIFIED_GAMING_LIBRARY.map((g) => ({
        slug: g.slug,
        title: g.title,
        platform: g.platform,
        genre: g.genre,
        releaseYear: g.releaseYear,
        taglineEn: g.taglineEn,
        taglineAr: g.taglineAr,
        description_en: g.descriptionEn,
        description_ar: g.descriptionAr,
        accent_color: g.accentColor,
        coverImage: g.coverImage,
        heroImage: g.heroImage,
      })),
    };
  }
}

export async function fetchPCComponentsWithFallback(): Promise<{ ok: boolean; components: PCComponentSpec[] }> {
  try {
    return await publicRead<{ ok: boolean; components: PCComponentSpec[] }>('/api/v1/pc-components');
  } catch {
    const { VERIFIED_PC_COMPONENTS } = await import('@emadcoder/shared/hardware');
    return { ok: true, components: VERIFIED_PC_COMPONENTS };
  }
}

const SOCIAL_LAST_VERIFIED_KEY = 'emadcoder-social-last-verified-v1';

export async function fetchSocialReachWithFallback(options?: {
  githubFollowers?: number | null;
  githubVerifiedAt?: string | null;
  githubFailed?: boolean;
}): Promise<SocialReachSummary> {
  if (hasLiveBackend()) {
    try {
      const res = await apiFetch<{ ok: boolean; socialReach: SocialReachSummary }>('/api/v1/social-reach');
      if (res.socialReach && Array.isArray(res.socialReach.platforms)) {
        return res.socialReach;
      }
    } catch {
      // Fall through to client-side fallback using last verified values
    }
  }

  let storedGithub: SocialLastVerifiedEntry | null = null;
  try {
    const raw = localStorage.getItem(SOCIAL_LAST_VERIFIED_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { github?: SocialLastVerifiedEntry };
      if (parsed.github && typeof parsed.github.count === 'number') {
        storedGithub = parsed.github;
      }
    }
  } catch {
    storedGithub = null;
  }

  if (
    !options?.githubFailed &&
    typeof options?.githubFollowers === 'number' &&
    Number.isFinite(options.githubFollowers)
  ) {
    storedGithub = {
      count: Math.floor(options.githubFollowers),
      precision: 'exact',
      verifiedAt: options.githubVerifiedAt || new Date().toISOString(),
    };
    try {
      localStorage.setItem(SOCIAL_LAST_VERIFIED_KEY, JSON.stringify({ github: storedGithub }));
    } catch {
      // Ignore storage quota errors
    }
  }

  const metrics = SOCIAL_REACH_PROFILES.map((profile) => {
    if (profile.platform === 'github') {
      if (options?.githubFailed) {
        return resolvePlatformMetric(
          profile,
          { ok: false, error: 'GitHub API temporarily unavailable' },
          storedGithub,
        );
      }
      if (typeof options?.githubFollowers === 'number' && Number.isFinite(options.githubFollowers)) {
        return resolvePlatformMetric(
          profile,
          {
            ok: true,
            count: options.githubFollowers,
            precision: 'exact',
            verifiedAt: options.githubVerifiedAt || new Date().toISOString(),
          },
          storedGithub,
        );
      }
    }
    return resolvePlatformMetric(profile);
  });

  return computeSocialReachSummary(metrics, new Date().toISOString());
}
