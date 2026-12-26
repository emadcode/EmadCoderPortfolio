import {
  DRAFT_PRIVATE_PROJECTS,
  SKILL_CATEGORY_META,
  VERIFIED_EDUCATION,
  VERIFIED_GAMING_LIBRARY,
  VERIFIED_PC_COMPONENTS,
  VERIFIED_PROFILE,
  VERIFIED_PROJECTS,
  VERIFIED_SERVICES,
  VERIFIED_SKILLS,
  VERIFIED_SOCIAL_LINKS,
  VERIFIED_TIMELINE,
} from '@emadcoder/shared';
import { hashPassword } from './security.js';
import type { EnvBindings } from './types.js';

let seededOnce = false;

export async function ensureSeeded(db: D1Database, env?: EnvBindings): Promise<void> {
  if (seededOnce) return;

  const existingProfile = await db.prepare('SELECT id FROM profile WHERE id = ?').bind('owner').first();
  if (!existingProfile) {
    await db
      .prepare(
        `INSERT INTO profile (
          id, brand_name, full_name_en, full_name_ar,
          tagline_primary_en, tagline_primary_ar,
          tagline_secondary_en, tagline_secondary_ar,
          headline_en, headline_ar, bio_en, bio_ar,
          location_en, location_ar, email,
          hardware_years, programming_years, age, github_username
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        'owner',
        VERIFIED_PROFILE.brandName,
        VERIFIED_PROFILE.fullNameEn,
        VERIFIED_PROFILE.fullNameAr,
        VERIFIED_PROFILE.taglinePrimaryEn,
        VERIFIED_PROFILE.taglinePrimaryAr,
        VERIFIED_PROFILE.taglineSecondaryEn,
        VERIFIED_PROFILE.taglineSecondaryAr,
        VERIFIED_PROFILE.headlineEn,
        VERIFIED_PROFILE.headlineAr,
        VERIFIED_PROFILE.bioEn,
        VERIFIED_PROFILE.bioAr,
        VERIFIED_PROFILE.locationEn,
        VERIFIED_PROFILE.locationAr,
        VERIFIED_PROFILE.email,
        VERIFIED_PROFILE.hardwareYears,
        VERIFIED_PROFILE.programmingYears,
        VERIFIED_PROFILE.age,
        VERIFIED_PROFILE.githubUsername,
      )
      .run();

    for (let i = 0; i < VERIFIED_SOCIAL_LINKS.length; i++) {
      const s = VERIFIED_SOCIAL_LINKS[i];
      await db
        .prepare(
          'INSERT OR IGNORE INTO social_links (id, platform, url, handle, display_order) VALUES (?, ?, ?, ?, ?)',
        )
        .bind(`soc-${i + 1}`, s.platform, s.url, s.handle, i + 1)
        .run();
    }

    for (let i = 0; i < SKILL_CATEGORY_META.length; i++) {
      const cat = SKILL_CATEGORY_META[i];
      await db
        .prepare(
          'INSERT OR IGNORE INTO skill_categories (id, slug, name_en, name_ar, display_order) VALUES (?, ?, ?, ?, ?)',
        )
        .bind(`cat-${cat.slug}`, cat.slug, cat.nameEn, cat.nameAr, i + 1)
        .run();
    }

    for (let i = 0; i < VERIFIED_SKILLS.length; i++) {
      const sk = VERIFIED_SKILLS[i];
      await db
        .prepare(
          'INSERT OR IGNORE INTO skills (id, slug, name_en, name_ar, category_slug, tier, display_order) VALUES (?, ?, ?, ?, ?, ?, ?)',
        )
        .bind(`sk-${sk.slug}`, sk.slug, sk.nameEn, sk.nameAr, sk.category, sk.tier, i + 1)
        .run();
    }

    for (const p of VERIFIED_PROJECTS) {
      await db
        .prepare(
          `INSERT OR IGNORE INTO projects (
            id, slug, title_en, title_ar, summary_en, summary_ar,
            problem_en, problem_ar, solution_en, solution_ar,
            challenges_en, challenges_ar, results_en, results_ar,
            technologies_json, architecture_mermaid, project_status, visibility,
            repo_url, live_url, featured, status, display_order
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'published', ?)`,
        )
        .bind(
          `proj-${p.slug}`,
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
          p.displayOrder,
        )
        .run();
    }

    for (const p of DRAFT_PRIVATE_PROJECTS) {
      await db
        .prepare(
          `INSERT OR IGNORE INTO projects (
            id, slug, title_en, title_ar, summary_en, summary_ar,
            problem_en, problem_ar, solution_en, solution_ar,
            challenges_en, challenges_ar, results_en, results_ar,
            technologies_json, architecture_mermaid, project_status, visibility,
            repo_url, live_url, featured, status, display_order
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?)`,
        )
        .bind(
          `proj-${p.slug}`,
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
          0,
          p.displayOrder,
        )
        .run();
    }

    for (let i = 0; i < VERIFIED_SERVICES.length; i++) {
      const sv = VERIFIED_SERVICES[i];
      await db
        .prepare(
          'INSERT OR IGNORE INTO services (id, slug, title_en, title_ar, description_en, description_ar, category, display_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        )
        .bind(`srv-${sv.slug}`, sv.slug, sv.titleEn, sv.titleAr, sv.descriptionEn, sv.descriptionAr, sv.category, i + 1)
        .run();
    }

    for (let i = 0; i < VERIFIED_EDUCATION.length; i++) {
      const ed = VERIFIED_EDUCATION[i];
      await db
        .prepare(
          'INSERT OR IGNORE INTO education (id, institution_en, institution_ar, degree_en, degree_ar, verification_status, description_en, description_ar, display_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        )
        .bind(
          ed.id,
          ed.institutionEn,
          ed.institutionAr,
          ed.degreeEn,
          ed.degreeAr,
          ed.status,
          ed.descriptionEn,
          ed.descriptionAr,
          i + 1,
        )
        .run();
    }

    for (let i = 0; i < VERIFIED_TIMELINE.length; i++) {
      const tl = VERIFIED_TIMELINE[i];
      try {
        await db
          .prepare(
            'INSERT OR IGNORE INTO timeline_events (id, slug, stage_label, title_en, title_ar, description_en, description_ar, object_type, highlights_json, related_tech_json, display_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
          )
          .bind(
            `tl-${tl.slug}`,
            tl.slug,
            tl.stageLabel,
            tl.titleEn,
            tl.titleAr,
            tl.descriptionEn,
            tl.descriptionAr,
            tl.objectType,
            JSON.stringify({ en: tl.highlightsEn, ar: tl.highlightsAr }),
            JSON.stringify(tl.relatedTech),
            i + 1,
          )
          .run();
      } catch {
        await db
          .prepare(
            'INSERT OR IGNORE INTO timeline_events (id, slug, stage_label, title_en, title_ar, description_en, description_ar, object_type, display_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
          )
          .bind(
            `tl-${tl.slug}`,
            tl.slug,
            tl.stageLabel,
            tl.titleEn,
            tl.titleAr,
            tl.descriptionEn,
            tl.descriptionAr,
            tl.objectType,
            i + 1,
          )
          .run();
      }
    }

    for (let i = 0; i < VERIFIED_GAMING_LIBRARY.length; i++) {
      const gm = VERIFIED_GAMING_LIBRARY[i];
      await db
        .prepare(
          'INSERT OR IGNORE INTO gaming_library (id, slug, title, platform, genre, description_en, description_ar, accent_color, display_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        )
        .bind(
          `gm-${gm.slug}`,
          gm.slug,
          gm.title,
          gm.platform,
          gm.genre,
          gm.descriptionEn,
          gm.descriptionAr,
          gm.accentColor,
          i + 1,
        )
        .run();
    }

    for (let i = 0; i < VERIFIED_PC_COMPONENTS.length; i++) {
      const pc = VERIFIED_PC_COMPONENTS[i];
      await db
        .prepare(
          'INSERT OR IGNORE INTO pc_components (id, category, name, brand, description_en, description_ar, specs_json, display_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        )
        .bind(
          pc.id,
          pc.category,
          pc.name,
          pc.brand,
          pc.descriptionEn,
          pc.descriptionAr,
          JSON.stringify(pc.specs),
          i + 1,
        )
        .run();
    }

    await db
      .prepare(
        `INSERT OR IGNORE INTO theme_settings (id, default_theme, accent_color, animation_intensity, sound_enabled_default, quality_preset)
         VALUES ('default', 'dark', '#377DFF', 'normal', 0, 'auto')`,
      )
      .run();

    await db
      .prepare(
        `INSERT OR IGNORE INTO site_settings (key, value_json, is_public) VALUES
         ('maintenance_mode', 'false', 1),
         ('assistant_enabled', 'true', 1),
         ('os_enabled', 'true', 1),
         ('gaming_enabled', 'true', 1),
         ('3d_experiences_enabled', 'true', 1),
         ('avatar_status', '"placeholder_neutral"', 1)`,
      )
      .run();

    await db
      .prepare(
        `INSERT OR IGNORE INTO ai_knowledge_base (id, topic, language, content_en, content_ar) VALUES
         ('kb-identity', 'identity', 'both',
          'Emad Abdelhalim Ahmed (Emad Coder) is a 24-year-old Hardware Specialist and AI-Assisted Developer with 10 years of practical hardware experience and 3 years of programming experience. He holds a Bachelor''s degree in Information Systems and has studied with ALX.',
          'عماد عبد الحليم أحمد (Emad Coder) عمره 24 سنة، متخصص هاردوير ومطور برمجيات مدعوم بالذكاء الاصطناعي بخبرة 10 سنوات في الهاردوير و3 سنوات في البرمجة. حاصل على بكالوريوس نظم المعلومات ودرس في ALX.'),
         ('kb-services', 'services', 'both',
          'Verified services include Windows installation, driver configuration, laptop and desktop troubleshooting, custom PC building, system optimization, and website/Telegram bot development.',
          'الخدمات المتاحة تشمل تثبيت Windows، تعريفات الأجهزة، صيانة وتشخيص أعطال اللابتوب والكمبيوتر، تجميع الأجهزة الاحترافية، تحسين الأداء، وتطوير المواقع وبوتات تيليجرام.'),
         ('kb-projects', 'projects', 'both',
          'Featured projects include SmartServicesBot (digital services platform with Telegram bot, web UI, and admin dashboard), SmartCashGateway (private Android and cloud payment monitoring system), LaRose.js (React component library), Noor Al-Quran, and DeepVision.',
          'أبرز المشاريع: SmartServicesBot (منصة خدمات رقمية ببوت تيليجرام وواجهة ويب ولوحة تحكم)، SmartCashGateway (نظام خاص بأندرويد والسحابة لمراقبة المدفوعات)، مكتبة LaRose.js، نور القرآن، وDeepVision.')`,
      )
      .run();
  }

  // Ensure E.C.O default assistant settings exist (non-destructive V5 migration)
  try {
    await db
      .prepare(
        `INSERT OR IGNORE INTO assistant_settings (id, assistant_name, subtitle_en, subtitle_ar, default_voice, welcome_en, welcome_ar)
         VALUES ('default', 'E.C.O', 'Emad Cognitive Operator', 'المشغل المعرفي لعماد', 'en-male',
          'E.C.O online. Ask about Emad''s hardware experience, software projects, or PC configurations.',
          'أهلاً بك، أنا E.C.O. اسألني عن خبرة عماد في الهاردوير، المشاريع، أو استشارة تجميعة كمبيوتر.')`,
      )
      .run();
  } catch {
    // Migration 0003 not applied yet in older environments
  }

  // Ensure bootstrap admin exists if configured
  const bootstrapEmail = env?.ADMIN_BOOTSTRAP_EMAIL || VERIFIED_PROFILE.email;
  const bootstrapPassword = env?.ADMIN_BOOTSTRAP_PASSWORD;
  if (bootstrapPassword) {
    const existingAdmin = await db
      .prepare('SELECT id FROM admin_users WHERE email = ?')
      .bind(bootstrapEmail)
      .first();
    if (!existingAdmin) {
      const hash = await hashPassword(bootstrapPassword);
      await db
        .prepare(
          'INSERT INTO admin_users (id, email, password_hash, display_name, role) VALUES (?, ?, ?, ?, ?)',
        )
        .bind('admin-owner', bootstrapEmail, hash, 'Emad Coder', 'owner')
        .run();
    }
  }

  seededOnce = true;
}

export function resetSeedFlagForTests(): void {
  seededOnce = false;
}
