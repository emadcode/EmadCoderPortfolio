import { z } from 'zod';
import type {
  ComponentComparisonRow,
  EgyptianLaptopProduct,
  PCCompatibilityResult,
  PCComponentSpec,
  PCWorkloadId,
} from './pcCompatibility.js';
import {
  comparePCComponents,
  recommendBuildByBudgetAndWorkload,
  validatePCCompatibility,
} from './pcCompatibility.js';
import { EGYPTIAN_MARKET_LAPTOPS, PC_BUILD_CATEGORIES, VERIFIED_PC_COMPONENTS, VERIFIED_PROFILE } from './seedData.js';

export type EcoVoiceProviderId = 'gemini_live' | 'elevenlabs' | 'browser_fallback';

export const DEFAULT_GEMINI_LIVE_MODEL = 'gemini-2.5-flash-native-audio-preview-12-2025';

export const GEMINI_LIVE_VOICES = [
  { id: 'Charon', name: 'Charon', gender: 'male', noteEn: 'Informative, calm baritone suitable for technical guides', noteAr: 'صوت رجالي هادئ ومناسب للشرح التقني' },
  { id: 'Puck', name: 'Puck', gender: 'male', noteEn: 'Upbeat, conversational natural pacing', noteAr: 'نبرة محادثة حيوية وطبيعية' },
  { id: 'Fenrir', name: 'Fenrir', gender: 'male', noteEn: 'Clear, expressive voice for demos', noteAr: 'صوت واضح ومعبّر للعروض التفاعلية' },
  { id: 'Kore', name: 'Kore', gender: 'female', noteEn: 'Firm, balanced assistant delivery', noteAr: 'صوت نسائي متزن وواضح' },
  { id: 'Aoede', name: 'Aoede', gender: 'female', noteEn: 'Warm, relaxed conversational cadence', noteAr: 'نبرة دافئة وهادئة للمحادثات' },
] as const;

export const EcoVoiceProfileSchema = z.enum([
  'ar-eg-male',
  'ar-eg-female',
  'en-male',
  'en-female',
]);
export type EcoVoiceProfile = z.infer<typeof EcoVoiceProfileSchema>;

export const ElevenLabsModelIdSchema = z.enum([
  'eleven_flash_v2_5',
  'eleven_multilingual_v2',
]);
export type ElevenLabsModelId = z.infer<typeof ElevenLabsModelIdSchema>;

export const PortraitColorPresetSchema = z.enum([
  'electric-blue',
  'crimson',
  'ice-white',
  'emerald',
  'monochrome',
]);
export type PortraitColorPreset = z.infer<typeof PortraitColorPresetSchema>;

export const PortraitModeSchema = z.enum([
  'hybrid',
  'points',
  'wireframe',
  'photo3d',
  'original',
]);
export type PortraitMode = z.infer<typeof PortraitModeSchema>;

export const EcoVoiceStudioSchema = z.object({
  assistantName: z.string().trim().min(2).max(40).default('E.C.O'),
  voiceId: z.string().trim().min(4).max(80).default('pNInz6obpgDQGcFmaJgB'),
  modelId: ElevenLabsModelIdSchema.default('eleven_flash_v2_5'),
  stability: z.number().min(0).max(1).default(0.45),
  similarityBoost: z.number().min(0).max(1).default(0.78),
  style: z.number().min(0).max(1).default(0.2),
  speed: z.number().min(0.7).max(1.2).default(1.0),
  defaultLanguage: z.enum(['auto', 'ar-EG', 'en']).default('auto'),
  personalityPrompt: z.string().trim().min(10).max(1500),
  welcomeEn: z.string().trim().min(5).max(500),
  welcomeAr: z.string().trim().min(5).max(500),
  dailyCharLimit: z.number().int().min(500).max(500000).default(15000),
  idleTimeoutSec: z.number().int().min(30).max(600).default(120),
  enabled: z.boolean().default(true),
  portraitColorPreset: PortraitColorPresetSchema.default('electric-blue'),
  portraitDefaultMode: PortraitModeSchema.default('hybrid'),
});
export type EcoVoiceStudioConfig = z.infer<typeof EcoVoiceStudioSchema>;

export const CURATED_ELEVENLABS_VOICES = [
  {
    id: 'pNInz6obpgDQGcFmaJgB',
    name: 'Adam — Calm Cinematic Guide',
    category: 'premade',
    language: 'multilingual',
    gender: 'male',
    accent: 'neutral / arabic-capable',
    descriptionEn: 'Deep, calm, measured delivery ideal for an original cinematic portfolio operator.',
    descriptionAr: 'صوت هادئ وواضح ومتزن مناسب لشخصية المساعد الذكي السينمائي.',
    previewUrl: '',
  },
  {
    id: 'onwK4e9ZLuTAKqWW03F9',
    name: 'Daniel — Authoritative English Male',
    category: 'premade',
    language: 'en / multilingual',
    gender: 'male',
    accent: 'british-neutral',
    descriptionEn: 'Composed, articulate English delivery well-suited for technical explanations.',
    descriptionAr: 'صوت إنجليزي هادئ ودقيق مناسب للشرح التقني.',
    previewUrl: '',
  },
  {
    id: 'EXAVITQu4vr4xnSDxMaL',
    name: 'Sarah — Warm Multilingual Female',
    category: 'premade',
    language: 'multilingual',
    gender: 'female',
    accent: 'neutral',
    descriptionEn: 'Warm, clear conversational tone supporting English and Arabic with v2.5 Flash.',
    descriptionAr: 'نبرة دافئة وواضحة تدعم العربية والإنجليزية بنموذج Flash v2.5.',
    previewUrl: '',
  },
  {
    id: 'JBFqnCBsd6RMkjVDRZzb',
    name: 'George — Warm Storyteller Male',
    category: 'premade',
    language: 'multilingual',
    gender: 'male',
    accent: 'british-warm',
    descriptionEn: 'Balanced warm cadence suitable for guiding visitors through projects and PC builds.',
    descriptionAr: 'نبرة متزنة ودافئة لاستعراض المشاريع وتجميعات الكمبيوتر.',
    previewUrl: '',
  },
  {
    id: 'cgSgspJ2msm6clMCkdW9',
    name: 'Jessica — Expressive Assistant Female',
    category: 'premade',
    language: 'multilingual',
    gender: 'female',
    accent: 'american-clear',
    descriptionEn: 'Friendly, modern conversational cadence for interactive website guidance.',
    descriptionAr: 'أداء تفاعلي حديث وواضح لتوجيه الزوار داخل الموقع.',
    previewUrl: '',
  },
] as const;

export const EcoSettingsSchema = z.object({
  assistantName: z.string().trim().min(2).max(40).default('E.C.O'),
  subtitleEn: z.string().trim().min(2).max(120).default('Emad Cognitive Operator'),
  subtitleAr: z.string().trim().min(2).max(120).default('المشغل المعرفي لعماد'),
  defaultVoice: EcoVoiceProfileSchema.default('en-male'),
  welcomeEn: z.string().trim().min(5).max(500),
  welcomeAr: z.string().trim().min(5).max(500),
});
export type EcoSettings = z.infer<typeof EcoSettingsSchema>;

export const EcoKnowledgeEntrySchema = z.object({
  topic: z.string().trim().min(2).max(80).regex(/^[a-z0-9_-]+$/i),
  contentEn: z.string().trim().min(5).max(4000),
  contentAr: z.string().trim().min(5).max(4000),
  isActive: z.boolean().default(true),
});

export const EcoNavTargetSchema = z.enum([
  'home',
  'about',
  'projects',
  'hardware',
  'services',
  'gaming',
  'os',
  'contact',
]);

export const EcoBuildSelectionSchema = z.object({
  cpu: z.string().min(1),
  motherboard: z.string().min(1),
  gpu: z.string().min(1),
  ram: z.string().min(1),
  storage: z.string().min(1),
  hdd: z.string().optional(),
  psu: z.string().min(1),
  case: z.string().min(1),
  cooling: z.string().min(1),
  fans: z.string().optional(),
  accessory: z.string().min(1),
});

/**
 * Strictly allowlisted safe portfolio actions E.C.O may propose or trigger.
 * - No arbitrary JS execution
 * - No admin route access
 * - No unauthorized DB mutations
 * - Build / contact submission always requires explicit user confirmation
 */
export const EcoToolActionSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('navigate_to'),
    target: EcoNavTargetSchema,
    labelEn: z.string().max(80).optional(),
    labelAr: z.string().max(80).optional(),
  }),
  z.object({
    type: z.literal('open_project'),
    slug: z.string().regex(/^[a-z0-9-]+$/).max(80),
  }),
  z.object({
    type: z.literal('open_pc_build'),
    presetId: z.string().regex(/^[a-z0-9-]+$/).max(80),
  }),
  z.object({
    type: z.literal('compare_pc_builds'),
    presetIds: z.array(z.string().regex(/^[a-z0-9-]+$/).max(80)).min(2).max(3),
  }),
  z.object({
    type: z.literal('set_language'),
    language: z.enum(['en', 'ar']),
  }),
  z.object({
    type: z.literal('set_theme'),
    theme: z.enum(['dark', 'light']),
  }),
  z.object({
    type: z.literal('toggle_music'),
    enabled: z.boolean(),
  }),
  z.object({
    type: z.literal('set_audio_levels'),
    master: z.number().min(0).max(1).optional(),
    music: z.number().min(0).max(1).optional(),
    ui: z.number().min(0).max(1).optional(),
    voice: z.number().min(0).max(1).optional(),
    muted: z.boolean().optional(),
  }),
  z.object({
    type: z.literal('open_contact_form'),
    inquiryType: z
      .enum([
        'general',
        'website_development',
        'laptop_troubleshooting',
        'computer_repair',
        'custom_pc_build',
        'technical_support',
      ])
      .optional(),
  }),
  z.object({
    type: z.literal('explain_hardware_compatibility'),
    components: EcoBuildSelectionSchema.partial(),
  }),
  z.object({
    type: z.literal('suggest_pc_build'),
    presetId: z.string().regex(/^[a-z0-9-]+$/).max(80),
    titleEn: z.string().max(120),
    titleAr: z.string().max(120),
    components: EcoBuildSelectionSchema,
    requiresConfirmation: z.literal(true),
  }),
  z.object({
    type: z.literal('reset_3d_camera'),
    scene: z.enum(['hardware', 'hero']),
  }),
  z.object({
    type: z.literal('highlight_3d_part'),
    part: z.enum(['cpu', 'gpu', 'motherboard', 'ram', 'storage', 'psu', 'case', 'cooling']),
  }),
  z.object({
    type: z.literal('set_pc_component'),
    category: z.enum([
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
    ]),
    componentId: z.string().regex(/^[a-z0-9-]+$/).max(80),
  }),
  z.object({
    type: z.literal('toggle_owned_component'),
    category: z.enum([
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
    ]),
    owned: z.boolean(),
    componentName: z.string().max(120).optional(),
  }),
  z.object({
    type: z.literal('update_3d_view'),
    action: z.enum([
      'open_glass',
      'close_glass',
      'explode',
      'assemble',
      'set_camera',
      'set_rgb',
      'reset_camera',
    ]),
    preset: z.enum(['iso', 'front', 'internal', 'rear', 'top']).optional(),
    rgbColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
    rgbMode: z.enum(['static', 'breathing', 'off']).optional(),
  }),
  z.object({
    type: z.literal('set_market'),
    market: z.enum(['eg', 'eu']),
    currency: z.enum(['EGP', 'EUR']),
  }),
  z.object({
    type: z.literal('open_review_videos'),
    query: z.string().trim().min(2).max(120),
    language: z.enum(['en', 'ar', 'all']).optional(),
  }),
  z.object({
    type: z.literal('focus_about_section'),
    section: z.enum(['story', 'journey', 'skills', 'education', 'social']),
    stageSlug: z.string().regex(/^[a-z0-9-]+$/).max(80).optional(),
  }),
  z.object({
    type: z.literal('control_laptop_viewer'),
    laptopId: z.string().regex(/^[a-z0-9-]+$/).max(80).optional(),
    tab: z.enum(['gallery', '3d', 'internals', 'diagram', 'videos']).optional(),
    hotspot: z
      .enum(['display', 'keyboard', 'ports', 'cooling', 'motherboard', 'ram', 'ssd', 'wifi', 'battery', 'speakers'])
      .optional(),
    disassemblyStep: z
      .enum(['assembled', 'cover', 'battery', 'ram', 'ssd', 'wifi', 'cooling', 'motherboard'])
      .optional(),
    thermalMode: z.boolean().optional(),
    compareIds: z.array(z.string().regex(/^[a-z0-9-]+$/).max(80)).min(2).max(4).optional(),
  }),
  z.object({
    type: z.literal('open_hardware_detail'),
    itemId: z.string().regex(/^[a-z0-9-]+$/).max(80),
  }),
]);
export type EcoToolAction = z.infer<typeof EcoToolActionSchema>;

export interface EcoPCRecommendation {
  presetId: string;
  titleEn: string;
  titleAr: string;
  workloadEn: string;
  workloadAr: string;
  selection: z.infer<typeof EcoBuildSelectionSchema>;
  parts: Array<{ category: string; name: string }>;
  compatibility: PCCompatibilityResult;
  detectedBudgetEgp?: number;
  noteEn: string;
  noteAr: string;
}

export const VERIFIED_ECO_KNOWLEDGE = [
  {
    topic: 'identity',
    contentEn: `${VERIFIED_PROFILE.fullNameEn} (EMAD CODER) — 10 years of hands-on PC hardware, custom PC building, Windows installation, and laptop troubleshooting; 3 years of programming, web development, Telegram bots, and AI-assisted development. Holds a Bachelor's degree in Information Systems. Additional learning: ALX (exact program details pending verification).`,
    contentAr: `${VERIFIED_PROFILE.fullNameAr} (EMAD CODER) — 10 سنوات خبرة عملية في صيانة الهاردوير وتجميع أجهزة الكمبيوتر وتثبيت Windows وتشخيص أعطال اللابتوب، و3 سنوات في البرمجة وتطوير الويب وبوتات تيليجرام والتطوير المدعوم بالذكاء الاصطناعي. حاصل على بكالوريوس نظم المعلومات، وتجربة تعلم إضافية في ALX.`,
  },
  {
    topic: 'projects',
    contentEn:
      'Publicly featured projects: SmartServicesBot (digital services platform integrating Telegram bot, web app, admin dashboard, and workflows — https://smartservicesbot.pages.dev/), LaRose.js (JavaScript utility library), and Portfolio showcases. SmartCashGateway is kept strictly private (high-level overview only).',
    contentAr:
      'المشاريع العامة المميزة: SmartServicesBot (منصة خدمات رقمية تجمع بين بوت تيليجرام وموقع ولوحة تحكم — https://smartservicesbot.pages.dev/)، وLaRose.js (مكتبة JavaScript). مشروع SmartCashGateway خاص ولا تُعرض تفاصيله الحساسة للعامة.',
  },
  {
    topic: 'services',
    contentEn:
      'Verified services: Windows installation, driver setup, laptop & PC troubleshooting, system optimization, hardware upgrade assistance (SSD/RAM), custom PC assembly, web development, and Telegram bot automation.',
    contentAr:
      'الخدمات المؤكدة: تثبيت Windows، تعريفات الأجهزة، تشخيص أعطال اللابتوب والكمبيوتر، تحسين الأداء، مساعدات الترقية (SSD/RAM)، تجميع أجهزة PC احترافية، تطوير المواقع، وبوتات تيليجرام.',
  },
  {
    topic: 'gaming',
    contentEn:
      "Favorite games on PC and PlayStation: Marvel's Spider-Man 2, Pragmata, God of War, and the Resident Evil series.",
    contentAr:
      "الألعاب المفضلة على PC و PlayStation: Marvel's Spider-Man 2، Pragmata، God of War، وسلسلة Resident Evil.",
  },
  {
    topic: 'skills',
    contentEn:
      'Verified technical skills span 10 domains: Hardware (custom PC builds, diagnostics, thermals), Operating Systems (Windows installs, drivers), Languages (JavaScript, TypeScript, Python, SQL), Frontend (React, HTML5/CSS3, Tailwind CSS, Three.js, GSAP), Backend (Node.js, Hono, REST APIs), Databases (SQLite, Cloudflare D1), Cloud (Cloudflare Workers, Pages, KV & R2), Automation (Telegram Bot API, workflows), AI (AI-assisted dev, Vibe Coding), and Tools (Git, GitHub, GitHub Actions, Vite).',
    contentAr:
      'المهارات المؤكدة تغطي 10 مجالات: الهاردوير، أنظمة التشغيل (Windows والتعريفات)، لغات البرمجة (JavaScript، TypeScript، Python، SQL)، تطوير الواجهات (React، HTML5/CSS3، Tailwind CSS، Three.js، GSAP)، تطوير الخلفية (Node.js، Hono، REST APIs)، قواعد البيانات (SQLite، Cloudflare D1)، السحابة (Cloudflare Workers، Pages، KV و R2)، الأتمتة (Telegram Bot API)، الذكاء الاصطناعي (Vibe Coding)، وأدوات التطوير (Git، GitHub، GitHub Actions، Vite).',
  },
  {
    topic: 'education',
    contentEn:
      "Education: Bachelor's degree in Information Systems (completed). Additional learning: ALX (exact program name and certification status pending verification).",
    contentAr:
      'التعليم: بكالوريوس نظم المعلومات (مكتمل). تدريب إضافي: تجربة تعلم في ALX (اسم البرنامج وحالة الشهادة قيد التأكيد من المالك).',
  },
  {
    topic: 'contact',
    contentEn: 'Approved public email: emad.abdelhalim.dev@gmail.com | GitHub: https://github.com/emadcode',
    contentAr: 'البريد الإلكتروني الرسمي: emad.abdelhalim.dev@gmail.com | GitHub: https://github.com/emadcode',
  },
] as const;

export function parseBudgetEgp(query: string): number | undefined {
  // Ignore resolution tokens like 1080p, 1440p, 2160p before extracting budget hints
  const cleaned = query.replace(/\b(?:720|1080|1440|2160)p\b/gi, ' ');

  const explicit = cleaned.match(/(\d[\d,\s]*)\s*(egp|le|l\.e\.?|جنيه|ج\.م|الف|ألف|k\b)/i);
  if (explicit) {
    const raw = Number(explicit[1].replace(/[,\s]/g, ''));
    if (Number.isFinite(raw) && raw > 0) {
      if (/(الف|ألف|^k$)/i.test(explicit[2]) && raw < 1000) return Math.round(raw * 1000);
      if (raw >= 5000) return Math.round(raw);
    }
  }

  const fallbackNum = cleaned.match(/\b(\d{4,6})\b/);
  if (fallbackNum) {
    const raw = Number(fallbackNum[1]);
    if (Number.isFinite(raw) && raw >= 5000) return raw;
  }
  return undefined;
}

/**
 * Deterministic, verified Hardware Consultant using the real PC_BUILD_CATEGORIES
 * and validatePCCompatibility() engine. Never fabricates live market prices or FPS benchmarks.
 */
export function recommendPCBuildForQuery(query: string): EcoPCRecommendation {
  const q = query.toLowerCase();
  const budgetEgp = parseBudgetEgp(query);

  let targetId = 'gaming-1440p';
  let inferredWorkload: PCWorkloadId | undefined;

  if (/(office|study|browsing|مكتب|مذاكرة|دراسة|بسيط)/i.test(q)) {
    targetId = 'essential-office';
    inferredWorkload = 'programming';
  } else if (/(ai|llm|machine learning|cuda|ذكاء اصطناعي|محلي|vram)/i.test(q)) {
    targetId = 'ai-workstation';
    inferredWorkload = 'ai';
  } else if (/(video|edit|render|blend|3d|creator|مونتاج|تصميم|ريندر|صناع المحتوى)/i.test(q)) {
    targetId = 'creator-workstation';
    inferredWorkload = 'video_editing';
  } else if (/(stream|streaming|obs|بث|ستريم)/i.test(q)) {
    targetId = 'creator-workstation';
    inferredWorkload = 'streaming';
  } else if (/(program|coding|dev|docker|vm|برمجة|تطوير|كود)/i.test(q)) {
    targetId = 'developer-workstation';
    inferredWorkload = 'programming';
  } else if (/(workstation|محطة عمل)/i.test(q)) {
    targetId = 'developer-workstation';
    inferredWorkload = 'workstation';
  } else if (/(4k|ultra|flagship|enthusiast|custom loop|ألترا|مخصص)/i.test(q)) {
    targetId = /(custom|loop|water|مخصص)/i.test(q) ? 'ultimate-custom' : 'gaming-4k';
    inferredWorkload = 'gaming';
  } else if (/(1080p|competitive|esports|fps|فريمات|تنافسي)/i.test(q)) {
    targetId = 'competitive-gaming';
    inferredWorkload = 'gaming';
  } else if (/(budget|cheap|entry|اقتصادي|ميزانية)/i.test(q)) {
    targetId = 'budget-gaming';
    inferredWorkload = 'gaming';
  } else if (/(1440p|2k|gaming|لعب|جيمنج|العاب|ألعاب)/i.test(q)) {
    targetId = 'gaming-1440p';
    inferredWorkload = 'gaming';
  }

  let budgetNoteEn = '';
  let budgetNoteAr = '';
  if (budgetEgp && inferredWorkload) {
    const budgetMatch = recommendBuildByBudgetAndWorkload(
      budgetEgp,
      inferredWorkload,
      VERIFIED_PC_COMPONENTS,
      PC_BUILD_CATEGORIES,
    );
    // Keep explicit resolution/tier keywords (e.g. 1440p / 4k / AI) if no lower tier exists
    if (!/(1440p|2k|4k|ultra|custom loop)/i.test(q)) {
      targetId = budgetMatch.preset.id;
    }
    if (budgetMatch.withinBudget === false && budgetMatch.preset.id === targetId && budgetMatch.deltaEgp !== null) {
      budgetNoteEn = ` Note: closest compatible preset is ~${budgetMatch.deltaEgp.toLocaleString()} EGP above your ${budgetEgp.toLocaleString()} EGP target.`;
      budgetNoteAr = ` ملاحظة: أقرب تجميعة متوافقة أعلى بحوالي ${budgetMatch.deltaEgp.toLocaleString()} ج.م من ميزانية ${budgetEgp.toLocaleString()} ج.م.`;
    }
  } else if (budgetEgp) {
    if (budgetEgp < 58000) targetId = 'essential-office';
    else if (budgetEgp < 72000) targetId = 'budget-gaming';
    else if (budgetEgp < 92000) targetId = 'competitive-gaming';
    else if (budgetEgp < 120000) targetId = 'gaming-1440p';
    else targetId = 'gaming-4k';
  }

  const preset = PC_BUILD_CATEGORIES.find((p) => p.id === targetId) ?? PC_BUILD_CATEGORIES[3];
  const byId = new Map(VERIFIED_PC_COMPONENTS.map((c) => [c.id, c]));

  const compatibility = validatePCCompatibility({
    cpu: byId.get(preset.selection.cpu),
    motherboard: byId.get(preset.selection.motherboard),
    gpu: byId.get(preset.selection.gpu),
    ram: byId.get(preset.selection.ram),
    storage: byId.get(preset.selection.storage),
    hdd: preset.selection.hdd ? byId.get(preset.selection.hdd) : undefined,
    psu: byId.get(preset.selection.psu),
    case: byId.get(preset.selection.case),
    cooling: byId.get(preset.selection.cooling),
    fans: preset.selection.fans ? byId.get(preset.selection.fans) : undefined,
    accessory: byId.get(preset.selection.accessory),
  });

  const parts = Object.entries(preset.selection).map(([category, id]) => ({
    category,
    name: byId.get(id)?.name ?? id,
  }));

  const priceSummaryEn = compatibility.pricingAvailable
    ? `Total: ${compatibility.estimatedTotalEgp.toLocaleString()} EGP (${compatibility.priceType}).`
    : 'Live Amazon.eg pricing is currently unavailable — no fabricated prices are shown.';
  const priceSummaryAr = compatibility.pricingAvailable
    ? `الإجمالي: ${compatibility.estimatedTotalEgp.toLocaleString()} ج.م (${compatibility.priceType}).`
    : 'أسعار أمازون مصر المباشرة غير متاحة حالياً — لا يتم اختلاق أي أسعار.';

  return {
    presetId: preset.id,
    titleEn: preset.titleEn,
    titleAr: preset.titleAr,
    workloadEn: preset.workloadEn,
    workloadAr: preset.workloadAr,
    selection: preset.selection,
    parts,
    compatibility,
    detectedBudgetEgp: budgetEgp,
    noteEn:
      `${priceSummaryEn}${budgetNoteEn} Compatibility is verified via spec rules; FPS benchmarks are intentionally not fabricated.`,
    noteAr:
      `${priceSummaryAr}${budgetNoteAr} التوافق محسوب فعلياً بمحرك التحقق الهندسي دون اختلاق معدلات إطارات.`,
  };
}

function findMentionedComponents(query: string, components: PCComponentSpec[]): PCComponentSpec[] {
  const q = query.toLowerCase();
  const matches: PCComponentSpec[] = [];
  for (const comp of components) {
    if (comp.specs.isNoneOption) continue;

    // Match motherboard chipset directly (e.g. "B550", "B650", "B760", "Z790")
    if (comp.category === 'motherboard' && comp.specs.chipset) {
      if (q.includes(comp.specs.chipset.toLowerCase())) {
        if (!matches.some((m) => m.id === comp.id)) matches.push(comp);
        continue;
      }
    }

    const tokens = comp.name
      .toLowerCase()
      .replace(/[()×"-]/g, ' ')
      .split(/\s+/)
      .filter(
        (t) =>
          t.length >= 2 &&
          !['nvidia', 'geforce', 'amd', 'radeon', 'intel', 'core', 'gaming', 'wifi', 'ddr4', 'ddr5', 'atx', 'pro', 'plus', '8gb', '12gb', '16gb', '24gb', '32gb', '64gb'].includes(t),
      );
    const coreCode = tokens.find((t) => /\d{3,4}/.test(t));
    if (!coreCode) continue;
    const hasSuper = comp.name.toLowerCase().includes('super');
    const hasTi = /\bti\b/i.test(comp.name);
    if (q.includes(coreCode)) {
      if (coreCode === '4060' && hasTi !== /\bti\b/i.test(q)) continue;
      if (coreCode === '4070' && hasSuper && !q.includes('super')) continue;
      if (!matches.some((m) => m.id === comp.id)) matches.push(comp);
    }
  }
  return matches;
}

export function compareHardwareQuery(
  query: string,
  components: PCComponentSpec[] = VERIFIED_PC_COMPONENTS,
): {
  found: boolean;
  partA?: PCComponentSpec;
  partB?: PCComponentSpec;
  rows: ComponentComparisonRow[];
  noteEn: string;
  noteAr: string;
} {
  const matches = findMentionedComponents(query, components);
  const sameCategory =
    matches.length >= 2
      ? matches.filter((m) => m.category === matches[0].category).slice(0, 2)
      : [];

  if (sameCategory.length < 2) {
    return {
      found: false,
      rows: [],
      noteEn:
        'Specify two CPUs or GPUs from the catalog to compare verified specs (e.g. "Compare RTX 4070 Super vs RX 7800 XT" or "Compare Ryzen 7 7800X3D vs i7-14700K"). Live benchmarks are not fabricated.',
      noteAr:
        'حدد معالجين أو كرتي شاشة من القائمة لمقارنة المواصفات المؤكدة (مثال: "قارن RTX 4070 Super و RX 7800 XT"). لا يتم اختلاق أرقام أداء غير موثقة.',
    };
  }

  const [partA, partB] = sameCategory;
  return {
    found: true,
    partA,
    partB,
    rows: comparePCComponents(partA, partB),
    noteEn:
      'Verified specification comparison only (live Amazon.eg prices are shown only when synced from an authorized provider, and FPS benchmarks are intentionally omitted unless backed by official test data).',
    noteAr:
      'مقارنة مواصفات هندسية مؤكدة فقط (أسعار أمازون مصر المباشرة تُعرض فقط عند توفر مزود معتمد، ولا نختلق معدلات FPS بدون بيانات اختبار رسمية).',
  };
}

export function suggestUpgradeQuery(
  query: string,
  components: PCComponentSpec[] = VERIFIED_PC_COMPONENTS,
): {
  noteEn: string;
  noteAr: string;
  mentioned: PCComponentSpec[];
} {
  const mentioned = findMentionedComponents(query, components);
  const cpu = mentioned.find((m) => m.category === 'cpu');
  const mb = mentioned.find((m) => m.category === 'motherboard');

  if (cpu && mb) {
    const compat = validatePCCompatibility({ cpu, motherboard: mb });
    const issueTextEn = compat.compatible
      ? `${cpu.name} (${cpu.specs.socket}) matches ${mb.name} (${mb.specs.socket}).`
      : compat.issues.map((i) => i.messageEn).join(' ');
    const issueTextAr = compat.compatible
      ? `${cpu.name} (${cpu.specs.socket}) متوافق مع ${mb.name} (${mb.specs.socket}).`
      : compat.issues.map((i) => i.messageAr).join(' ');
    return {
      mentioned,
      noteEn: `${issueTextEn} Verify BIOS version and PSU wattage before upgrading.`,
      noteAr: `${issueTextAr} تأكد من إصدار الـ BIOS وقدرة مزود الطاقة قبل الترقية.`,
    };
  }

  return {
    mentioned,
    noteEn:
      'Upgrade checklist: (1) Move OS to a PCIe NVMe SSD first, (2) upgrade RAM to 32GB dual-channel if multitasking, (3) verify PSU wattage & case GPU length before swapping graphics cards, and (4) confirm socket + BIOS revision before CPU upgrades. Share your current CPU, GPU, PSU, and RAM for exact checks.',
    noteAr:
      'أولوية الترقية الآمنة: (1) نقل النظام لقرص NVMe SSD، (2) رفع الرام إلى 32GB، (3) التأكد من قدرة الباور سبلاي وطول الكيس قبل تغيير كرت الشاشة، (4) مراجعة المقبس وBIOS قبل ترقية المعالج. ابعتلي قطع جهازك الحالية لفحص دقيق.',
  };
}

export function compareLaptopsQuery(
  query: string,
  laptops: EgyptianLaptopProduct[] = EGYPTIAN_MARKET_LAPTOPS,
): {
  found: boolean;
  laptopA?: EgyptianLaptopProduct;
  laptopB?: EgyptianLaptopProduct;
  rows: ComponentComparisonRow[];
  noteEn: string;
  noteAr: string;
} {
  const q = query.toLowerCase();
  const matched: EgyptianLaptopProduct[] = [];
  for (const lap of laptops) {
    const tokens = [
      lap.modelNumber.toLowerCase(),
      ...lap.name
        .toLowerCase()
        .replace(/[()"']/g, ' ')
        .split(/\s+/)
        .filter((t) => t.length >= 3 && !['lenovo', 'dell', 'asus', 'msi', 'apple', 'gen', 'gaming', 'rtx', 'core', 'refurbished', 'workstation'].includes(t)),
    ];
    if (tokens.some((t) => q.includes(t))) {
      if (!matched.some((m) => m.id === lap.id)) matched.push(lap);
    }
  }
  if (matched.length < 2) {
    return {
      found: false,
      rows: [],
      noteEn: 'Name two laptops from the catalog (e.g. "Compare LOQ vs TUF" or "Compare Latitude vs ThinkPad E14").',
      noteAr: 'اذكر موديلين من القائمة للمقارنة (مثال: "قارن LOQ و TUF").',
    };
  }
  const [a, b] = matched;
  const rows: ComponentComparisonRow[] = [
    { labelEn: 'CPU', labelAr: 'المعالج', valueA: a.specs.cpu, valueB: b.specs.cpu },
    { labelEn: 'GPU', labelAr: 'كرت الشاشة', valueA: a.specs.gpu, valueB: b.specs.gpu },
    { labelEn: 'RAM', labelAr: 'الذاكرة', valueA: a.specs.ram, valueB: b.specs.ram },
    { labelEn: 'Storage', labelAr: 'التخزين', valueA: a.specs.storage, valueB: b.specs.storage },
    { labelEn: 'Display', labelAr: 'الشاشة', valueA: `${a.specs.display} (${a.specs.refreshRate})`, valueB: `${b.specs.display} (${b.specs.refreshRate})` },
    { labelEn: 'Battery', labelAr: 'البطارية', valueA: a.specs.battery, valueB: b.specs.battery },
    { labelEn: 'Weight', labelAr: 'الوزن', valueA: a.specs.weight, valueB: b.specs.weight },
  ];
  return {
    found: true,
    laptopA: a,
    laptopB: b,
    rows,
    noteEn: 'Verified manufacturer specs only — live Egypt prices shown when synced from authorized feeds.',
    noteAr: 'مقارنة مواصفات رسمية مؤكدة فقط — الأسعار المباشرة تُعرض عند توفر مزود معتمد.',
  };
}
