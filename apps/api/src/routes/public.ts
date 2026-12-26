import {
  AIChatRequestSchema,
  AnalyticsEventSchema,
  ContactRequestSchema,
  EGYPTIAN_HARDWARE_RETAILERS,
  GEMINI_LIVE_VOICES,
  PC_BUILD_CATEGORIES,
  PCBuildRequestSchema,
  PublicSpeakRequestSchema,
  ServiceRequestSchema,
  VERIFIED_PC_COMPONENTS,
  computeVerifiedAge,
  searchHardwareCatalog,
  validatePCCompatibility,
  type PCComponentCategory,
  type PCComponentSpec,
} from '@emadcoder/shared';
import { Hono } from 'hono';
import { checkRateLimit, escapeHtml, getClientIp, hashIp, randomTokenHex, verifyTurnstile } from '../security.js';
import { generateAssistantReply, getAssistantPublicConfig } from '../services/assistant.js';
import {
  getDailyUsage,
  getElevenLabsSignedUrl,
  getVoiceStudioConfig,
  isElevenLabsAgentConfigured,
  isElevenLabsConfigured,
  streamElevenLabsTTS,
} from '../services/elevenlabs.js';
import {
  getEnrichedHardwareCatalog,
  getEnrichedLaptopCatalog,
  getHardwareSyncOverview,
} from '../services/amazonPricing.js';
import {
  createGeminiLiveEphemeralSession,
  DEFAULT_GEMINI_LIVE_MODEL,
  isGeminiLiveConfigured,
} from '../services/geminiLive.js';
import { getGitHubMonitorData } from '../services/github.js';
import { fetchHardwareReviewVideos, getEurToEgpReferenceRate } from '../services/providers.js';
import type { AppVariables, EnvBindings } from '../types.js';

export const publicRoutes = new Hono<{ Bindings: EnvBindings; Variables: AppVariables }>();

publicRoutes.get('/health', async (c) => {
  await c.env.DB.prepare('SELECT 1').first();
  return c.json({ ok: true, service: 'emadcoder-portfolio-api', version: 'v1', timestamp: new Date().toISOString() });
});

publicRoutes.get('/profile', async (c) => {
  const row = await c.env.DB.prepare('SELECT * FROM profile WHERE id = ?').bind('owner').first<Record<string, unknown>>();
  let safeProfile: Record<string, unknown> | null = null;
  if (row) {
    // Omit raw birth_date publicly; expose only server-computed age
    const { birth_date: rawBirthDate, ...rest } = row;
    const computed = computeVerifiedAge(
      Number(row.age ?? 24),
      typeof rawBirthDate === 'string' ? rawBirthDate : undefined,
    );
    safeProfile = { ...rest, age: computed.age, age_is_dynamic: computed.isDynamic };
  }
  const socials = await c.env.DB.prepare(
    "SELECT id, platform, url, handle, display_order FROM social_links WHERE status = 'published' ORDER BY display_order ASC",
  ).all();
  return c.json({ ok: true, profile: safeProfile, socialLinks: socials.results ?? [] });
});

publicRoutes.get('/skills', async (c) => {
  const categories = await c.env.DB.prepare(
    'SELECT * FROM skill_categories ORDER BY display_order ASC',
  ).all();
  const skills = await c.env.DB.prepare(
    "SELECT * FROM skills WHERE status = 'published' ORDER BY display_order ASC",
  ).all();
  return c.json({ ok: true, categories: categories.results ?? [], skills: skills.results ?? [] });
});

publicRoutes.get('/projects', async (c) => {
  const featuredOnly = c.req.query('featured') === 'true';
  const sql = featuredOnly
    ? "SELECT * FROM projects WHERE status = 'published' AND featured = 1 ORDER BY display_order ASC"
    : "SELECT * FROM projects WHERE status = 'published' ORDER BY display_order ASC";
  const rows = await c.env.DB.prepare(sql).all<Record<string, unknown>>();
  const projects = (rows.results ?? []).map((p) => ({
    ...p,
    technologies: JSON.parse(String(p.technologies_json || '[]')),
    featured: Boolean(p.featured),
  }));
  return c.json({ ok: true, projects });
});

publicRoutes.get('/projects/:slug', async (c) => {
  const slug = c.req.param('slug');
  const project = await c.env.DB.prepare(
    "SELECT * FROM projects WHERE slug = ? AND status = 'published'",
  )
    .bind(slug)
    .first<Record<string, unknown>>();

  if (!project) {
    return c.json({ ok: false, error: 'PROJECT_NOT_FOUND', message: 'Project not found.' }, 404);
  }

  await c.env.DB.prepare('UPDATE projects SET views_count = views_count + 1 WHERE id = ?')
    .bind(project.id)
    .run();

  const media = await c.env.DB.prepare(
    'SELECT * FROM project_media WHERE project_id = ? ORDER BY display_order ASC',
  )
    .bind(project.id)
    .all();

  return c.json({
    ok: true,
    project: {
      ...project,
      technologies: JSON.parse(String(project.technologies_json || '[]')),
      featured: Boolean(project.featured),
      media: media.results ?? [],
    },
  });
});

publicRoutes.get('/services', async (c) => {
  const rows = await c.env.DB.prepare(
    "SELECT * FROM services WHERE status = 'published' ORDER BY display_order ASC",
  ).all();
  return c.json({ ok: true, services: rows.results ?? [] });
});

publicRoutes.get('/timeline', async (c) => {
  const rows = await c.env.DB.prepare(
    "SELECT * FROM timeline_events WHERE status = 'published' ORDER BY display_order ASC",
  ).all();
  return c.json({ ok: true, events: rows.results ?? [] });
});

publicRoutes.get('/education', async (c) => {
  const education = await c.env.DB.prepare(
    "SELECT * FROM education WHERE status = 'published' ORDER BY display_order ASC",
  ).all();
  const certificates = await c.env.DB.prepare(
    "SELECT * FROM certificates WHERE status = 'published' ORDER BY display_order ASC",
  ).all();
  return c.json({
    ok: true,
    education: education.results ?? [],
    certificates: certificates.results ?? [],
  });
});

publicRoutes.get('/achievements', async (c) => {
  const rows = await c.env.DB.prepare(
    "SELECT * FROM achievements WHERE status = 'published' ORDER BY display_order ASC",
  ).all();
  return c.json({ ok: true, achievements: rows.results ?? [] });
});

publicRoutes.get('/gaming', async (c) => {
  const rows = await c.env.DB.prepare(
    "SELECT * FROM gaming_library WHERE status = 'published' ORDER BY display_order ASC",
  ).all();
  return c.json({ ok: true, games: rows.results ?? [] });
});

import { sendOwnerNotificationEmail } from '../services/email.js';

publicRoutes.get('/market/laptops', async (c) => {
  const cacheKey = 'market:laptops:v1';
  if (c.env.CACHE_KV) {
    const cached = await c.env.CACHE_KV.get(cacheKey);
    if (cached) {
      return c.json(JSON.parse(cached));
    }
  }
  const laptops = await getEnrichedLaptopCatalog(c.env.DB);
  const payload = { ok: true, laptops, retailers: EGYPTIAN_HARDWARE_RETAILERS };
  if (c.env.CACHE_KV) {
    await c.env.CACHE_KV.put(cacheKey, JSON.stringify(payload), { expirationTtl: 300 });
  }
  return c.json(payload);
});

publicRoutes.get('/hardware/search', async (c) => {
  const ip = getClientIp(c);
  const ipHash = await hashIp(ip);
  const rl = await checkRateLimit(c.env.CACHE_KV, `rl:hwsearch:${ipHash}`, 90, 300);
  if (!rl.allowed) {
    return c.json({ ok: false, error: 'RATE_LIMITED', message: 'Too many search requests.' }, 429);
  }
  const q = (c.req.query('q') ?? '').slice(0, 100);
  const rawCategory = c.req.query('category') ?? 'all';
  const allowedCats = new Set([
    'all',
    'laptop',
    'cpu',
    'motherboard',
    'gpu',
    'ram',
    'storage',
    'hdd',
    'psu',
    'case',
    'cooling',
    'fans',
    'accessory',
  ]);
  const category = (allowedCats.has(rawCategory) ? rawCategory : 'all') as PCComponentCategory | 'laptop' | 'all';
  const [components, laptops] = await Promise.all([
    getEnrichedHardwareCatalog(c.env.DB),
    getEnrichedLaptopCatalog(c.env.DB),
  ]);
  const results = searchHardwareCatalog(q, { category, components, laptops, limit: 30 });
  return c.json({ ok: true, query: q, category, results });
});

publicRoutes.get('/hardware/videos', async (c) => {
  const ip = getClientIp(c);
  const ipHash = await hashIp(ip);
  const rl = await checkRateLimit(c.env.CACHE_KV, `rl:hwvideos:${ipHash}`, 40, 300);
  if (!rl.allowed) {
    return c.json({ ok: false, error: 'RATE_LIMITED', message: 'Too many video lookup requests.' }, 429);
  }
  const query = (c.req.query('q') ?? '').trim();
  if (query.length < 2) {
    return c.json({ ok: false, error: 'VALIDATION_ERROR', message: 'q query parameter (min 2 chars) is required.' }, 400);
  }
  const rawLang = c.req.query('lang') ?? 'all';
  const lang = rawLang === 'en' || rawLang === 'ar' ? rawLang : 'all';
  const data = await fetchHardwareReviewVideos(c.env, query, lang);
  return c.json(data);
});

publicRoutes.get('/market/fx', async (c) => {
  const ip = getClientIp(c);
  const ipHash = await hashIp(ip);
  const rl = await checkRateLimit(c.env.CACHE_KV, `rl:fx:${ipHash}`, 60, 300);
  if (!rl.allowed) {
    return c.json({ ok: false, error: 'RATE_LIMITED', message: 'Too many FX requests.' }, 429);
  }
  const fx = await getEurToEgpReferenceRate(c.env.CACHE_KV);
  return c.json(fx);
});

publicRoutes.get('/hardware/sync-status', async (c) => {
  const overview = await getHardwareSyncOverview(c.env.DB, c.env);
  return c.json({ ok: true, overview });
});

publicRoutes.get('/pc-components', async (c) => {
  const [components, syncOverview] = await Promise.all([
    getEnrichedHardwareCatalog(c.env.DB),
    getHardwareSyncOverview(c.env.DB, c.env),
  ]);
  return c.json({ ok: true, components, syncOverview });
});

publicRoutes.get('/pc-build-categories', async (c) => {
  return c.json({ ok: true, categories: PC_BUILD_CATEGORIES, isExampleOnly: true });
});

publicRoutes.post('/pc-builder/validate', async (c) => {
  const ip = getClientIp(c);
  const ipHash = await hashIp(ip);
  const rl = await checkRateLimit(c.env.CACHE_KV, `rl:pcval:${ipHash}`, 60, 300);
  if (!rl.allowed) {
    return c.json({ ok: false, error: 'RATE_LIMITED', message: 'Too many validation requests.' }, 429);
  }
  const body = (await c.req.json().catch(() => null)) as { components?: Record<string, string> } | null;
  if (!body?.components) {
    return c.json({ ok: false, error: 'VALIDATION_ERROR', message: 'components map is required.' }, 400);
  }
  const rows = await c.env.DB.prepare("SELECT * FROM pc_components WHERE status = 'published'").all<
    Record<string, unknown>
  >();
  const map = new Map<string, PCComponentSpec>();
  for (const fallback of VERIFIED_PC_COMPONENTS) map.set(fallback.id, fallback);
  for (const row of rows.results ?? []) {
    map.set(String(row.id), {
      id: String(row.id),
      category: String(row.category) as PCComponentSpec['category'],
      name: String(row.name),
      brand: String(row.brand),
      descriptionEn: String(row.description_en),
      descriptionAr: String(row.description_ar),
      specs: JSON.parse(String(row.specs_json || '{}')),
    });
  }

  const comp = body.components;
  const compatibility = validatePCCompatibility({
    cpu: map.get(comp.cpuId),
    motherboard: map.get(comp.motherboardId),
    gpu: map.get(comp.gpuId),
    ram: map.get(comp.ramId),
    storage: map.get(comp.storageId),
    hdd: comp.hddId ? map.get(comp.hddId) : undefined,
    psu: map.get(comp.psuId),
    case: map.get(comp.caseId),
    cooling: map.get(comp.coolingId),
    fans: comp.fansId ? map.get(comp.fansId) : undefined,
    accessory: map.get(comp.accessoryId),
  });
  const hasError = compatibility.issues.some((i) => i.severity === 'error');
  const hasWarning = compatibility.issues.some((i) => i.severity === 'warning');
  const hasKnownParts = Object.values(comp).some((id) => map.has(id));
  const status = !hasKnownParts ? 'unknown' : hasError ? 'incompatible' : hasWarning ? 'warning' : 'compatible';
  return c.json({ ok: true, status, compatibility });
});

publicRoutes.get('/github', async (c) => {
  const data = await getGitHubMonitorData(c.env.DB, c.env, false);
  return c.json({ ok: true, github: data });
});

publicRoutes.get('/settings/public', async (c) => {
  const settingsRows = await c.env.DB.prepare(
    'SELECT key, value_json FROM site_settings WHERE is_public = 1',
  ).all<{ key: string; value_json: string }>();
  const theme = await c.env.DB.prepare('SELECT * FROM theme_settings WHERE id = ?')
    .bind('default')
    .first();

  const settings: Record<string, unknown> = {};
  for (const row of settingsRows.results ?? []) {
    settings[row.key] = JSON.parse(row.value_json);
  }
  return c.json({ ok: true, settings, theme });
});

publicRoutes.post('/contact', async (c) => {
  const ip = getClientIp(c);
  const ipHash = await hashIp(ip);
  const rl = await checkRateLimit(c.env.CACHE_KV, `rl:contact:${ipHash}`, 5, 300);
  if (!rl.allowed) {
    return c.json({ ok: false, error: 'RATE_LIMITED', message: 'Too many requests. Please wait.' }, 429);
  }

  const body = await c.req.json().catch(() => null);
  const parsed = ContactRequestSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ ok: false, error: 'VALIDATION_ERROR', issues: parsed.error.issues }, 400);
  }

  const turnstileOk = await verifyTurnstile(c.env.TURNSTILE_SECRET_KEY, parsed.data.turnstileToken, ip);
  if (!turnstileOk) {
    return c.json({ ok: false, error: 'BOT_CHECK_FAILED', message: 'Bot verification failed.' }, 403);
  }

  const emailRes = await sendOwnerNotificationEmail(c.env, {
    subject: `[Portfolio Contact] ${escapeHtml(parsed.data.inquiryType)}: ${escapeHtml(parsed.data.subject)}`,
    replyTo: parsed.data.email,
    html: `<h2>New Portfolio Contact</h2>
      <p><strong>Name:</strong> ${escapeHtml(parsed.data.name)}</p>
      <p><strong>Email:</strong> ${escapeHtml(parsed.data.email)}</p>
      <p><strong>Phone:</strong> ${escapeHtml(parsed.data.phone || 'N/A')}</p>
      <p><strong>Type:</strong> ${escapeHtml(parsed.data.inquiryType)}</p>
      <p><strong>Message:</strong></p><p>${escapeHtml(parsed.data.message)}</p>`,
  });

  const id = `msg-${randomTokenHex(8)}`;
  await c.env.DB.prepare(
    `INSERT INTO contact_messages (id, name, email, phone, inquiry_type, subject, message, locale, email_delivery_status, ip_hash)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      id,
      parsed.data.name,
      parsed.data.email,
      parsed.data.phone,
      parsed.data.inquiryType,
      parsed.data.subject,
      parsed.data.message,
      parsed.data.locale,
      emailRes.status,
      ipHash,
    )
    .run();

  return c.json(
    {
      ok: true,
      id,
      emailDeliveryStatus: emailRes.status,
      emailDetail: emailRes.detail,
    },
    201,
  );
});

publicRoutes.post('/service-requests', async (c) => {
  const ip = getClientIp(c);
  const ipHash = await hashIp(ip);
  const rl = await checkRateLimit(c.env.CACHE_KV, `rl:service:${ipHash}`, 5, 300);
  if (!rl.allowed) {
    return c.json({ ok: false, error: 'RATE_LIMITED', message: 'Too many requests.' }, 429);
  }

  const body = await c.req.json().catch(() => null);
  const parsed = ServiceRequestSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ ok: false, error: 'VALIDATION_ERROR', issues: parsed.error.issues }, 400);
  }

  const turnstileOk = await verifyTurnstile(c.env.TURNSTILE_SECRET_KEY, parsed.data.turnstileToken, ip);
  if (!turnstileOk) {
    return c.json({ ok: false, error: 'BOT_CHECK_FAILED', message: 'Bot verification failed.' }, 403);
  }

  const emailRes = await sendOwnerNotificationEmail(c.env, {
    subject: `[Diagnostic Lab] ${escapeHtml(parsed.data.serviceSlug)} - ${escapeHtml(parsed.data.deviceType)}`,
    replyTo: parsed.data.email,
    html: `<h2>New Service Request</h2>
      <p><strong>Name:</strong> ${escapeHtml(parsed.data.name)}</p>
      <p><strong>Email:</strong> ${escapeHtml(parsed.data.email)}</p>
      <p><strong>Phone:</strong> ${escapeHtml(parsed.data.phone || 'N/A')}</p>
      <p><strong>Service:</strong> ${escapeHtml(parsed.data.serviceSlug)}</p>
      <p><strong>Device:</strong> ${escapeHtml(parsed.data.deviceType)}</p>
      <p><strong>Preferred Contact:</strong> ${escapeHtml(parsed.data.preferredContact)}</p>
      <p><strong>Issue:</strong></p><p>${escapeHtml(parsed.data.issueSummary)}</p>`,
  });

  const id = `srvreq-${randomTokenHex(8)}`;
  await c.env.DB.prepare(
    `INSERT INTO service_requests (id, name, email, phone, service_slug, device_type, issue_summary, preferred_contact, email_delivery_status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      id,
      parsed.data.name,
      parsed.data.email,
      parsed.data.phone,
      parsed.data.serviceSlug,
      parsed.data.deviceType,
      parsed.data.issueSummary,
      parsed.data.preferredContact,
      emailRes.status,
    )
    .run();

  return c.json({ ok: true, id, emailDeliveryStatus: emailRes.status, emailDetail: emailRes.detail }, 201);
});

publicRoutes.post('/pc-configurations', async (c) => {
  const ip = getClientIp(c);
  const ipHash = await hashIp(ip);
  const rl = await checkRateLimit(c.env.CACHE_KV, `rl:pccfg:${ipHash}`, 15, 300);
  if (!rl.allowed) {
    return c.json({ ok: false, error: 'RATE_LIMITED', message: 'Too many build saves. Please wait.' }, 429);
  }
  const body = await c.req.json().catch(() => null);
  const parsed = PCBuildRequestSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ ok: false, error: 'VALIDATION_ERROR', issues: parsed.error.issues }, 400);
  }

  const rows = await c.env.DB.prepare("SELECT * FROM pc_components WHERE status = 'published'").all<
    Record<string, unknown>
  >();
  const map = new Map<string, PCComponentSpec>();
  for (const fallback of VERIFIED_PC_COMPONENTS) map.set(fallback.id, fallback);
  for (const row of rows.results ?? []) {
    const rawSpecs = JSON.parse(String(row.specs_json || '{}')) as Record<string, unknown>;
    const { estimatedPriceEgp, priceType, priceUpdatedNote, image, ...specFields } = rawSpecs;
    map.set(String(row.id), {
      id: String(row.id),
      category: String(row.category) as PCComponentSpec['category'],
      name: String(row.name),
      brand: String(row.brand),
      descriptionEn: String(row.description_en),
      descriptionAr: String(row.description_ar),
      image: typeof image === 'string' ? image : undefined,
      estimatedPriceEgp: typeof estimatedPriceEgp === 'number' ? estimatedPriceEgp : undefined,
      priceType: priceType === 'live_egp' || priceType === 'estimated_egp' ? priceType : undefined,
      priceUpdatedNote: typeof priceUpdatedNote === 'string' ? priceUpdatedNote : undefined,
      specs: specFields as PCComponentSpec['specs'],
    });
  }

  const comp = parsed.data.components;
  const compatibility = validatePCCompatibility({
    cpu: map.get(comp.cpuId),
    motherboard: map.get(comp.motherboardId),
    gpu: map.get(comp.gpuId),
    ram: map.get(comp.ramId),
    storage: map.get(comp.storageId),
    hdd: comp.hddId ? map.get(comp.hddId) : undefined,
    psu: map.get(comp.psuId),
    case: map.get(comp.caseId),
    cooling: map.get(comp.coolingId),
    fans: comp.fansId ? map.get(comp.fansId) : undefined,
  });

  const id = `pc-${randomTokenHex(8)}`;
  const shareCode = randomTokenHex(4).toUpperCase();

  await c.env.DB.prepare(
    `INSERT INTO pc_configurations (id, share_code, components_json, compatibility_json, requester_name, requester_email, notes, request_build_quote)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      id,
      shareCode,
      JSON.stringify(comp),
      JSON.stringify(compatibility),
      parsed.data.name || '',
      parsed.data.email || '',
      parsed.data.notes || '',
      parsed.data.requestBuildQuote ? 1 : 0,
    )
    .run();

  if (parsed.data.requestBuildQuote && parsed.data.email) {
    await sendOwnerNotificationEmail(c.env, {
      subject: `[PC Builder Request] ${escapeHtml(shareCode)}`,
      replyTo: parsed.data.email,
      html: `<h2>Custom PC Build Request (${escapeHtml(shareCode)})</h2>
        <p><strong>Name:</strong> ${escapeHtml(parsed.data.name || 'N/A')}</p>
        <p><strong>Email:</strong> ${escapeHtml(parsed.data.email)}</p>
        <p><strong>Notes:</strong> ${escapeHtml(parsed.data.notes || 'None')}</p>
        <pre>${escapeHtml(JSON.stringify(comp, null, 2))}</pre>`,
    });
  }

  return c.json({ ok: true, id, shareCode, compatibility }, 201);
});

publicRoutes.get('/pc-configurations/:shareCode', async (c) => {
  const code = c.req.param('shareCode').toUpperCase();
  const row = await c.env.DB.prepare('SELECT * FROM pc_configurations WHERE share_code = ?')
    .bind(code)
    .first<Record<string, unknown>>();
  if (!row) {
    return c.json({ ok: false, error: 'NOT_FOUND', message: 'Configuration not found.' }, 404);
  }
  return c.json({
    ok: true,
    configuration: {
      shareCode: row.share_code,
      components: JSON.parse(String(row.components_json)),
      compatibility: JSON.parse(String(row.compatibility_json)),
      createdAt: row.created_at,
    },
  });
});

publicRoutes.get('/assistant/config', async (c) => {
  const [config, studio] = await Promise.all([
    getAssistantPublicConfig(c.env.DB, c.env),
    getVoiceStudioConfig(c.env.DB, c.env),
  ]);
  const dailyUsage = await getDailyUsage(c.env.DB, studio.dailyCharLimit);
  return c.json({
    ok: true,
    config: {
      ...config,
      voiceProvider: isGeminiLiveConfigured(c.env)
        ? 'gemini_live'
        : isElevenLabsConfigured(c.env)
          ? 'elevenlabs'
          : 'browser_fallback',
      availableVoiceProviders: ['gemini_live', 'elevenlabs', 'browser_fallback'],
      geminiLiveConfigured: isGeminiLiveConfigured(c.env),
      geminiLiveModel: c.env.GEMINI_LIVE_MODEL || DEFAULT_GEMINI_LIVE_MODEL,
      geminiVoices: GEMINI_LIVE_VOICES,
      elevenlabsConfigured: isElevenLabsConfigured(c.env),
      elevenlabsAgentConfigured: isElevenLabsAgentConfigured(c.env),
      studio: {
        assistantName: studio.assistantName,
        voiceId: studio.voiceId,
        modelId: studio.modelId,
        defaultLanguage: studio.defaultLanguage,
        welcomeEn: studio.welcomeEn,
        welcomeAr: studio.welcomeAr,
        idleTimeoutSec: studio.idleTimeoutSec,
        enabled: studio.enabled,
      },
      dailyUsage,
      portrait: {
        colorPreset: studio.portraitColorPreset,
        defaultMode: studio.portraitDefaultMode,
      },
    },
  });
});

publicRoutes.post('/assistant/speak', async (c) => {
  const ip = getClientIp(c);
  const ipHash = await hashIp(ip);
  const rl = await checkRateLimit(c.env.CACHE_KV, `rl:speak:${ipHash}`, 25, 300);
  if (!rl.allowed) {
    return c.json({ ok: false, error: 'RATE_LIMITED', message: 'Voice synthesis rate limit reached.' }, 429);
  }
  const setting = await c.env.DB.prepare("SELECT value_json FROM site_settings WHERE key = 'assistant_enabled'")
    .first<{ value_json: string }>();
  if (setting && JSON.parse(setting.value_json) === false) {
    return c.json({ ok: false, error: 'ASSISTANT_DISABLED', message: 'AI Assistant is currently disabled.' }, 503);
  }
  const body = await c.req.json().catch(() => null);
  const parsed = PublicSpeakRequestSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ ok: false, error: 'VALIDATION_ERROR', issues: parsed.error.issues }, 400);
  }
  // Strictly ignore any client-supplied voiceId/modelId overrides on the public route
  return streamElevenLabsTTS(c.env.DB, c.env, {
    text: parsed.data.text,
  });
});

publicRoutes.post('/assistant/gemini-live-session', async (c) => {
  const ip = getClientIp(c);
  const ipHash = await hashIp(ip);
  const rl = await checkRateLimit(c.env.CACHE_KV, `rl:gem_sess:${ipHash}`, 10, 300);
  if (!rl.allowed) {
    return c.json({ ok: false, error: 'RATE_LIMITED', message: 'Too many Gemini Live session requests.' }, 429);
  }
  const setting = await c.env.DB.prepare("SELECT value_json FROM site_settings WHERE key = 'assistant_enabled'")
    .first<{ value_json: string }>();
  if (setting && JSON.parse(setting.value_json) === false) {
    return c.json({ ok: false, error: 'ASSISTANT_DISABLED', message: 'AI Assistant is currently disabled.' }, 503);
  }
  const today = new Date().toISOString().slice(0, 10);
  const dailyCap = await checkRateLimit(c.env.CACHE_KV, `rl:gem_daily:${today}`, 100, 86400);
  if (!dailyCap.allowed) {
    return c.json(
      { ok: false, error: 'DAILY_QUOTA_REACHED', message: 'Daily Gemini Live session limit reached.' },
      429,
    );
  }
  const body = (await c.req.json().catch(() => ({}))) as { voiceName?: string; language?: string };
  const res = await createGeminiLiveEphemeralSession(c.env, body);
  if (!res.ok) {
    return c.json({ ok: false, error: res.error, message: res.message }, res.status);
  }
  return c.json(res);
});

publicRoutes.post('/assistant/elevenlabs-session', async (c) => {
  const ip = getClientIp(c);
  const ipHash = await hashIp(ip);
  const rl = await checkRateLimit(c.env.CACHE_KV, `rl:el_sess:${ipHash}`, 10, 300);
  if (!rl.allowed) {
    return c.json({ ok: false, error: 'RATE_LIMITED', message: 'Too many voice session requests.' }, 429);
  }
  const setting = await c.env.DB.prepare("SELECT value_json FROM site_settings WHERE key = 'assistant_enabled'")
    .first<{ value_json: string }>();
  if (setting && JSON.parse(setting.value_json) === false) {
    return c.json({ ok: false, error: 'ASSISTANT_DISABLED', message: 'AI Assistant is currently disabled.' }, 503);
  }
  const res = await getElevenLabsSignedUrl(c.env);
  if (!res.ok) {
    return c.json({ ok: false, error: res.error, message: res.message }, res.status);
  }
  return c.json({ ok: true, signedUrl: res.signedUrl });
});

publicRoutes.post('/assistant/chat', async (c) => {
  const ip = getClientIp(c);
  const ipHash = await hashIp(ip);
  const rl = await checkRateLimit(c.env.CACHE_KV, `rl:ai:${ipHash}`, 20, 300);
  if (!rl.allowed) {
    return c.json({ ok: false, error: 'RATE_LIMITED', message: 'Assistant rate limit reached.' }, 429);
  }

  const setting = await c.env.DB.prepare("SELECT value_json FROM site_settings WHERE key = 'assistant_enabled'")
    .first<{ value_json: string }>();
  if (setting && JSON.parse(setting.value_json) === false) {
    return c.json({ ok: false, error: 'ASSISTANT_DISABLED', message: 'AI Assistant is currently disabled.' }, 503);
  }

  const body = await c.req.json().catch(() => null);
  const parsed = AIChatRequestSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ ok: false, error: 'VALIDATION_ERROR', issues: parsed.error.issues }, 400);
  }

  const result = await generateAssistantReply(c.env.DB, c.env, parsed.data);

  await c.env.DB.prepare(
    'INSERT INTO ai_usage (id, ip_hash, language, tokens_estimated, provider) VALUES (?, ?, ?, ?, ?)',
  )
    .bind(
      `ai-${randomTokenHex(8)}`,
      ipHash,
      parsed.data.language,
      Math.ceil((parsed.data.message.length + result.reply.length) / 4),
      result.provider,
    )
    .run();

  return c.json({ ok: true, ...result });
});

publicRoutes.post('/assistant/stream', async (c) => {
  const ip = getClientIp(c);
  const ipHash = await hashIp(ip);
  const rl = await checkRateLimit(c.env.CACHE_KV, `rl:ai:${ipHash}`, 20, 300);
  if (!rl.allowed) {
    return c.json({ ok: false, error: 'RATE_LIMITED', message: 'Assistant rate limit reached.' }, 429);
  }
  const setting = await c.env.DB.prepare("SELECT value_json FROM site_settings WHERE key = 'assistant_enabled'")
    .first<{ value_json: string }>();
  if (setting && JSON.parse(setting.value_json) === false) {
    return c.json({ ok: false, error: 'ASSISTANT_DISABLED', message: 'AI Assistant is currently disabled.' }, 503);
  }

  const body = await c.req.json().catch(() => null);
  const parsed = AIChatRequestSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ ok: false, error: 'VALIDATION_ERROR', issues: parsed.error.issues }, 400);
  }

  const result = await generateAssistantReply(c.env.DB, c.env, parsed.data);

  await c.env.DB.prepare(
    'INSERT INTO ai_usage (id, ip_hash, language, tokens_estimated, provider) VALUES (?, ?, ?, ?, ?)',
  )
    .bind(
      `ai-${randomTokenHex(8)}`,
      ipHash,
      parsed.data.language,
      Math.ceil((parsed.data.message.length + result.reply.length) / 4),
      result.provider,
    )
    .run();

  const encoder = new TextEncoder();
  const tokens = result.reply.match(/\S+\s*/g) ?? [result.reply];

  const stream = new ReadableStream({
    async start(controller) {
      controller.enqueue(
        encoder.encode(
          `event: meta\ndata: ${JSON.stringify({
            provider: result.provider,
            providerConfigured: result.providerConfigured,
            disclaimer: result.disclaimer,
            actions: result.actions,
          })}\n\n`,
        ),
      );
      for (const tok of tokens) {
        controller.enqueue(encoder.encode(`event: chunk\ndata: ${JSON.stringify({ delta: tok })}\n\n`));
      }
      controller.enqueue(encoder.encode(`event: done\ndata: ${JSON.stringify({ ok: true })}\n\n`));
      controller.close();
    },
  });

  // Use c.newResponse so outer Hono security + CORS headers are preserved on SSE streams
  return c.newResponse(stream, 200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-store, no-cache, no-transform',
    Connection: 'keep-alive',
  });
});

publicRoutes.post('/assistant/realtime-session', async (c) => {
  const ip = getClientIp(c);
  const ipHash = await hashIp(ip);
  const rl = await checkRateLimit(c.env.CACHE_KV, `rl:rt:${ipHash}`, 10, 300);
  if (!rl.allowed) {
    return c.json({ ok: false, error: 'RATE_LIMITED', message: 'Too many realtime session requests.' }, 429);
  }
  const setting = await c.env.DB.prepare("SELECT value_json FROM site_settings WHERE key = 'assistant_enabled'")
    .first<{ value_json: string }>();
  if (setting && JSON.parse(setting.value_json) === false) {
    return c.json({ ok: false, error: 'ASSISTANT_DISABLED', message: 'AI Assistant is currently disabled.' }, 503);
  }
  const apiKey = c.env.OPENAI_API_KEY || (c.env.AI_PROVIDER === 'openai' ? c.env.AI_API_KEY : undefined);
  if (!apiKey) {
    return c.json(
      {
        ok: false,
        error: 'PROVIDER_NOT_CONFIGURED',
        message:
          'Realtime speech-to-speech voice requires a server-side OPENAI_API_KEY secret. Configure it in Cloudflare Workers to enable low-latency WebRTC voice.',
      },
      503,
    );
  }

  const body = (await c.req.json().catch(() => ({}))) as { voice?: string };
  const model = c.env.OPENAI_REALTIME_MODEL || 'gpt-4o-realtime-preview';
  const voice = body.voice === 'ar-eg-female' || body.voice === 'en-female' ? 'shimmer' : 'ash';

  try {
    const res = await fetch('https://api.openai.com/v1/realtime/sessions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ model, voice }),
      signal: AbortSignal.timeout(8000),
      redirect: 'error',
    });
    if (!res.ok) {
      return c.json({ ok: false, error: 'UPSTREAM_ERROR', message: 'Failed to create realtime session.' }, 502);
    }
    const data = await res.json();
    return c.json({ ok: true, session: data });
  } catch {
    return c.json({ ok: false, error: 'UPSTREAM_UNREACHABLE', message: 'Could not reach realtime voice provider.' }, 502);
  }
});

publicRoutes.post('/analytics/event', async (c) => {
  const ip = getClientIp(c);
  const ipHash = await hashIp(ip);
  const rl = await checkRateLimit(c.env.CACHE_KV, `rl:ev:${ipHash}`, 120, 300);
  if (!rl.allowed) {
    return c.json({ ok: false, error: 'RATE_LIMITED' }, 429);
  }
  const body = await c.req.json().catch(() => null);
  const parsed = AnalyticsEventSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ ok: false, error: 'VALIDATION_ERROR' }, 400);
  }
  await c.env.DB.prepare(
    'INSERT INTO analytics_events (id, event_type, path, metadata_json) VALUES (?, ?, ?, ?)',
  )
    .bind(
      `ev-${randomTokenHex(8)}`,
      parsed.data.eventType,
      parsed.data.path,
      JSON.stringify(parsed.data.metadata ?? {}),
    )
    .run();
  return c.json({ ok: true });
});
