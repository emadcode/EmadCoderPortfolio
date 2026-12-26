import { z } from 'zod';

export const LanguageSchema = z.enum(['en', 'ar']);
export type Language = z.infer<typeof LanguageSchema>;

export const PublishStatusSchema = z.enum(['published', 'draft']);
export type PublishStatus = z.infer<typeof PublishStatusSchema>;

export const ContactInquiryTypeSchema = z.enum([
  'general',
  'website_development',
  'laptop_troubleshooting',
  'computer_repair',
  'custom_pc_build',
  'technical_support',
]);

export const ContactRequestSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(180),
  phone: z.string().trim().max(40).optional().default(''),
  inquiryType: ContactInquiryTypeSchema.default('general'),
  subject: z.string().trim().min(3).max(180),
  message: z.string().trim().min(10).max(4000),
  consent: z.literal(true, {
    error: 'Consent is required to submit this form.',
  }),
  turnstileToken: z.string().optional(),
  locale: LanguageSchema.optional().default('en'),
});
export type ContactRequestInput = z.infer<typeof ContactRequestSchema>;

export const ServiceRequestSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(180),
  phone: z.string().trim().max(40).optional().default(''),
  serviceSlug: z.string().trim().min(2).max(100),
  deviceType: z.string().trim().min(2).max(120),
  issueSummary: z.string().trim().min(10).max(4000),
  preferredContact: z.enum(['email', 'whatsapp', 'phone']).default('email'),
  consent: z.literal(true),
  turnstileToken: z.string().optional(),
});
export type ServiceRequestInput = z.infer<typeof ServiceRequestSchema>;

export const PCBuildRequestSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  email: z.string().trim().email().max(180).optional(),
  notes: z.string().trim().max(2000).optional().default(''),
  components: z.object({
    cpuId: z.string().min(1),
    motherboardId: z.string().min(1),
    gpuId: z.string().min(1),
    ramId: z.string().min(1),
    storageId: z.string().min(1),
    hddId: z.string().optional(),
    psuId: z.string().min(1),
    caseId: z.string().min(1),
    coolingId: z.string().min(1),
    fansId: z.string().optional(),
  }),
  requestBuildQuote: z.boolean().optional().default(false),
});
export type PCBuildRequestInput = z.infer<typeof PCBuildRequestSchema>;

export const AIChatRequestSchema = z.object({
  message: z.string().trim().min(1).max(1000),
  language: LanguageSchema.optional().default('en'),
  activeBuild: z.record(z.string(), z.string()).optional(),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(1200),
      }),
    )
    .max(8)
    .optional()
    .default([]),
});
export type AIChatRequestInput = z.infer<typeof AIChatRequestSchema>;

export const AdminLoginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(8).max(200),
});

export const ProjectUpsertSchema = z.object({
  slug: z.string().trim().min(2).max(100).regex(/^[a-z0-9-]+$/),
  titleEn: z.string().trim().min(2).max(160),
  titleAr: z.string().trim().min(2).max(160),
  summaryEn: z.string().trim().min(10).max(500),
  summaryAr: z.string().trim().min(10).max(500),
  problemEn: z.string().trim().max(3000).default(''),
  problemAr: z.string().trim().max(3000).default(''),
  solutionEn: z.string().trim().max(3000).default(''),
  solutionAr: z.string().trim().max(3000).default(''),
  challengesEn: z.string().trim().max(3000).default(''),
  challengesAr: z.string().trim().max(3000).default(''),
  resultsEn: z.string().trim().max(3000).default(''),
  resultsAr: z.string().trim().max(3000).default(''),
  technologies: z.array(z.string()).default([]),
  architectureMermaid: z.string().max(4000).default(''),
  projectStatus: z.enum(['active', 'completed', 'in_progress', 'archived']).default('active'),
  visibility: z.enum(['public', 'private_showcase']).default('public'),
  repoUrl: z
    .string()
    .trim()
    .max(500)
    .refine((v) => !v || /^https:\/\/[^\s]+$/i.test(v), 'Repository URL must use https://')
    .default(''),
  liveUrl: z
    .string()
    .trim()
    .max(500)
    .refine((v) => !v || /^https:\/\/[^\s]+$/i.test(v), 'Live URL must use https://')
    .default(''),
  featured: z.boolean().default(false),
  status: PublishStatusSchema.default('published'),
  displayOrder: z.number().int().min(0).default(0),
});

export const ProfileUpdateSchema = z.object({
  brandName: z.string().trim().min(2).max(80),
  fullNameEn: z.string().trim().min(2).max(120),
  fullNameAr: z.string().trim().min(2).max(120),
  taglinePrimaryEn: z.string().trim().min(2).max(160),
  taglinePrimaryAr: z.string().trim().min(2).max(160),
  taglineSecondaryEn: z.string().trim().min(2).max(200),
  taglineSecondaryAr: z.string().trim().min(2).max(200),
  headlineEn: z.string().trim().min(2).max(200),
  headlineAr: z.string().trim().min(2).max(200),
  bioEn: z.string().trim().min(10).max(4000),
  bioAr: z.string().trim().min(10).max(4000),
  locationEn: z.string().trim().max(120),
  locationAr: z.string().trim().max(120),
  email: z.string().trim().email(),
  hardwareYears: z.number().int().min(0).max(80),
  programmingYears: z.number().int().min(0).max(80),
  age: z.number().int().min(15).max(100),
  birthDate: z
    .string()
    .trim()
    .regex(/^(\d{4}-\d{2}-\d{2})?$/, 'Birth date must be YYYY-MM-DD or empty.')
    .optional()
    .default(''),
  avatarUrl: z
    .string()
    .trim()
    .max(500)
    .refine(
      (v) => !v || /^https:\/\/[^\s]+$/i.test(v) || v.startsWith('/') || v.startsWith('images/'),
      'Avatar URL must be an https:// link or relative images/ path.',
    )
    .default(''),
  cvUrl: z
    .string()
    .trim()
    .max(500)
    .refine(
      (v) => !v || v.startsWith('https://') || v.startsWith('/') || v.startsWith('files/'),
      'CV URL must be an https:// link or relative path.',
    )
    .default(''),
});

export const SkillCategorySchema = z.enum([
  'hardware',
  'operating_systems',
  'languages',
  'frontend',
  'backend',
  'databases',
  'cloud',
  'automation',
  'ai',
  'tools',
]);

export const SkillUpsertSchema = z.object({
  slug: z.string().trim().min(2).max(80).regex(/^[a-z0-9-]+$/),
  nameEn: z.string().trim().min(2).max(120),
  nameAr: z.string().trim().min(2).max(120),
  categorySlug: SkillCategorySchema,
  tier: z.enum(['core', 'project', 'learning']).default('project'),
  displayOrder: z.number().int().min(0).max(999).optional().default(50),
});

export const TimelineUpsertSchema = z.object({
  slug: z.string().trim().min(2).max(80).regex(/^[a-z0-9-]+$/),
  stageLabel: z.string().trim().min(2).max(40),
  titleEn: z.string().trim().min(2).max(160),
  titleAr: z.string().trim().min(2).max(160),
  descriptionEn: z.string().trim().min(10).max(1500),
  descriptionAr: z.string().trim().min(10).max(1500),
  highlightsEn: z.array(z.string().trim().max(240)).max(6).optional().default([]),
  highlightsAr: z.array(z.string().trim().max(240)).max(6).optional().default([]),
  relatedTech: z.array(z.string().trim().max(60)).max(10).optional().default([]),
  objectType: z.enum(['cpu', 'gpu', 'server', 'terminal', 'neural']).optional().default('cpu'),
  displayOrder: z.number().int().min(0).max(999).optional().default(50),
});

export const EducationUpsertSchema = z.object({
  id: z.string().trim().min(2).max(80).regex(/^[a-z0-9_-]+$/i),
  institutionEn: z.string().trim().min(2).max(160),
  institutionAr: z.string().trim().min(2).max(160),
  degreeEn: z.string().trim().min(2).max(200),
  degreeAr: z.string().trim().min(2).max(200),
  verificationStatus: z
    .enum(['completed', 'in_verification', 'confirmed', 'in_progress'])
    .optional()
    .default('confirmed'),
  descriptionEn: z.string().trim().max(1500).optional().default(''),
  descriptionAr: z.string().trim().max(1500).optional().default(''),
  displayOrder: z.number().int().min(0).max(999).optional().default(50),
});

export const SocialLinkUpsertSchema = z.object({
  id: z.string().trim().min(2).max(80).regex(/^[a-z0-9_-]+$/i),
  platform: z.string().trim().min(1).max(60),
  url: z
    .string()
    .trim()
    .url()
    .refine((u) => u.startsWith('https://'), 'Social URL must start with https://'),
  handle: z.string().trim().max(120).optional().default(''),
  displayOrder: z.number().int().min(0).max(999).optional().default(50),
});

export const AnalyticsEventSchema = z.object({
  eventType: z.enum(['page_view', 'project_view', 'section_view', '3d_interaction', 'os_open']),
  path: z.string().trim().min(1).max(240),
  metadata: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).optional(),
});

export const AdminServiceUpsertSchema = z.object({
  slug: z.string().trim().min(2).max(100).regex(/^[a-z0-9-]+$/),
  titleEn: z.string().trim().min(2).max(160),
  titleAr: z.string().trim().min(2).max(160),
  descriptionEn: z.string().trim().max(2000).optional().default(''),
  descriptionAr: z.string().trim().max(2000).optional().default(''),
  category: z.string().trim().min(2).max(60).optional().default('diagnostics'),
});

export const AdminGamingUpsertSchema = z.object({
  slug: z.string().trim().min(2).max(100).regex(/^[a-z0-9-]+$/),
  title: z.string().trim().min(2).max(160),
  platform: z.string().trim().min(2).max(100).optional().default('PlayStation / PC'),
  genre: z.string().trim().min(2).max(100).optional().default('Action'),
  descriptionEn: z.string().trim().max(2000).optional().default(''),
  descriptionAr: z.string().trim().max(2000).optional().default(''),
  accentColor: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/, 'Accent color must be a valid 6-digit hex color.')
    .optional()
    .default('#377DFF'),
});

export const AdminInboxStatusSchema = z.object({
  status: z.enum(['new', 'reviewed', 'replied', 'archived']).default('reviewed'),
});

export const ALLOWED_PUBLIC_SETTING_KEYS = [
  'maintenance_mode',
  'assistant_enabled',
  'os_enabled',
  'gaming_enabled',
  '3d_experiences_enabled',
  'avatar_status',
] as const;

export const AdminSettingsUpdateSchema = z.object({
  settings: z
    .partialRecord(
      z.enum(ALLOWED_PUBLIC_SETTING_KEYS),
      z.union([z.boolean(), z.string().trim().max(120)]),
    )
    .optional(),
  theme: z
    .object({
      default_theme: z.enum(['dark', 'light', 'system']).optional(),
      accent_color: z
        .string()
        .trim()
        .regex(/^#[0-9a-fA-F]{6}$/, 'Accent color must be a valid hex color.')
        .optional(),
      animation_intensity: z.enum(['reduced', 'normal', 'enhanced']).optional(),
      sound_enabled_default: z.boolean().optional(),
      quality_preset: z.enum(['auto', 'performance', 'balanced', 'ultra', 'high', 'low']).optional(),
    })
    .optional(),
});

export const PublicSpeakRequestSchema = z.object({
  text: z.string().trim().min(1).max(1200),
});
