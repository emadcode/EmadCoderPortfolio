import { z } from 'zod';
import { validatePCCompatibility, type PCCompatibilityResult } from './pcCompatibility.js';
import { PC_BUILD_CATEGORIES, VERIFIED_PC_COMPONENTS, VERIFIED_PROFILE } from './seedData.js';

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
  psu: z.string().min(1),
  case: z.string().min(1),
  cooling: z.string().min(1),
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

  if (/(office|study|browsing|مكتب|مذاكرة|دراسة|بسيط)/i.test(q)) {
    targetId = 'essential-office';
  } else if (/(ai|llm|machine learning|cuda|ذكاء اصطناعي|محلي|vram)/i.test(q)) {
    targetId = 'ai-workstation';
  } else if (/(video|edit|render|blend|3d|creator|مونتاج|تصميم|ريندر|صناع المحتوى)/i.test(q)) {
    targetId = 'creator-workstation';
  } else if (/(program|coding|dev|docker|vm|برمجة|تطوير|كود)/i.test(q)) {
    targetId = 'developer-workstation';
  } else if (/(4k|ultra|flagship|enthusiast|custom loop|ألترا|مخصص)/i.test(q)) {
    targetId = /(custom|loop|water|مخصص)/i.test(q) ? 'ultimate-custom' : 'gaming-4k';
  } else if (/(1080p|competitive|esports|fps|فريمات|تنافسي)/i.test(q)) {
    targetId = 'competitive-gaming';
  } else if (/(budget|cheap|entry|اقتصادي|ميزانية)/i.test(q)) {
    targetId = 'budget-gaming';
  } else if (/(1440p|2k|gaming|لعب|جيمنج|العاب|ألعاب)/i.test(q)) {
    targetId = 'gaming-1440p';
  } else if (budgetEgp) {
    if (budgetEgp < 22000) targetId = 'essential-office';
    else if (budgetEgp < 38000) targetId = 'budget-gaming';
    else if (budgetEgp < 58000) targetId = 'competitive-gaming';
    else if (budgetEgp < 95000) targetId = 'gaming-1440p';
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
    psu: byId.get(preset.selection.psu),
    case: byId.get(preset.selection.case),
    cooling: byId.get(preset.selection.cooling),
    accessory: byId.get(preset.selection.accessory),
  });

  const parts = Object.entries(preset.selection).map(([category, id]) => ({
    category,
    name: byId.get(id)?.name ?? id,
  }));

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
      'Verified hardware compatibility only. Live Egyptian retail prices (EGP) and FPS benchmarks are intentionally not fabricated — ask Emad for a current local quote.',
    noteAr:
      'التوافق محسوب فعلياً بمحرك التحقق الهندسي. الأسعار الحالية في مصر ومعدلات الإطارات غير مُختلقة عمداً — تواصل مع عماد لعرض سعر محدّث من السوق.',
  };
}
