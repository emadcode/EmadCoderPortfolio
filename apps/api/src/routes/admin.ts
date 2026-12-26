import {
  getHardwareSyncOverview,
  recordVerifiedAmazonPrice,
  runAmazonEgyptPriceSync,
} from '../services/amazonPricing.js';
import {
  AdminGamingUpsertSchema,
  AdminInboxStatusSchema,
  AdminLoginSchema,
  AdminServiceUpsertSchema,
  AdminSettingsUpdateSchema,
  EcoKnowledgeEntrySchema,
  EcoSettingsSchema,
  EcoVoiceStudioSchema,
  EducationUpsertSchema,
  ProfileUpdateSchema,
  ProjectUpsertSchema,
  SkillUpsertSchema,
  SocialLinkUpsertSchema,
  TimelineUpsertSchema,
} from '@emadcoder/shared';
import {
  getDailyUsage,
  getVoiceStudioConfig,
  listElevenLabsVoices,
  streamElevenLabsTTS,
  testElevenLabsConnection,
} from '../services/elevenlabs.js';
import { testGeminiLiveConnection } from '../services/geminiLive.js';
import { Hono, type MiddlewareHandler } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import {
  checkRateLimit,
  getClientIp,
  hashIp,
  randomTokenHex,
  sha256Hex,
  timingSafeEqual,
  validateRetailerUrl,
  verifyPassword,
} from '../security.js';
import { getGitHubMonitorData } from '../services/github.js';
import type { AppVariables, EnvBindings } from '../types.js';

export const adminRoutes = new Hono<{ Bindings: EnvBindings; Variables: AppVariables }>();

const SESSION_COOKIE = 'emad_admin_session';

async function logAudit(
  db: D1Database,
  actorEmail: string,
  action: string,
  targetType: string,
  targetId = '',
  details: Record<string, unknown> = {},
  ipHash = '',
) {
  await db
    .prepare(
      'INSERT INTO audit_logs (id, actor_email, action, target_type, target_id, details_json, ip_hash) VALUES (?, ?, ?, ?, ?, ?, ?)',
    )
    .bind(`aud-${randomTokenHex(8)}`, actorEmail, action, targetType, targetId, JSON.stringify(details), ipHash)
    .run();
}

const requireAdmin: MiddlewareHandler<{ Bindings: EnvBindings; Variables: AppVariables }> = async (c, next) => {
  const token = getCookie(c, SESSION_COOKIE);
  if (!token) {
    return c.json({ ok: false, error: 'UNAUTHORIZED', message: 'Authentication required.' }, 401);
  }
  const tokenHash = await sha256Hex(token);
  const session = await c.env.DB.prepare(
    `SELECT s.id as session_id, s.csrf_token, s.expires_at, u.id as user_id, u.email, u.display_name, u.role, u.is_active
     FROM admin_sessions s
     JOIN admin_users u ON u.id = s.user_id
     WHERE s.token_hash = ?`,
  )
    .bind(tokenHash)
    .first<{
      session_id: string;
      csrf_token: string;
      expires_at: string;
      user_id: string;
      email: string;
      display_name: string;
      role: string;
      is_active: number;
    }>();

  if (!session || !session.is_active || new Date(session.expires_at).getTime() <= Date.now()) {
    return c.json({ ok: false, error: 'UNAUTHORIZED', message: 'Invalid or expired session.' }, 401);
  }

  if (!['owner', 'admin'].includes(session.role)) {
    return c.json({ ok: false, error: 'FORBIDDEN', message: 'Insufficient permissions.' }, 403);
  }

  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(c.req.method)) {
    const csrfHeader = c.req.header('X-CSRF-Token') || '';
    if (!csrfHeader || !timingSafeEqual(csrfHeader, session.csrf_token)) {
      return c.json({ ok: false, error: 'CSRF_INVALID', message: 'Invalid CSRF token.' }, 403);
    }
  }

  c.set('adminUser', {
    id: session.user_id,
    email: session.email,
    displayName: session.display_name,
    role: session.role,
    csrfToken: session.csrf_token,
  });

  await next();
};

adminRoutes.post('/login', async (c) => {
  const ip = getClientIp(c);
  const ipHash = await hashIp(ip);
  const rl = await checkRateLimit(c.env.CACHE_KV, `rl:login:${ipHash}`, 8, 300);
  if (!rl.allowed) {
    return c.json({ ok: false, error: 'RATE_LIMITED', message: 'Too many login attempts.' }, 429);
  }

  const body = await c.req.json().catch(() => null);
  const parsed = AdminLoginSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ ok: false, error: 'VALIDATION_ERROR', issues: parsed.error.issues }, 400);
  }

  // Per-account brute-force lockout alongside per-IP rate limiting
  const acctHash = (await sha256Hex(`acct:${parsed.data.email.toLowerCase()}`)).slice(0, 16);
  const acctRl = await checkRateLimit(c.env.CACHE_KV, `rl:login:acct:${acctHash}`, 6, 600);
  if (!acctRl.allowed) {
    return c.json({ ok: false, error: 'ACCOUNT_LOCKED', message: 'Too many attempts for this account. Try again later.' }, 429);
  }

  const user = await c.env.DB.prepare(
    'SELECT id, email, password_hash, display_name, role, is_active FROM admin_users WHERE LOWER(email) = LOWER(?)',
  )
    .bind(parsed.data.email)
    .first<{
      id: string;
      email: string;
      password_hash: string;
      display_name: string;
      role: string;
      is_active: number;
    }>();

  if (!user || !user.is_active || !(await verifyPassword(parsed.data.password, user.password_hash))) {
    await logAudit(c.env.DB, parsed.data.email, 'login_failed', 'auth', '', {}, ipHash);
    return c.json({ ok: false, error: 'INVALID_CREDENTIALS', message: 'Invalid email or password.' }, 401);
  }

  // Prune expired sessions opportunistically
  await c.env.DB.prepare("DELETE FROM admin_sessions WHERE expires_at <= datetime('now')").run().catch(() => {});

  const rawToken = randomTokenHex(32);
  const tokenHash = await sha256Hex(rawToken);
  const csrfToken = randomTokenHex(24);
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

  await c.env.DB.prepare(
    'INSERT INTO admin_sessions (id, user_id, token_hash, csrf_token, ip_address, user_agent, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
  )
    .bind(
      `sess-${randomTokenHex(8)}`,
      user.id,
      tokenHash,
      csrfToken,
      ipHash,
      (c.req.header('User-Agent') || '').slice(0, 200),
      expiresAt,
    )
    .run();

  await c.env.DB.prepare("UPDATE admin_users SET last_login_at = datetime('now') WHERE id = ?")
    .bind(user.id)
    .run();

  await logAudit(c.env.DB, user.email, 'login_success', 'auth', user.id, {}, ipHash);

  const isProd = c.env.ENVIRONMENT === 'production' || c.env.ENVIRONMENT === 'staging';
  setCookie(c, SESSION_COOKIE, rawToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: 'Lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60,
  });

  return c.json({
    ok: true,
    user: { id: user.id, email: user.email, displayName: user.display_name, role: user.role },
    csrfToken,
  });
});

adminRoutes.post('/logout', requireAdmin, async (c) => {
  const token = getCookie(c, SESSION_COOKIE);
  if (token) {
    const tokenHash = await sha256Hex(token);
    await c.env.DB.prepare('DELETE FROM admin_sessions WHERE token_hash = ?').bind(tokenHash).run();
  }
  deleteCookie(c, SESSION_COOKIE, { path: '/' });
  const admin = c.get('adminUser')!;
  await logAudit(c.env.DB, admin.email, 'logout', 'auth', admin.id);
  return c.json({ ok: true });
});

adminRoutes.get('/me', requireAdmin, async (c) => {
  return c.json({ ok: true, user: c.get('adminUser') });
});

adminRoutes.get('/overview', requireAdmin, async (c) => {
  const [visitors, projectViews, contacts, serviceReqs, pcBuilds, mediaCount, ghCache] = await Promise.all([
    c.env.DB.prepare("SELECT COUNT(*) as c FROM analytics_events WHERE event_type = 'page_view'").first<{ c: number }>(),
    c.env.DB.prepare('SELECT SUM(views_count) as c FROM projects').first<{ c: number }>(),
    c.env.DB.prepare('SELECT COUNT(*) as c FROM contact_messages').first<{ c: number }>(),
    c.env.DB.prepare('SELECT COUNT(*) as c FROM service_requests').first<{ c: number }>(),
    c.env.DB.prepare('SELECT COUNT(*) as c FROM pc_configurations').first<{ c: number }>(),
    c.env.DB.prepare('SELECT COALESCE(SUM(size_bytes), 0) as total FROM media_assets').first<{ total: number }>(),
    c.env.DB.prepare('SELECT synced_at FROM github_cache LIMIT 1').first<{ synced_at: string }>(),
  ]);

  const popularSections = await c.env.DB.prepare(
    'SELECT path, COUNT(*) as hits FROM analytics_events GROUP BY path ORDER BY hits DESC LIMIT 8',
  ).all();

  return c.json({
    ok: true,
    metrics: {
      visitors: visitors?.c ?? 0,
      projectViews: projectViews?.c ?? 0,
      contactMessages: contacts?.c ?? 0,
      serviceRequests: serviceReqs?.c ?? 0,
      pcBuilds: pcBuilds?.c ?? 0,
      storageBytes: mediaCount?.total ?? 0,
      githubLastSyncedAt: ghCache?.synced_at ?? null,
    },
    popularSections: popularSections.results ?? [],
  });
});

async function syncPublicKnowledgeToEco(db: D1Database) {
  try {
    const [profile, skillsRows, eduRows, timelineRows] = await Promise.all([
      db.prepare('SELECT full_name_en, full_name_ar, headline_en, headline_ar, bio_en, bio_ar, hardware_years, programming_years, age FROM profile WHERE id = ?').bind('owner').first<Record<string, unknown>>(),
      db.prepare("SELECT name_en, name_ar, category_slug FROM skills WHERE status = 'published' ORDER BY display_order ASC").all<Record<string, unknown>>(),
      db.prepare("SELECT institution_en, institution_ar, degree_en, degree_ar, verification_status FROM education WHERE status = 'published' ORDER BY display_order ASC").all<Record<string, unknown>>(),
      db.prepare("SELECT stage_label, title_en, title_ar FROM timeline_events WHERE status = 'published' ORDER BY display_order ASC").all<Record<string, unknown>>(),
    ]);

    if (profile) {
      const idEn = `${profile.full_name_en} (EMAD CODER) — ${profile.headline_en}. ${profile.hardware_years} yrs hardware, ${profile.programming_years} yrs programming. ${profile.bio_en}`;
      const idAr = `${profile.full_name_ar} (EMAD CODER) — ${profile.headline_ar}. ${profile.hardware_years} سنوات هاردوير، ${profile.programming_years} سنوات برمجة. ${profile.bio_ar}`;
      await db
        .prepare(
          `INSERT INTO ai_knowledge_base (id, topic, language, content_en, content_ar, is_active)
           VALUES ('kb-identity', 'identity', 'both', ?, ?, 1)
           ON CONFLICT(id) DO UPDATE SET content_en = excluded.content_en, content_ar = excluded.content_ar, is_active = 1`,
        )
        .bind(idEn.slice(0, 3800), idAr.slice(0, 3800))
        .run();
    }

    const skills = skillsRows.results ?? [];
    if (skills.length > 0) {
      const enList = skills.map((s) => `${s.name_en} (${s.category_slug})`).join(', ');
      const arList = skills.map((s) => `${s.name_ar}`).join('، ');
      await db
        .prepare(
          `INSERT INTO ai_knowledge_base (id, topic, language, content_en, content_ar, is_active)
           VALUES ('kb-skills', 'skills', 'both', ?, ?, 1)
           ON CONFLICT(id) DO UPDATE SET content_en = excluded.content_en, content_ar = excluded.content_ar, is_active = 1`,
        )
        .bind(`Verified skills: ${enList}`.slice(0, 3800), `المهارات المؤكدة: ${arList}`.slice(0, 3800))
        .run();
    }

    const edu = eduRows.results ?? [];
    if (edu.length > 0) {
      const enEdu = edu.map((e) => `${e.degree_en} — ${e.institution_en} (${e.verification_status})`).join('; ');
      const arEdu = edu.map((e) => `${e.degree_ar} — ${e.institution_ar} (${e.verification_status})`).join('؛ ');
      await db
        .prepare(
          `INSERT INTO ai_knowledge_base (id, topic, language, content_en, content_ar, is_active)
           VALUES ('kb-education', 'education', 'both', ?, ?, 1)
           ON CONFLICT(id) DO UPDATE SET content_en = excluded.content_en, content_ar = excluded.content_ar, is_active = 1`,
        )
        .bind(`Education: ${enEdu}`.slice(0, 3800), `التعليم: ${arEdu}`.slice(0, 3800))
        .run();
    }

    const tl = timelineRows.results ?? [];
    if (tl.length > 0) {
      const enTl = tl.map((t) => `${t.stage_label}: ${t.title_en}`).join(' → ');
      const arTl = tl.map((t) => `${t.stage_label}: ${t.title_ar}`).join(' ← ');
      await db
        .prepare(
          `INSERT INTO ai_knowledge_base (id, topic, language, content_en, content_ar, is_active)
           VALUES ('kb-journey', 'journey', 'both', ?, ?, 1)
           ON CONFLICT(id) DO UPDATE SET content_en = excluded.content_en, content_ar = excluded.content_ar, is_active = 1`,
        )
        .bind(`Career progression: ${enTl}`.slice(0, 3800), `المسار المهني: ${arTl}`.slice(0, 3800))
        .run();
    }
  } catch {
    // Non-fatal sync helper
  }
}

adminRoutes.get('/profile', requireAdmin, async (c) => {
  const [profile, socialLinks, skills, education, timeline] = await Promise.all([
    c.env.DB.prepare('SELECT * FROM profile WHERE id = ?').bind('owner').first(),
    c.env.DB.prepare('SELECT * FROM social_links ORDER BY display_order ASC').all(),
    c.env.DB.prepare('SELECT * FROM skills ORDER BY category_slug ASC, display_order ASC').all(),
    c.env.DB.prepare('SELECT * FROM education ORDER BY display_order ASC').all(),
    c.env.DB.prepare('SELECT * FROM timeline_events ORDER BY display_order ASC').all(),
  ]);
  return c.json({
    ok: true,
    profile,
    socialLinks: socialLinks.results ?? [],
    skills: skills.results ?? [],
    education: education.results ?? [],
    timeline: timeline.results ?? [],
  });
});

adminRoutes.put('/profile', requireAdmin, async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = ProfileUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ ok: false, error: 'VALIDATION_ERROR', issues: parsed.error.issues }, 400);
  }
  const d = parsed.data;
  try {
    await c.env.DB.prepare(
      `UPDATE profile SET
        brand_name = ?, full_name_en = ?, full_name_ar = ?,
        tagline_primary_en = ?, tagline_primary_ar = ?,
        tagline_secondary_en = ?, tagline_secondary_ar = ?,
        headline_en = ?, headline_ar = ?,
        bio_en = ?, bio_ar = ?,
        location_en = ?, location_ar = ?,
        email = ?, hardware_years = ?, programming_years = ?, age = ?,
        birth_date = ?, avatar_url = ?, cv_url = ?, updated_at = datetime('now')
       WHERE id = 'owner'`,
    )
      .bind(
        d.brandName,
        d.fullNameEn,
        d.fullNameAr,
        d.taglinePrimaryEn,
        d.taglinePrimaryAr,
        d.taglineSecondaryEn,
        d.taglineSecondaryAr,
        d.headlineEn,
        d.headlineAr,
        d.bioEn,
        d.bioAr,
        d.locationEn,
        d.locationAr,
        d.email,
        d.hardwareYears,
        d.programmingYears,
        d.age,
        d.birthDate || '',
        d.avatarUrl,
        d.cvUrl,
      )
      .run();
  } catch {
    await c.env.DB.prepare(
      `UPDATE profile SET
        brand_name = ?, full_name_en = ?, full_name_ar = ?,
        tagline_primary_en = ?, tagline_primary_ar = ?,
        tagline_secondary_en = ?, tagline_secondary_ar = ?,
        headline_en = ?, headline_ar = ?,
        bio_en = ?, bio_ar = ?,
        location_en = ?, location_ar = ?,
        email = ?, hardware_years = ?, programming_years = ?, age = ?,
        avatar_url = ?, cv_url = ?, updated_at = datetime('now')
       WHERE id = 'owner'`,
    )
      .bind(
        d.brandName,
        d.fullNameEn,
        d.fullNameAr,
        d.taglinePrimaryEn,
        d.taglinePrimaryAr,
        d.taglineSecondaryEn,
        d.taglineSecondaryAr,
        d.headlineEn,
        d.headlineAr,
        d.bioEn,
        d.bioAr,
        d.locationEn,
        d.locationAr,
        d.email,
        d.hardwareYears,
        d.programmingYears,
        d.age,
        d.avatarUrl,
        d.cvUrl,
      )
      .run();
  }
  await syncPublicKnowledgeToEco(c.env.DB);
  await logAudit(c.env.DB, c.get('adminUser')!.email, 'update_profile', 'profile', 'owner');
  return c.json({ ok: true });
});

adminRoutes.get('/projects', requireAdmin, async (c) => {
  const rows = await c.env.DB.prepare('SELECT * FROM projects ORDER BY display_order ASC').all();
  return c.json({ ok: true, projects: rows.results ?? [] });
});

adminRoutes.post('/projects', requireAdmin, async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = ProjectUpsertSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ ok: false, error: 'VALIDATION_ERROR', issues: parsed.error.issues }, 400);
  }
  const p = parsed.data;
  const id = `proj-${p.slug}`;
  await c.env.DB.prepare(
    `INSERT INTO projects (
      id, slug, title_en, title_ar, summary_en, summary_ar,
      problem_en, problem_ar, solution_en, solution_ar,
      challenges_en, challenges_ar, results_en, results_ar,
      technologies_json, architecture_mermaid, project_status, visibility,
      repo_url, live_url, featured, status, display_order
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(slug) DO UPDATE SET
      title_en = excluded.title_en, title_ar = excluded.title_ar,
      summary_en = excluded.summary_en, summary_ar = excluded.summary_ar,
      problem_en = excluded.problem_en, problem_ar = excluded.problem_ar,
      solution_en = excluded.solution_en, solution_ar = excluded.solution_ar,
      challenges_en = excluded.challenges_en, challenges_ar = excluded.challenges_ar,
      results_en = excluded.results_en, results_ar = excluded.results_ar,
      technologies_json = excluded.technologies_json, architecture_mermaid = excluded.architecture_mermaid,
      project_status = excluded.project_status, visibility = excluded.visibility,
      repo_url = excluded.repo_url, live_url = excluded.live_url,
      featured = excluded.featured, status = excluded.status,
      display_order = excluded.display_order, updated_at = datetime('now')`,
  )
    .bind(
      id,
      p.slug,
      p.titleEn,
      p.titleAr,
      p.summaryEn,
      p.summaryAr,
      p.problemEn,
      p.problemAr,
      p.solutionEn,
      p.solutionAr,
      p.challengesEn,
      p.challengesAr,
      p.resultsEn,
      p.resultsAr,
      JSON.stringify(p.technologies),
      p.architectureMermaid,
      p.projectStatus,
      p.visibility,
      p.repoUrl,
      p.liveUrl,
      p.featured ? 1 : 0,
      p.status,
      p.displayOrder,
    )
    .run();
  await logAudit(c.env.DB, c.get('adminUser')!.email, 'upsert_project', 'project', p.slug);
  return c.json({ ok: true, id }, 201);
});

adminRoutes.delete('/projects/:slug', requireAdmin, async (c) => {
  const slug = c.req.param('slug');
  await c.env.DB.prepare('DELETE FROM projects WHERE slug = ?').bind(slug).run();
  await logAudit(c.env.DB, c.get('adminUser')!.email, 'delete_project', 'project', slug);
  return c.json({ ok: true });
});

adminRoutes.get('/hardware', requireAdmin, async (c) => {
  const rows = await c.env.DB.prepare(
    'SELECT * FROM pc_components ORDER BY category ASC, display_order ASC',
  ).all<Record<string, unknown>>();
  const components = (rows.results ?? []).map((row) => {
    const rawSpecs = JSON.parse(String(row.specs_json || '{}')) as Record<string, unknown>;
    const { estimatedPriceEgp, priceType, priceUpdatedNote, image, ...specs } = rawSpecs;
    return {
      id: String(row.id),
      category: String(row.category),
      name: String(row.name),
      brand: String(row.brand),
      descriptionEn: String(row.description_en),
      descriptionAr: String(row.description_ar),
      status: String(row.status),
      estimatedPriceEgp: typeof estimatedPriceEgp === 'number' ? estimatedPriceEgp : undefined,
      priceType: priceType === 'live_egp' || priceType === 'estimated_egp' ? priceType : 'estimated_egp',
      priceUpdatedNote: typeof priceUpdatedNote === 'string' ? priceUpdatedNote : undefined,
      image: typeof image === 'string' ? image : undefined,
      specs,
    };
  });
  return c.json({ ok: true, components });
});

adminRoutes.post('/hardware', requireAdmin, async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as {
    id?: string;
    category?: string;
    name?: string;
    brand?: string;
    descriptionEn?: string;
    descriptionAr?: string;
    estimatedPriceEgp?: number;
    priceType?: 'estimated_egp' | 'live_egp';
    priceUpdatedNote?: string;
    image?: string;
    specs?: Record<string, unknown>;
    status?: 'published' | 'draft';
    displayOrder?: number;
  };
  const validCategories = new Set([
    'cpu', 'motherboard', 'gpu', 'ram', 'storage', 'hdd', 'psu', 'case', 'cooling', 'fans', 'accessory',
  ]);
  if (
    !body.id ||
    !/^[a-z0-9_-]{2,64}$/i.test(body.id) ||
    !body.category ||
    !validCategories.has(body.category) ||
    !body.name ||
    !body.brand
  ) {
    return c.json(
      { ok: false, error: 'VALIDATION_ERROR', message: 'Valid id, category, name, and brand are required.' },
      400,
    );
  }
  const rawImage = typeof body.image === 'string' ? body.image.trim().slice(0, 260) : '';
  if (rawImage && !/^https:\/\/[^\s]+$/i.test(rawImage) && !rawImage.startsWith('images/')) {
    return c.json({ ok: false, error: 'VALIDATION_ERROR', message: 'Image must be an https:// URL or relative images/ path.' }, 400);
  }
  const mergedSpecs: Record<string, unknown> = {
    ...(body.specs ?? {}),
    ...(typeof body.estimatedPriceEgp === 'number' && Number.isFinite(body.estimatedPriceEgp)
      ? { estimatedPriceEgp: Math.max(0, Math.round(body.estimatedPriceEgp)) }
      : {}),
    priceType: body.priceType === 'live_egp' ? 'live_egp' : 'estimated_egp',
    ...(body.priceUpdatedNote ? { priceUpdatedNote: body.priceUpdatedNote.slice(0, 160) } : {}),
    ...(rawImage ? { image: rawImage } : {}),
  };
  const specsJson = JSON.stringify(mergedSpecs);
  if (specsJson.length > 8192) {
    return c.json({ ok: false, error: 'VALIDATION_ERROR', message: 'specs payload exceeds 8KB limit.' }, 400);
  }

  await c.env.DB.prepare(
    `INSERT INTO pc_components (id, category, name, brand, description_en, description_ar, specs_json, status, display_order)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       category = excluded.category,
       name = excluded.name,
       brand = excluded.brand,
       description_en = excluded.description_en,
       description_ar = excluded.description_ar,
       specs_json = excluded.specs_json,
       status = excluded.status,
       display_order = excluded.display_order`,
  )
    .bind(
      body.id,
      body.category,
      body.name.trim().slice(0, 160),
      body.brand.trim().slice(0, 100),
      (body.descriptionEn ?? '').trim().slice(0, 500),
      (body.descriptionAr ?? '').trim().slice(0, 500),
      specsJson,
      body.status === 'draft' ? 'draft' : 'published',
      typeof body.displayOrder === 'number' ? body.displayOrder : 50,
    )
    .run();

  await logAudit(c.env.DB, c.get('adminUser')!.email, 'upsert_hardware', 'pc_component', body.id, {
    category: body.category,
    estimatedPriceEgp: mergedSpecs.estimatedPriceEgp,
  });
  return c.json({ ok: true, id: body.id }, 201);
});

adminRoutes.delete('/hardware/:id', requireAdmin, async (c) => {
  const id = c.req.param('id');
  await c.env.DB.prepare('DELETE FROM pc_components WHERE id = ?').bind(id).run();
  await logAudit(c.env.DB, c.get('adminUser')!.email, 'delete_hardware', 'pc_component', id);
  return c.json({ ok: true });
});

adminRoutes.get('/hardware/sync-status', requireAdmin, async (c) => {
  const overview = await getHardwareSyncOverview(c.env.DB, c.env);
  return c.json({ ok: true, overview });
});

adminRoutes.post('/hardware/sync', requireAdmin, async (c) => {
  const result = await runAmazonEgyptPriceSync(c.env.DB, c.env, 'manual');
  await logAudit(c.env.DB, c.get('adminUser')!.email, 'manual_price_sync', 'amazon_eg', 'all', {
    status: result.status,
    updatedCount: result.updatedCount,
  });
  const overview = await getHardwareSyncOverview(c.env.DB, c.env);
  return c.json({ ok: true, result, overview });
});

adminRoutes.post('/hardware/:id/price', requireAdmin, async (c) => {
  const id = c.req.param('id');
  const body = (await c.req.json().catch(() => ({}))) as {
    retailer?: 'amazon_eg' | '2b_eg' | 'btech_eg' | 'sigma_eg' | 'elbadr_eg' | 'maximum_eg' | 'compumarts_eg';
    asin?: string;
    priceEgp?: number;
    availability?: 'in_stock' | 'out_of_stock';
    seller?: string;
    productUrl?: string;
  };
  if (typeof body.priceEgp !== 'number' || !Number.isFinite(body.priceEgp) || body.priceEgp <= 0) {
    return c.json({ ok: false, error: 'VALIDATION_ERROR', message: 'Valid positive priceEgp is required.' }, 400);
  }
  if (body.productUrl) {
    const check = validateRetailerUrl(body.productUrl);
    if (!check.ok) {
      return c.json({ ok: false, error: 'INVALID_RETAILER_URL', message: check.error }, 400);
    }
    body.productUrl = check.normalized;
  }
  const snap = await recordVerifiedAmazonPrice(c.env.DB, {
    componentId: id,
    retailer: body.retailer,
    asin: body.asin,
    priceEgp: body.priceEgp,
    availability: body.availability === 'out_of_stock' ? 'out_of_stock' : 'in_stock',
    seller: body.seller,
    productUrl: body.productUrl,
    priceSource: 'admin_verified',
  });
  await logAudit(c.env.DB, c.get('adminUser')!.email, 'record_retailer_price', 'pc_component', id, {
    retailer: snap.retailer,
    asin: snap.asin,
    priceEgp: body.priceEgp,
  });
  return c.json({ ok: true, snapshot: snap }, 201);
});

adminRoutes.post('/skills', requireAdmin, async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = SkillUpsertSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ ok: false, error: 'VALIDATION_ERROR', issues: parsed.error.issues }, 400);
  }
  const s = parsed.data;
  await c.env.DB.prepare(
    `INSERT INTO skills (id, slug, name_en, name_ar, category_slug, tier, display_order, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'published')
     ON CONFLICT(slug) DO UPDATE SET
       name_en = excluded.name_en,
       name_ar = excluded.name_ar,
       category_slug = excluded.category_slug,
       tier = excluded.tier,
       display_order = excluded.display_order,
       updated_at = datetime('now')`,
  )
    .bind(`sk-${s.slug}`, s.slug, s.nameEn, s.nameAr, s.categorySlug, s.tier, s.displayOrder)
    .run();
  await syncPublicKnowledgeToEco(c.env.DB);
  await logAudit(c.env.DB, c.get('adminUser')!.email, 'upsert_skill', 'skill', s.slug);
  return c.json({ ok: true }, 201);
});

adminRoutes.delete('/skills/:slug', requireAdmin, async (c) => {
  const slug = c.req.param('slug');
  await c.env.DB.prepare('DELETE FROM skills WHERE slug = ?').bind(slug).run();
  await syncPublicKnowledgeToEco(c.env.DB);
  await logAudit(c.env.DB, c.get('adminUser')!.email, 'delete_skill', 'skill', slug);
  return c.json({ ok: true });
});

adminRoutes.post('/timeline', requireAdmin, async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = TimelineUpsertSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ ok: false, error: 'VALIDATION_ERROR', issues: parsed.error.issues }, 400);
  }
  const t = parsed.data;
  try {
    await c.env.DB.prepare(
      `INSERT INTO timeline_events (id, slug, stage_label, title_en, title_ar, description_en, description_ar, object_type, highlights_json, related_tech_json, display_order, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'published')
       ON CONFLICT(slug) DO UPDATE SET
         stage_label = excluded.stage_label,
         title_en = excluded.title_en,
         title_ar = excluded.title_ar,
         description_en = excluded.description_en,
         description_ar = excluded.description_ar,
         object_type = excluded.object_type,
         highlights_json = excluded.highlights_json,
         related_tech_json = excluded.related_tech_json,
         display_order = excluded.display_order,
         updated_at = datetime('now')`,
    )
      .bind(
        `tl-${t.slug}`,
        t.slug,
        t.stageLabel,
        t.titleEn,
        t.titleAr,
        t.descriptionEn,
        t.descriptionAr,
        t.objectType,
        JSON.stringify({ en: t.highlightsEn, ar: t.highlightsAr }),
        JSON.stringify(t.relatedTech),
        t.displayOrder,
      )
      .run();
  } catch {
    await c.env.DB.prepare(
      `INSERT INTO timeline_events (id, slug, stage_label, title_en, title_ar, description_en, description_ar, object_type, display_order, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'published')
       ON CONFLICT(slug) DO UPDATE SET
         stage_label = excluded.stage_label,
         title_en = excluded.title_en,
         title_ar = excluded.title_ar,
         description_en = excluded.description_en,
         description_ar = excluded.description_ar,
         object_type = excluded.object_type,
         display_order = excluded.display_order,
         updated_at = datetime('now')`,
    )
      .bind(`tl-${t.slug}`, t.slug, t.stageLabel, t.titleEn, t.titleAr, t.descriptionEn, t.descriptionAr, t.objectType, t.displayOrder)
      .run();
  }
  await syncPublicKnowledgeToEco(c.env.DB);
  await logAudit(c.env.DB, c.get('adminUser')!.email, 'upsert_timeline', 'timeline', t.slug);
  return c.json({ ok: true }, 201);
});

adminRoutes.delete('/timeline/:slug', requireAdmin, async (c) => {
  const slug = c.req.param('slug');
  await c.env.DB.prepare('DELETE FROM timeline_events WHERE slug = ?').bind(slug).run();
  await syncPublicKnowledgeToEco(c.env.DB);
  await logAudit(c.env.DB, c.get('adminUser')!.email, 'delete_timeline', 'timeline', slug);
  return c.json({ ok: true });
});

adminRoutes.post('/education', requireAdmin, async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = EducationUpsertSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ ok: false, error: 'VALIDATION_ERROR', issues: parsed.error.issues }, 400);
  }
  const ed = parsed.data;
  await c.env.DB.prepare(
    `INSERT INTO education (id, institution_en, institution_ar, degree_en, degree_ar, verification_status, description_en, description_ar, display_order, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'published')
     ON CONFLICT(id) DO UPDATE SET
       institution_en = excluded.institution_en,
       institution_ar = excluded.institution_ar,
       degree_en = excluded.degree_en,
       degree_ar = excluded.degree_ar,
       verification_status = excluded.verification_status,
       description_en = excluded.description_en,
       description_ar = excluded.description_ar,
       display_order = excluded.display_order,
       updated_at = datetime('now')`,
  )
    .bind(
      ed.id,
      ed.institutionEn,
      ed.institutionAr,
      ed.degreeEn,
      ed.degreeAr,
      ed.verificationStatus,
      ed.descriptionEn,
      ed.descriptionAr,
      ed.displayOrder,
    )
    .run();
  await syncPublicKnowledgeToEco(c.env.DB);
  await logAudit(c.env.DB, c.get('adminUser')!.email, 'upsert_education', 'education', ed.id);
  return c.json({ ok: true, id: ed.id }, 201);
});

adminRoutes.delete('/education/:id', requireAdmin, async (c) => {
  const id = c.req.param('id');
  await c.env.DB.prepare('DELETE FROM education WHERE id = ?').bind(id).run();
  await syncPublicKnowledgeToEco(c.env.DB);
  await logAudit(c.env.DB, c.get('adminUser')!.email, 'delete_education', 'education', id);
  return c.json({ ok: true });
});

adminRoutes.post('/social-links', requireAdmin, async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = SocialLinkUpsertSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ ok: false, error: 'VALIDATION_ERROR', issues: parsed.error.issues }, 400);
  }
  const s = parsed.data;
  await c.env.DB.prepare(
    `INSERT INTO social_links (id, platform, url, handle, display_order, status)
     VALUES (?, ?, ?, ?, ?, 'published')
     ON CONFLICT(id) DO UPDATE SET
       platform = excluded.platform,
       url = excluded.url,
       handle = excluded.handle,
       display_order = excluded.display_order,
       updated_at = datetime('now')`,
  )
    .bind(s.id, s.platform, s.url, s.handle, s.displayOrder)
    .run();
  await logAudit(c.env.DB, c.get('adminUser')!.email, 'upsert_social', 'social_link', s.id);
  return c.json({ ok: true, id: s.id }, 201);
});

adminRoutes.delete('/social-links/:id', requireAdmin, async (c) => {
  const id = c.req.param('id');
  await c.env.DB.prepare('DELETE FROM social_links WHERE id = ?').bind(id).run();
  await logAudit(c.env.DB, c.get('adminUser')!.email, 'delete_social', 'social_link', id);
  return c.json({ ok: true });
});

adminRoutes.post('/services', requireAdmin, async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = AdminServiceUpsertSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ ok: false, error: 'VALIDATION_ERROR', issues: parsed.error.issues }, 400);
  }
  const sv = parsed.data;
  await c.env.DB.prepare(
    `INSERT INTO services (id, slug, title_en, title_ar, description_en, description_ar, category, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'published')
     ON CONFLICT(slug) DO UPDATE SET title_en = excluded.title_en, title_ar = excluded.title_ar,
       description_en = excluded.description_en, description_ar = excluded.description_ar`,
  )
    .bind(`srv-${sv.slug}`, sv.slug, sv.titleEn, sv.titleAr, sv.descriptionEn, sv.descriptionAr, sv.category)
    .run();
  await logAudit(c.env.DB, c.get('adminUser')!.email, 'upsert_service', 'service', sv.slug);
  return c.json({ ok: true }, 201);
});

adminRoutes.post('/gaming', requireAdmin, async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = AdminGamingUpsertSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ ok: false, error: 'VALIDATION_ERROR', issues: parsed.error.issues }, 400);
  }
  const gm = parsed.data;
  await c.env.DB.prepare(
    `INSERT INTO gaming_library (id, slug, title, platform, genre, description_en, description_ar, accent_color, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'published')
     ON CONFLICT(slug) DO UPDATE SET title = excluded.title, platform = excluded.platform,
       genre = excluded.genre, description_en = excluded.description_en, description_ar = excluded.description_ar`,
  )
    .bind(`gm-${gm.slug}`, gm.slug, gm.title, gm.platform, gm.genre, gm.descriptionEn, gm.descriptionAr, gm.accentColor)
    .run();
  await logAudit(c.env.DB, c.get('adminUser')!.email, 'upsert_game', 'gaming', gm.slug);
  return c.json({ ok: true }, 201);
});

adminRoutes.get('/messages', requireAdmin, async (c) => {
  const contacts = await c.env.DB.prepare('SELECT * FROM contact_messages ORDER BY created_at DESC LIMIT 100').all();
  const serviceRequests = await c.env.DB.prepare(
    'SELECT * FROM service_requests ORDER BY created_at DESC LIMIT 100',
  ).all();
  const pcBuilds = await c.env.DB.prepare('SELECT * FROM pc_configurations ORDER BY created_at DESC LIMIT 100').all();
  return c.json({
    ok: true,
    contactMessages: contacts.results ?? [],
    serviceRequests: serviceRequests.results ?? [],
    pcBuilds: pcBuilds.results ?? [],
  });
});

adminRoutes.patch('/messages/:type/:id', requireAdmin, async (c) => {
  const type = c.req.param('type');
  const id = c.req.param('id');
  const body = await c.req.json().catch(() => null);
  const parsed = AdminInboxStatusSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ ok: false, error: 'VALIDATION_ERROR', issues: parsed.error.issues }, 400);
  }
  const status = parsed.data.status;
  const table =
    type === 'contact'
      ? 'contact_messages'
      : type === 'service'
        ? 'service_requests'
        : type === 'pc'
          ? 'pc_configurations'
          : null;
  if (!table) return c.json({ ok: false, error: 'INVALID_TYPE' }, 400);
  await c.env.DB.prepare(`UPDATE ${table} SET status = ? WHERE id = ?`).bind(status, id).run();
  await logAudit(c.env.DB, c.get('adminUser')!.email, 'update_inbox_status', type, id, { status });
  return c.json({ ok: true });
});

adminRoutes.post('/github/sync', requireAdmin, async (c) => {
  const data = await getGitHubMonitorData(c.env.DB, c.env, true);
  await logAudit(c.env.DB, c.get('adminUser')!.email, 'github_sync', 'github', data.username);
  return c.json({ ok: true, github: data });
});

adminRoutes.put('/settings', requireAdmin, async (c) => {
  const rawBody = await c.req.json().catch(() => null);
  const parsed = AdminSettingsUpdateSchema.safeParse(rawBody);
  if (!parsed.success) {
    return c.json({ ok: false, error: 'VALIDATION_ERROR', issues: parsed.error.issues }, 400);
  }
  const body = parsed.data;

  if (body.settings) {
    for (const [key, val] of Object.entries(body.settings)) {
      await c.env.DB.prepare(
        `INSERT INTO site_settings (key, value_json, is_public, updated_at) VALUES (?, ?, 1, datetime('now'))
         ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = datetime('now')`,
      )
        .bind(key, JSON.stringify(val))
        .run();
    }
  }

  if (body.theme) {
    await c.env.DB.prepare(
      `UPDATE theme_settings SET
        default_theme = COALESCE(?, default_theme),
        accent_color = COALESCE(?, accent_color),
        animation_intensity = COALESCE(?, animation_intensity),
        sound_enabled_default = COALESCE(?, sound_enabled_default),
        quality_preset = COALESCE(?, quality_preset),
        updated_at = datetime('now')
       WHERE id = 'default'`,
    )
      .bind(
        body.theme.default_theme ?? null,
        body.theme.accent_color ?? null,
        body.theme.animation_intensity ?? null,
        body.theme.sound_enabled_default !== undefined ? (body.theme.sound_enabled_default ? 1 : 0) : null,
        body.theme.quality_preset ?? null,
      )
      .run();
  }

  await logAudit(c.env.DB, c.get('adminUser')!.email, 'update_settings', 'settings', 'default');
  return c.json({ ok: true });
});

adminRoutes.post('/media/upload', requireAdmin, async (c) => {
  const form = await c.req.formData().catch(() => null);
  const file = form?.get('file') as unknown as
    | { name: string; type: string; size: number; arrayBuffer: () => Promise<ArrayBuffer> }
    | string
    | null
    | undefined;
  if (!file || typeof file === 'string' || typeof file.arrayBuffer !== 'function') {
    return c.json({ ok: false, error: 'NO_FILE', message: 'File is required.' }, 400);
  }
  const allowedExts: Record<string, string[]> = {
    'image/png': ['.png'],
    'image/jpeg': ['.jpg', '.jpeg'],
    'image/webp': ['.webp'],
    'application/pdf': ['.pdf'],
    'model/gltf-binary': ['.glb'],
    'application/octet-stream': ['.glb'],
  };
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  if (safeName.includes('..') || file.name.includes('/') || file.name.includes('\\')) {
    return c.json({ ok: false, error: 'INVALID_FILENAME', message: 'Invalid file name.' }, 400);
  }
  const lowerName = safeName.toLowerCase();
  const matchingExts = allowedExts[file.type] ?? (lowerName.endsWith('.glb') ? ['.glb'] : undefined);
  if (!matchingExts || !matchingExts.some((ext) => lowerName.endsWith(ext))) {
    return c.json({ ok: false, error: 'INVALID_MIME', message: 'Unsupported file type or extension mismatch.' }, 400);
  }
  if (file.size > 15 * 1024 * 1024) {
    return c.json({ ok: false, error: 'FILE_TOO_LARGE', message: 'Max file size is 15MB.' }, 400);
  }

  const buffer = await file.arrayBuffer();
  if (buffer.byteLength > 15 * 1024 * 1024) {
    return c.json({ ok: false, error: 'FILE_TOO_LARGE', message: 'Actual uploaded file exceeds 15MB.' }, 400);
  }
  const head = new Uint8Array(buffer.slice(0, 12));
  const isPng = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47;
  const isJpg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
  const isWebp =
    head[0] === 0x52 && head[1] === 0x49 && head[2] === 0x46 && head[3] === 0x46 &&
    head[8] === 0x57 && head[9] === 0x45 && head[10] === 0x42 && head[11] === 0x50;
  const isPdf = head[0] === 0x25 && head[1] === 0x50 && head[2] === 0x44 && head[3] === 0x46;
  const isGlb = head[0] === 0x67 && head[1] === 0x6c && head[2] === 0x54 && head[3] === 0x46;

  const validSig =
    (file.type === 'image/png' && isPng) ||
    (file.type === 'image/jpeg' && isJpg) ||
    (file.type === 'image/webp' && isWebp) ||
    (file.type === 'application/pdf' && isPdf) ||
    (lowerName.endsWith('.glb') && isGlb);
  if (!validSig) {
    return c.json({ ok: false, error: 'INVALID_SIGNATURE', message: 'File contents do not match declared type.' }, 400);
  }

  const key = `uploads/${Date.now()}-${safeName}`;
  if (c.env.MEDIA_BUCKET) {
    await c.env.MEDIA_BUCKET.put(key, buffer, {
      httpMetadata: { contentType: file.type || 'application/octet-stream' },
    });
  }

  const id = `med-${randomTokenHex(8)}`;
  const publicUrl = `/api/v1/media/${encodeURIComponent(key)}`;
  await c.env.DB.prepare(
    'INSERT INTO media_assets (id, file_key, file_name, mime_type, size_bytes, public_url) VALUES (?, ?, ?, ?, ?, ?)',
  )
    .bind(id, key, file.name, file.type || 'application/octet-stream', file.size, publicUrl)
    .run();

  await logAudit(c.env.DB, c.get('adminUser')!.email, 'upload_media', 'media', id, { key });
  return c.json({ ok: true, id, key, publicUrl, r2Stored: Boolean(c.env.MEDIA_BUCKET) }, 201);
});

adminRoutes.get('/audit-logs', requireAdmin, async (c) => {
  const rows = await c.env.DB.prepare('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 100').all();
  return c.json({ ok: true, logs: rows.results ?? [] });
});

adminRoutes.get('/backup/export', requireAdmin, async (c) => {
  const [profile, projects, skills, services, education, timeline, gaming, settings] = await Promise.all([
    c.env.DB.prepare('SELECT * FROM profile').all(),
    c.env.DB.prepare('SELECT * FROM projects').all(),
    c.env.DB.prepare('SELECT * FROM skills').all(),
    c.env.DB.prepare('SELECT * FROM services').all(),
    c.env.DB.prepare('SELECT * FROM education').all(),
    c.env.DB.prepare('SELECT * FROM timeline_events').all(),
    c.env.DB.prepare('SELECT * FROM gaming_library').all(),
    c.env.DB.prepare('SELECT * FROM site_settings').all(),
  ]);
  await logAudit(c.env.DB, c.get('adminUser')!.email, 'export_backup', 'system', 'all');
  return c.json({
    ok: true,
    exportedAt: new Date().toISOString(),
    data: {
      profile: profile.results ?? [],
      projects: projects.results ?? [],
      skills: skills.results ?? [],
      services: services.results ?? [],
      education: education.results ?? [],
      timeline: timeline.results ?? [],
      gaming: gaming.results ?? [],
      settings: settings.results ?? [],
    },
  });
});

// ============================================================
// V5 — E.C.O Assistant Settings & Knowledge Base CRUD (Admin)
// ============================================================
adminRoutes.get('/assistant/settings', requireAdmin, async (c) => {
  const row = await c.env.DB.prepare('SELECT * FROM assistant_settings WHERE id = ?')
    .bind('default')
    .first();
  return c.json({ ok: true, settings: row });
});

adminRoutes.put('/assistant/settings', requireAdmin, async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = EcoSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ ok: false, error: 'VALIDATION_ERROR', issues: parsed.error.issues }, 400);
  }
  const d = parsed.data;
  await c.env.DB.prepare(
    `INSERT INTO assistant_settings (id, assistant_name, subtitle_en, subtitle_ar, default_voice, welcome_en, welcome_ar, updated_at)
     VALUES ('default', ?, ?, ?, ?, ?, ?, datetime('now'))
     ON CONFLICT(id) DO UPDATE SET
       assistant_name = excluded.assistant_name,
       subtitle_en = excluded.subtitle_en,
       subtitle_ar = excluded.subtitle_ar,
       default_voice = excluded.default_voice,
       welcome_en = excluded.welcome_en,
       welcome_ar = excluded.welcome_ar,
       updated_at = datetime('now')`,
  )
    .bind(d.assistantName, d.subtitleEn, d.subtitleAr, d.defaultVoice, d.welcomeEn, d.welcomeAr)
    .run();

  await logAudit(c.env.DB, c.get('adminUser')!.email, 'update_assistant_settings', 'assistant', 'default', {
    assistantName: d.assistantName,
  });
  return c.json({ ok: true, settings: d });
});

adminRoutes.get('/assistant/knowledge', requireAdmin, async (c) => {
  const rows = await c.env.DB.prepare('SELECT * FROM ai_knowledge_base ORDER BY topic ASC').all();
  return c.json({ ok: true, entries: rows.results ?? [] });
});

adminRoutes.post('/assistant/knowledge', requireAdmin, async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = EcoKnowledgeEntrySchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ ok: false, error: 'VALIDATION_ERROR', issues: parsed.error.issues }, 400);
  }
  const d = parsed.data;
  const id = `kb-${d.topic.toLowerCase()}`;
  await c.env.DB.prepare(
    `INSERT INTO ai_knowledge_base (id, topic, language, content_en, content_ar, is_active)
     VALUES (?, ?, 'both', ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       topic = excluded.topic,
       content_en = excluded.content_en,
       content_ar = excluded.content_ar,
       is_active = excluded.is_active`,
  )
    .bind(id, d.topic, d.contentEn, d.contentAr, d.isActive ? 1 : 0)
    .run();

  await logAudit(c.env.DB, c.get('adminUser')!.email, 'upsert_knowledge', 'assistant_kb', id, { topic: d.topic });
  return c.json({ ok: true, id }, 201);
});

adminRoutes.delete('/assistant/knowledge/:id', requireAdmin, async (c) => {
  const id = c.req.param('id');
  await c.env.DB.prepare('DELETE FROM ai_knowledge_base WHERE id = ?').bind(id).run();
  await logAudit(c.env.DB, c.get('adminUser')!.email, 'delete_knowledge', 'assistant_kb', id);
  return c.json({ ok: true });
});

// ============================================================
// V6 — E.C.O ElevenLabs Voice Studio & 3D Portrait Controls
// ============================================================
adminRoutes.get('/eco/studio', requireAdmin, async (c) => {
  const studio = await getVoiceStudioConfig(c.env.DB, c.env);
  const usage = await getDailyUsage(c.env.DB, studio.dailyCharLimit);
  return c.json({ ok: true, studio, usage });
});

adminRoutes.put('/eco/studio', requireAdmin, async (c) => {
  const body = await c.req.json().catch(() => null);
  const parsed = EcoVoiceStudioSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ ok: false, error: 'VALIDATION_ERROR', issues: parsed.error.issues }, 400);
  }
  const s = parsed.data;
  await c.env.DB.prepare(
    `INSERT INTO eco_voice_studio (
       id, assistant_name, voice_id, model_id, stability, similarity_boost, style, speed,
       default_language, personality_prompt, welcome_en, welcome_ar,
       daily_char_limit, idle_timeout_sec, enabled, portrait_color_preset, portrait_default_mode, updated_at
     ) VALUES ('default', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
     ON CONFLICT(id) DO UPDATE SET
       assistant_name = excluded.assistant_name,
       voice_id = excluded.voice_id,
       model_id = excluded.model_id,
       stability = excluded.stability,
       similarity_boost = excluded.similarity_boost,
       style = excluded.style,
       speed = excluded.speed,
       default_language = excluded.default_language,
       personality_prompt = excluded.personality_prompt,
       welcome_en = excluded.welcome_en,
       welcome_ar = excluded.welcome_ar,
       daily_char_limit = excluded.daily_char_limit,
       idle_timeout_sec = excluded.idle_timeout_sec,
       enabled = excluded.enabled,
       portrait_color_preset = excluded.portrait_color_preset,
       portrait_default_mode = excluded.portrait_default_mode,
       updated_at = datetime('now')`,
  )
    .bind(
      s.assistantName,
      s.voiceId,
      s.modelId,
      s.stability,
      s.similarityBoost,
      s.style,
      s.speed,
      s.defaultLanguage,
      s.personalityPrompt,
      s.welcomeEn,
      s.welcomeAr,
      s.dailyCharLimit,
      s.idleTimeoutSec,
      s.enabled ? 1 : 0,
      s.portraitColorPreset,
      s.portraitDefaultMode,
    )
    .run();
  await logAudit(c.env.DB, c.get('adminUser')!.email, 'update_eco_studio', 'eco_voice_studio', 'default', {
    assistantName: s.assistantName,
    modelId: s.modelId,
    portraitColorPreset: s.portraitColorPreset,
  });
  return c.json({ ok: true, studio: s });
});

adminRoutes.get('/eco/voices', requireAdmin, async (c) => {
  const res = await listElevenLabsVoices(c.env);
  return c.json({ ok: true, ...res });
});

adminRoutes.post('/eco/test-connection', requireAdmin, async (c) => {
  const res = await testElevenLabsConnection(c.env);
  return c.json(res, res.ok ? 200 : res.configured ? 502 : 503);
});

adminRoutes.post('/eco/test-gemini', requireAdmin, async (c) => {
  const res = await testGeminiLiveConnection(c.env);
  return c.json(res, res.ok ? 200 : res.configured ? 502 : 503);
});

adminRoutes.post('/eco/preview-voice', requireAdmin, async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as {
    text?: string;
    voiceId?: string;
    modelId?: 'eleven_flash_v2_5' | 'eleven_multilingual_v2';
    stability?: number;
    similarityBoost?: number;
    style?: number;
    speed?: number;
  };
  return streamElevenLabsTTS(c.env.DB, c.env, {
    text: body.text || 'E.C.O online. Ready to guide you through Emad Coder’s portfolio.',
    voiceId: body.voiceId,
    modelId: body.modelId,
    stability: body.stability,
    similarityBoost: body.similarityBoost,
    style: body.style,
    speed: body.speed,
  });
});
