export const VERIFIED_PROFILE = {
  brandName: 'EMAD CODER',
  fullNameEn: 'Emad Abdelhalim Ahmed',
  fullNameAr: 'عماد عبد الحليم أحمد',
  taglinePrimaryEn: 'I Fix. I Build. I Code.',
  taglinePrimaryAr: 'أُصلِح. أبني. أُبرمج.',
  taglineSecondaryEn: 'From Hardware to Digital Worlds.',
  taglineSecondaryAr: 'من عالم الهاردوير إلى العوالم الرقمية.',
  headlineEn: 'Hardware Specialist & AI-Assisted Developer',
  headlineAr: 'متخصص هاردوير ومطور برمجيات مدعوم بالذكاء الاصطناعي',
  bioEn:
    "I've been curious about how computers work since childhood—opening cases, diagnosing what stopped booting, and learning how every component connects. Over the past 10 years I built hands-on experience in computer hardware, custom PC building, laptop troubleshooting, and Windows installations. Alongside my Bachelor's degree in Information Systems and structured learning with ALX (program details pending confirmation), I expanded over the last 3 years into programming, web development, Telegram bot automation, and AI-assisted software development—bridging physical machines and practical digital tools.",
  bioAr:
    'بدأت قصتي مع الكمبيوتر من الفضول في الطفولة—كنت أفتح الأجهزة لأفهم كيف تعمل كل قطعة، وأشخّص الأعطال، وأجرّب أنظمة التشغيل بنفسي. على مدار 10 سنوات بنيت خبرة عملية في هاردوير الكمبيوتر، تجميع الأجهزة الاحترافية، صيانة وتشخيص اللابتوب، وتثبيت Windows. وإلى جانب بكالوريوس نظم المعلومات وتجربتي التعليمية في ALX (تفاصيل البرنامج قيد التأكيد)، توسّعت خلال السنوات الـ 3 الأخيرة في البرمجة وتطوير الويب وبوتات تيليجرام والتطوير بمساعدة الذكاء الاصطناعي—لأجمع بين فهم الأجهزة المادية وبناء حلول رقمية عملية.',
  locationEn: 'Cairo, Egypt',
  locationAr: 'القاهرة، مصر',
  email: 'emad.abdelhalim.dev@gmail.com',
  hardwareYears: 10,
  programmingYears: 3,
  age: 24,
  birthDate: '',
  cvUrl: '',
  githubUsername: 'emadcode',
  avatarUrl: 'images/emad-github-avatar.jpg',
  githubAvatarUrl: 'https://avatars.githubusercontent.com/u/165240908?v=4',
};

/**
 * Calculates age dynamically ONLY when a verified YYYY-MM-DD birth date
 * is configured by the owner; otherwise returns the verified static age.
 */
export function computeVerifiedAge(
  fallbackAge: number,
  birthDate?: string | null,
  referenceDate: Date = new Date(),
): { age: number; isDynamic: boolean } {
  if (!birthDate || !/^\d{4}-\d{2}-\d{2}$/.test(birthDate.trim())) {
    return { age: fallbackAge, isDynamic: false };
  }
  const [yStr, mStr, dStr] = birthDate.trim().split('-');
  const year = Number(yStr);
  const month = Number(mStr);
  const day = Number(dStr);
  if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) {
    return { age: fallbackAge, isDynamic: false };
  }
  const born = new Date(Date.UTC(year, month - 1, day));
  if (
    born.getUTCFullYear() !== year ||
    born.getUTCMonth() !== month - 1 ||
    born.getUTCDate() !== day ||
    born.getTime() > referenceDate.getTime()
  ) {
    return { age: fallbackAge, isDynamic: false };
  }
  let age = referenceDate.getUTCFullYear() - year;
  const monthDiff = referenceDate.getUTCMonth() - (month - 1);
  if (monthDiff < 0 || (monthDiff === 0 && referenceDate.getUTCDate() < day)) {
    age -= 1;
  }
  if (age < 15 || age > 100) return { age: fallbackAge, isDynamic: false };
  return { age, isDynamic: true };
}

export const VERIFIED_SOCIAL_LINKS = [
  { platform: 'GitHub', url: 'https://github.com/emadcode', handle: '@emadcode' },
  { platform: 'LinkedIn', url: 'https://www.linkedin.com/in/emad-abdel-halim-', handle: 'Emad Abdel Halim' },
  { platform: 'X', url: 'https://x.com/Emadcode', handle: '@Emadcode' },
  { platform: 'Instagram', url: 'https://www.instagram.com/emadabdelhailm1/', handle: '@emadabdelhailm1' },
  { platform: 'WhatsApp', url: 'https://wa.me/201028835231', handle: '+20 102 883 5231' },
];

export const SKILL_CATEGORY_META = [
  { slug: 'hardware', nameEn: 'Hardware', nameAr: 'الهاردوير' },
  { slug: 'operating_systems', nameEn: 'Operating Systems', nameAr: 'أنظمة التشغيل' },
  { slug: 'languages', nameEn: 'Programming Languages', nameAr: 'لغات البرمجة' },
  { slug: 'frontend', nameEn: 'Frontend Development', nameAr: 'تطوير الواجهات' },
  { slug: 'backend', nameEn: 'Backend Development', nameAr: 'تطوير الخلفية' },
  { slug: 'databases', nameEn: 'Databases', nameAr: 'قواعد البيانات' },
  { slug: 'cloud', nameEn: 'Cloud Infrastructure', nameAr: 'البنية السحابية' },
  { slug: 'automation', nameEn: 'Automation', nameAr: 'الأتمتة' },
  { slug: 'ai', nameEn: 'Artificial Intelligence', nameAr: 'الذكاء الاصطناعي' },
  { slug: 'tools', nameEn: 'Development Tools', nameAr: 'أدوات التطوير' },
] as const;

export type SkillCategorySlug = (typeof SKILL_CATEGORY_META)[number]['slug'];

// Verified skills only — zero unverified technologies, zero fabricated proficiency percentages.
export const VERIFIED_SKILLS = [
  // 1. Hardware
  { slug: 'computer-hardware', nameEn: 'Computer Hardware', nameAr: 'هاردوير الكمبيوتر', category: 'hardware', tier: 'core' },
  { slug: 'pc-building', nameEn: 'Custom PC Building', nameAr: 'تجميع أجهزة الكمبيوتر', category: 'hardware', tier: 'core' },
  { slug: 'laptop-diagnostics', nameEn: 'Laptop & PC Diagnostics', nameAr: 'تشخيص أعطال اللابتوب والكمبيوتر', category: 'hardware', tier: 'core' },
  { slug: 'upgrades-thermals', nameEn: 'Hardware Upgrades & Thermals', nameAr: 'ترقية القطع والتبريد', category: 'hardware', tier: 'core' },
  // 2. Operating Systems
  { slug: 'windows', nameEn: 'Windows Installation & Setup', nameAr: 'تثبيت وإعداد Windows', category: 'operating_systems', tier: 'core' },
  { slug: 'drivers-firmware', nameEn: 'Drivers & Firmware Tuning', nameAr: 'التعريفات وضبط النظام', category: 'operating_systems', tier: 'core' },
  // 3. Programming Languages
  { slug: 'javascript', nameEn: 'JavaScript', nameAr: 'JavaScript', category: 'languages', tier: 'core' },
  { slug: 'typescript', nameEn: 'TypeScript', nameAr: 'TypeScript', category: 'languages', tier: 'project' },
  { slug: 'python', nameEn: 'Python', nameAr: 'Python', category: 'languages', tier: 'core' },
  { slug: 'sql', nameEn: 'SQL', nameAr: 'SQL', category: 'languages', tier: 'project' },
  // 4. Frontend Development
  { slug: 'react', nameEn: 'React', nameAr: 'React', category: 'frontend', tier: 'project' },
  { slug: 'html-css', nameEn: 'HTML5 & CSS3', nameAr: 'HTML5 و CSS3', category: 'frontend', tier: 'project' },
  { slug: 'tailwindcss', nameEn: 'Tailwind CSS', nameAr: 'Tailwind CSS', category: 'frontend', tier: 'project' },
  { slug: 'threejs', nameEn: 'Three.js / WebGL', nameAr: 'Three.js / WebGL', category: 'frontend', tier: 'project' },
  { slug: 'gsap', nameEn: 'GSAP Motion', nameAr: 'GSAP Motion', category: 'frontend', tier: 'learning' },
  // 5. Backend Development
  { slug: 'nodejs', nameEn: 'Node.js', nameAr: 'Node.js', category: 'backend', tier: 'project' },
  { slug: 'hono', nameEn: 'Hono', nameAr: 'Hono', category: 'backend', tier: 'project' },
  { slug: 'rest-apis', nameEn: 'REST APIs', nameAr: 'REST APIs', category: 'backend', tier: 'project' },
  // 6. Databases
  { slug: 'sqlite', nameEn: 'SQLite', nameAr: 'SQLite', category: 'databases', tier: 'project' },
  { slug: 'cloudflare-d1', nameEn: 'Cloudflare D1', nameAr: 'Cloudflare D1', category: 'databases', tier: 'project' },
  // 7. Cloud Infrastructure
  { slug: 'cloudflare-workers', nameEn: 'Cloudflare Workers', nameAr: 'Cloudflare Workers', category: 'cloud', tier: 'project' },
  { slug: 'cloudflare-pages', nameEn: 'Cloudflare Pages', nameAr: 'Cloudflare Pages', category: 'cloud', tier: 'project' },
  { slug: 'cloudflare-kv-r2', nameEn: 'Cloudflare KV & R2', nameAr: 'Cloudflare KV و R2', category: 'cloud', tier: 'learning' },
  // 8. Automation
  { slug: 'telegram-bots', nameEn: 'Telegram Bot API', nameAr: 'Telegram Bot API', category: 'automation', tier: 'core' },
  { slug: 'workflow-automation', nameEn: 'Workflow Automation', nameAr: 'أتمتة مسارات العمل', category: 'automation', tier: 'project' },
  // 9. Artificial Intelligence
  { slug: 'ai-assisted-dev', nameEn: 'AI-Assisted Development', nameAr: 'التطوير بمساعدة الذكاء الاصطناعي', category: 'ai', tier: 'core' },
  { slug: 'vibe-coding', nameEn: 'Vibe Coding & Rapid Prototyping', nameAr: 'Vibe Coding والنماذج السريعة', category: 'ai', tier: 'core' },
  // 10. Development Tools
  { slug: 'git', nameEn: 'Git', nameAr: 'Git', category: 'tools', tier: 'project' },
  { slug: 'github', nameEn: 'GitHub', nameAr: 'GitHub', category: 'tools', tier: 'project' },
  { slug: 'github-actions', nameEn: 'GitHub Actions', nameAr: 'GitHub Actions', category: 'tools', tier: 'learning' },
  { slug: 'vite', nameEn: 'Vite', nameAr: 'Vite', category: 'tools', tier: 'project' },
];

// Curated public portfolio projects (4 strongest verified public repos out of 30;
// 26 test/tutorial/fork repos excluded for quality).
export const VERIFIED_PROJECTS = [
  {
    slug: 'smart-services-bot',
    titleEn: 'SmartServicesBot',
    titleAr: 'SmartServicesBot — منصة الخدمات الرقمية',
    summaryEn: 'Digital services platform integrating a Telegram bot, web storefront, administration dashboard, and automated workflow handling.',
    summaryAr: 'منصة خدمات رقمية متكاملة تجمع بين بوت تيليجرام، واجهة ويب، لوحة تحكم إدارية، ومسارات عمل مؤتمتة.',
    problemEn: 'Managing digital service orders, customer communications, and fulfillment manually across multiple channels creates delays and operational errors.',
    problemAr: 'إدارة طلبات الخدمات الرقمية والتواصل مع العملاء وتنفيذ الطلبات يدوياً عبر قنوات متعددة يسبب تأخيراً وأخطاء تشغيلية.',
    solutionEn: 'Built an end-to-end automated workflow connecting a Python Telegram bot, web storefront on Cloudflare Pages, real-time admin dashboard, and structured order tracking.',
    solutionAr: 'بناء منظومة مؤتمتة بالكامل تربط بوت تيليجرام ببايثون مع واجهة ويب على Cloudflare Pages ولوحة تحكم لحظية لتتبع الطلبات.',
    challengesEn: 'Synchronizing bot state with web admin actions, handling verification workflows reliably, and keeping latency low.',
    challengesAr: 'مزامنة حالة البوت مع إجراءات لوحة التحكم، وضمان موثوقية التحقق مع سرعة استجابة عالية.',
    resultsEn: 'Unified customer ordering, automated notifications, and streamlined admin fulfillment in one live platform.',
    resultsAr: 'توحيد طلبات العملاء والإشعارات التلقائية وتسهيل إدارة التنفيذ من مكان واحد.',
    technologies: ['Python', 'JavaScript', 'HTML/CSS', 'Telegram Bot API', 'Cloudflare Pages', 'REST APIs'],
    architectureMermaid: 'flowchart LR\n  User[User / Telegram] --> Bot[Telegram Bot]\n  Web[Web Storefront] --> API[Backend API]\n  Bot --> API\n  API --> Admin[Admin Dashboard]\n  API --> DB[(Database)]',
    projectStatus: 'active',
    visibility: 'public',
    repoUrl: 'https://github.com/emadcode/SmartServicesBot',
    liveUrl: 'https://smartservicesbot.pages.dev/',
    previewImage: 'images/projects/smartservicesbot.png',
    featured: true,
    displayOrder: 1,
  },
  {
    slug: 'larose-js',
    titleEn: 'LaRose.js',
    titleAr: 'LaRose.js — مكتبة مكونات React',
    summaryEn: 'Comprehensive React component library featuring 58+ components, 23+ hooks, a theme system, form components, and animations.',
    summaryAr: 'مكتبة مكونات React متكاملة تضم أكثر من 58 مكوناً و23 Hook ونظام ثيمات متكامل وحركات سلسة.',
    problemEn: 'Building consistent, accessible UI primitives across multiple React projects repeatedly slows down product delivery.',
    problemAr: 'إعادة بناء مكونات الواجهة المتناسقة في كل مشروع React يبطئ وتيرة التطوير.',
    solutionEn: 'Created a modular, themeable React component and hook library focused on developer ergonomics and fast rendering.',
    solutionAr: 'تطوير مكتبة مكونات وHooks قابلة للتخصيص والسمات مع تركيز على تجربة المطور والأداء.',
    challengesEn: 'Designing flexible component APIs while keeping bundle overhead minimal.',
    challengesAr: 'تصميم واجهات مكونات مرنة مع الحفاظ على خفة الحزمة البرمجية.',
    resultsEn: 'Publicly available open-source component library on GitHub.',
    resultsAr: 'مكتبة مفتوحة المصدر متاحة للجميع على GitHub.',
    technologies: ['React', 'JavaScript', 'CSS', 'UI Architecture'],
    architectureMermaid: 'flowchart TD\n  Theme[Theme Provider] --> Components[58+ UI Components]\n  Hooks[23+ Custom Hooks] --> Components',
    projectStatus: 'completed',
    visibility: 'public',
    repoUrl: 'https://github.com/emadcode/LaRose.js',
    liveUrl: '',
    previewImage: '',
    featured: true,
    displayOrder: 2,
  },
  {
    slug: 'noor-al-quran',
    titleEn: 'Noor Al-Quran',
    titleAr: 'نور القرآن — منصة قرآنية حديثة',
    summaryEn: 'Modern Quran web platform with audio recitations, Tafsir, and a clean Mushaf reader built with JavaScript and Node.js.',
    summaryAr: 'منصة قرآنية حديثة توفر التلاوات الصوتية والتفسير وقارئ مصحف مريح باستخدام JavaScript و Node.js.',
    problemEn: 'Providing a distraction-free, fast-loading digital Mushaf experience accessible across desktop and mobile.',
    problemAr: 'توفير تجربة قراءة مصحف رقمية سريعة وخالية من التشتيت على الحاسوب والهاتف.',
    solutionEn: 'Built a responsive web reader with structured navigation, audio playback, and Tafsir integration.',
    solutionAr: 'بناء قارئ ويب متجاوب مع تنقل منظم وتشغيل صوتي وتكامل للتفسير.',
    challengesEn: 'Optimizing Arabic typography rendering and audio streaming responsiveness.',
    challengesAr: 'تحسين عرض الخط العربي وسرعة استجابة التشغيل الصوتي.',
    resultsEn: 'Live public web application hosted on GitHub Pages.',
    resultsAr: 'تطبيق ويب متاح للجمهور عبر GitHub Pages.',
    technologies: ['HTML', 'CSS', 'JavaScript', 'Node.js'],
    architectureMermaid: '',
    projectStatus: 'completed',
    visibility: 'public',
    repoUrl: 'https://github.com/emadcode/noor-al-quran',
    liveUrl: 'https://emadcode.github.io/noor-al-quran/',
    previewImage: 'images/projects/noor-al-quran.png',
    featured: true,
    displayOrder: 3,
  },
  {
    slug: 'deep-vision',
    titleEn: 'DeepVision',
    titleAr: 'DeepVision — تجربة رسوميات وفيزياء حركة',
    summaryEn: 'Creative coding experiment showcasing particle systems, motion physics, and real-time text morphing.',
    summaryAr: 'تجربة برمجة إبداعية تستعرض أنظمة الجسيمات وفيزياء الحركة وتحويل النصوص في الوقت الفعلي.',
    problemEn: 'Exploring smooth real-time particle physics and interactive typography in the browser.',
    problemAr: 'استكشاف فيزياء الجسيمات والنصوص التفاعلية في المتصفح بسلاسة.',
    solutionEn: 'Implemented custom particle simulation loops with interactive pointer response.',
    solutionAr: 'تنفيذ محاكاة جسيمات مخصصة تستجيب لحركة المؤشر.',
    challengesEn: 'Maintaining smooth frame rates during dense particle transitions.',
    challengesAr: 'الحفاظ على معدل إطارات سلس أثناء انتقال الجسيمات الكثيفة.',
    resultsEn: 'Public creative coding showcase deployed on GitHub Pages.',
    resultsAr: 'عرض برمجي إبداعي منشور على GitHub Pages.',
    technologies: ['HTML', 'JavaScript', 'Canvas', 'Motion Physics'],
    architectureMermaid: '',
    projectStatus: 'completed',
    visibility: 'public',
    repoUrl: 'https://github.com/emadcode/DeepVision',
    liveUrl: 'https://emadcode.github.io/DeepVision/',
    previewImage: 'images/projects/deep-vision.png',
    featured: true,
    displayOrder: 4,
  },
];

// Private projects remain DRAFT in DB and are NOT displayed publicly until explicit owner approval.
export const DRAFT_PRIVATE_PROJECTS = [
  {
    slug: 'smart-cash-gateway',
    titleEn: 'SmartCashGateway (Draft — Owner Approval Required)',
    titleAr: 'SmartCashGateway (مسودة — بانتظار موافقة المالك)',
    summaryEn: 'Private Android and cloud-based monitoring system kept hidden from public view until description and assets are explicitly approved.',
    summaryAr: 'نظام خاص يبقى مخفياً عن العرض العام حتى اعتماد الوصف والأصول رسمياً من المالك.',
    problemEn: '',
    problemAr: '',
    solutionEn: '',
    solutionAr: '',
    challengesEn: '',
    challengesAr: '',
    resultsEn: '',
    resultsAr: '',
    technologies: ['Kotlin', 'Android', 'Cloudflare Workers'],
    architectureMermaid: '',
    projectStatus: 'active',
    visibility: 'private_showcase',
    repoUrl: '',
    liveUrl: '',
    previewImage: '',
    featured: false,
    displayOrder: 99,
  },
];

export const VERIFIED_SERVICES = [
  {
    slug: 'windows-installation',
    titleEn: 'Windows Installation & Setup',
    titleAr: 'تثبيت وإعداد أنظمة Windows',
    descriptionEn: 'Clean OS installation, partitioning, essential configuration, and stability verification.',
    descriptionAr: 'تثبيت نظيف لنظام Windows، تقسيم الأقراص، الإعداد الأساسي، والتحقق من الاستقرار.',
    category: 'os',
  },
  {
    slug: 'driver-installation',
    titleEn: 'Driver & Firmware Configuration',
    titleAr: 'تثبيت التعريفات وضبط النظام',
    descriptionEn: 'Verified chipset, GPU, audio, and network driver installation for optimal hardware compatibility.',
    descriptionAr: 'تثبيت تعريفات اللوحة الأم وكرت الشاشة والصوت والشبكة لضمان أعلى توافق وأداء.',
    category: 'os',
  },
  {
    slug: 'laptop-troubleshooting',
    titleEn: 'Laptop Troubleshooting',
    titleAr: 'تشخيص وحل أعطال اللابتوب',
    descriptionEn: 'Systematic hardware and software diagnostics for thermal throttling, boot failures, storage, and memory issues.',
    descriptionAr: 'فحص منهجي لأعطال اللابتوب البرمجية والعتادية مثل الحرارة، مشاكل الإقلاع، التخزين، والذاكرة.',
    category: 'diagnostics',
  },
  {
    slug: 'computer-troubleshooting',
    titleEn: 'Desktop PC Troubleshooting',
    titleAr: 'تشخيص أعطال أجهزة الكمبيوتر المكتبية',
    descriptionEn: 'Pinpointing component faults, BSOD causes, power delivery issues, and peripheral conflicts.',
    descriptionAr: 'تحديد أعطال القطع، أسباب الشاشة الزرقاء، مشاكل الطاقة، وتعارضات الملحقات.',
    category: 'diagnostics',
  },
  {
    slug: 'custom-pc-assembly',
    titleEn: 'Custom PC Building & Assembly',
    titleAr: 'تجميع أجهزة الكمبيوتر الاحترافية',
    descriptionEn: 'Component compatibility planning, clean cable management, airflow optimization, and stress testing.',
    descriptionAr: 'تخطيط توافق القطع، تنظيم الكابلات باحترافية، تحسين التبريد، واختبار الضغط.',
    category: 'pc_build',
  },
  {
    slug: 'system-optimization',
    titleEn: 'System Optimization & Upgrades',
    titleAr: 'تحسين الأداء وترقية القطع',
    descriptionEn: 'SSD/RAM upgrade guidance, startup cleanup, thermal monitoring, and workflow tuning.',
    descriptionAr: 'استشارات ترقية الرام وSSD، تنظيف النظام، مراقبة الحرارة، وتحسين سرعة الاستجابة.',
    category: 'upgrade',
  },
  {
    slug: 'website-development',
    titleEn: 'Website & Bot Development',
    titleAr: 'تطوير المواقع وبوتات تيليجرام',
    descriptionEn: 'Modern responsive websites, interactive 3D experiences, Telegram bots, and automation workflows.',
    descriptionAr: 'تطوير مواقع حديثة متجاوبة، تجارب 3D تفاعلية، بوتات تيليجرام، وحلول أتمتة.',
    category: 'software',
  },
];

export const VERIFIED_EDUCATION = [
  {
    id: 'edu-is-bachelor',
    institutionEn: 'Higher Education — Information Systems',
    institutionAr: 'التعليم الجامعي — نظم المعلومات',
    degreeEn: "Bachelor's Degree in Information Systems",
    degreeAr: 'بكالوريوس في نظم المعلومات',
    status: 'completed',
    descriptionEn: 'Academic foundation in databases, software engineering, systems analysis, and information technology.',
    descriptionAr: 'أساس أكاديمي في قواعد البيانات وهندسة البرمجيات وتحليل النظم وتقنية المعلومات.',
  },
  {
    id: 'edu-alx',
    institutionEn: 'ALX',
    institutionAr: 'ALX',
    degreeEn: 'ALX Learning Experience (Program & Certification Status Pending Verification)',
    degreeAr: 'تجربة التعلم في ALX (اسم البرنامج وحالة الشهادة قيد التأكيد من المالك)',
    status: 'in_verification',
    descriptionEn: 'Structured software and technical problem-solving training through ALX.',
    descriptionAr: 'تدريب عملي منظم في البرمجة وحل المشكلات التقنية عبر برنامج ALX.',
  },
];

// Verified 7-stage career progression — zero invented dates or milestones.
export const VERIFIED_TIMELINE = [
  {
    slug: 'computer-hardware',
    stageLabel: 'Hardware',
    domainEn: 'Hardware',
    domainAr: 'الهاردوير',
    titleEn: 'Computer Hardware Foundations',
    titleAr: 'أساسيات هاردوير الكمبيوتر',
    descriptionEn:
      'I started by opening desktop cases out of curiosity—learning how processors, motherboards, memory, storage, and power delivery work together as one physical system.',
    descriptionAr:
      'بدأت رحلتي بفتح أجهزة الكمبيوتر بدافع الفضول لفهم كيف تعمل المعالجات واللوحات الأم والذاكرة والتخزين والطاقة معاً كنظام واحد.',
    highlightsEn: [
      'Component architecture: CPU, GPU, motherboard, RAM, SSD/HDD, and PSU roles',
      'Hands-on experimentation with desktop and laptop hardware layouts',
    ],
    highlightsAr: [
      'فهم معمارية القطع الأساسية: المعالج، كرت الشاشة، اللوحة الأم، الذاكرة، التخزين، ومزود الطاقة',
      'تجربة عملية مباشرة مع مكونات الأجهزة المكتبية والمحمولة',
    ],
    relatedTech: ['Computer Hardware', 'Thermal Architecture'],
    objectType: 'cpu',
  },
  {
    slug: 'pc-building-diagnostics',
    stageLabel: 'PC Building',
    domainEn: 'PC Building',
    domainAr: 'التجميع والتشخيص',
    titleEn: 'Custom PC Building & Diagnostics',
    titleAr: 'تجميع أجهزة الكمبيوتر وتشخيص الأعطال',
    descriptionEn:
      'Over 10 years of practical work, I turned that curiosity into methodical assembly, compatibility planning, thermal tuning, and component-level troubleshooting.',
    descriptionAr:
      'خلال 10 سنوات من العمل التطبيقي، تحوّل هذا الفضول إلى مهارة منهجية في التجميع والتخطيط للتوافق وتحسين التبريد وتشخيص الأعطال بدقة.',
    highlightsEn: [
      'Socket, RAM generation, GPU clearance, and PSU wattage verification',
      'Airflow balancing, clean cable routing, and systematic fault isolation',
    ],
    highlightsAr: [
      'التحقق من توافق المقبس ونوع الذاكرة وأبعاد الكرت وقدرة مزود الطاقة',
      'توازن التبريد وتنظيم الكابلات وعزل الأعطال بشكل منهجي',
    ],
    relatedTech: ['Custom PC Building', 'Laptop & PC Diagnostics'],
    objectType: 'gpu',
  },
  {
    slug: 'os-troubleshooting',
    stageLabel: 'OS',
    domainEn: 'OS',
    domainAr: 'أنظمة التشغيل',
    titleEn: 'Operating Systems & Troubleshooting',
    titleAr: 'أنظمة التشغيل وحل المشكلات',
    descriptionEn:
      'Hardware only performs as well as the system running on it. I developed practical workflows for clean Windows installs, driver verification, storage cloning, and stability fixes.',
    descriptionAr:
      'أداء الهاردوير يعتمد على استقرار النظام. طوّرت خطوات عملية لتثبيت Windows النظيف وضبط التعريفات وتحسين الاستجابة ومعالجة أعطال النظام.',
    highlightsEn: [
      'Clean Windows installation, disk partitioning, and firmware/driver setup',
      'Diagnosing boot failures, BSODs, throttling, and slow startup bottlenecks',
    ],
    highlightsAr: [
      'تثبيت Windows النظيف وتقسيم الأقراص وتثبيت التعريفات الرسمية',
      'تشخيص مشاكل الإقلاع والشاشة الزرقاء وهبوط الأداء الحراري',
    ],
    relatedTech: ['Windows', 'Drivers & Firmware'],
    objectType: 'terminal',
  },
  {
    slug: 'information-systems',
    stageLabel: 'Info Systems',
    domainEn: 'Info Systems',
    domainAr: 'نظم المعلومات',
    titleEn: 'Information Systems Education',
    titleAr: 'بكالوريوس نظم المعلومات',
    descriptionEn:
      "I earned my Bachelor's degree in Information Systems, connecting my hands-on technical instincts with formal foundations in databases, systems analysis, and software design, alongside ALX training (program details pending verification).",
    descriptionAr:
      'حصلت على بكالوريوس نظم المعلومات لأربط خبرتي العملية بأساس أكاديمي في قواعد البيانات وتحليل النظم وهندسة البرمجيات، إلى جانب تجربتي التعليمية في ALX (تفاصيل البرنامج قيد التأكيد).',
    highlightsEn: [
      "Bachelor's Degree in Information Systems — completed",
      'ALX structured software learning — exact program & certification pending verification',
    ],
    highlightsAr: [
      'بكالوريوس في نظم المعلومات — مكتمل',
      'تدريب عملي عبر ALX — اسم البرنامج وحالة الشهادة قيد التأكيد',
    ],
    relatedTech: ['SQL', 'Systems Analysis'],
    objectType: 'server',
  },
  {
    slug: 'programming-web',
    stageLabel: 'Web',
    domainEn: 'Web',
    domainAr: 'تطوير الويب',
    titleEn: 'Programming & Web Development',
    titleAr: 'البرمجة وتطوير الويب',
    descriptionEn:
      'Over 3 years of programming, I moved from understanding machines to building web applications—shipping responsive interfaces, React libraries like LaRose.js, and interactive 3D experiments.',
    descriptionAr:
      'خلال 3 سنوات في البرمجة انتقلت من فهم الأجهزة إلى بناء تطبيقات الويب—تطوير واجهات متجاوبة ومكتبة React مفتوحة المصدر (LaRose.js) وتجارب ويب ثلاثية الأبعاد.',
    highlightsEn: [
      'JavaScript, TypeScript, React, HTML5/CSS3, Tailwind CSS, and Vite',
      'Cloudflare Workers, Pages, D1 SQLite APIs, and interactive Three.js experiences',
    ],
    highlightsAr: [
      'JavaScript وTypeScript وReact وHTML5/CSS3 وTailwind CSS وVite',
      'بناء واجهات API عبر Cloudflare Workers وD1 وتجارب Three.js تفاعلية',
    ],
    relatedTech: ['JavaScript', 'TypeScript', 'React', 'Node.js', 'Three.js'],
    objectType: 'terminal',
  },
  {
    slug: 'automation-bots',
    stageLabel: 'Bots',
    domainEn: 'Bots',
    domainAr: 'البوتات والأتمتة',
    titleEn: 'Automation & Telegram Bots',
    titleAr: 'الأتمتة وبوتات تيليجرام',
    descriptionEn:
      'I focus on eliminating repetitive manual workflows by connecting Telegram bots, web storefronts, REST APIs, and structured databases into cohesive tools like SmartServicesBot.',
    descriptionAr:
      'أركّز على تقليل العمل اليدوي المتكرر عبر ربط بوتات تيليجرام وواجهات الويب وقواعد البيانات معاً في أنظمة عملية مثل منصة SmartServicesBot.',
    highlightsEn: [
      'Python Telegram Bot API workflows synced with web administration panels',
      'Automated order tracking, notifications, and REST API integrations',
    ],
    highlightsAr: [
      'ربط بوتات تيليجرام ببايثون مع لوحات التحكم الإدارية على الويب',
      'أتمتة تتبع الطلبات والإشعارات وتكامل REST APIs',
    ],
    relatedTech: ['Python', 'Telegram Bot API', 'REST APIs'],
    objectType: 'server',
  },
  {
    slug: 'ai-assisted-dev',
    stageLabel: 'AI',
    domainEn: 'AI',
    domainAr: 'الذكاء الاصطناعي',
    titleEn: 'AI-Assisted Software Development',
    titleAr: 'التطوير بمساعدة الذكاء الاصطناعي',
    descriptionEn:
      'Today I combine practical systems thinking with AI-assisted development and Vibe Coding—accelerating prototyping and full-stack delivery while validating architecture, compatibility, and usability.',
    descriptionAr:
      'اليوم أجمع بين التفكير الهندسي العملي والتطوير بمساعدة الذكاء الاصطناعي وVibe Coding لتسريع النماذج الأولية وبناء المشاريع مع مراجعة المعمارية والأداء وتجربة المستخدم.',
    highlightsEn: [
      'Rapid prototyping and full-stack iteration guided by AI workflows',
      'Integrating AI-assisted software workflows and cloud tooling responsibly',
    ],
    highlightsAr: [
      'بناء نماذج وتطبيقات متكاملة بسرعة عبر مسارات عمل مدعومة بالذكاء الاصطناعي',
      'دمج مسارات عمل الذكاء الاصطناعي والخدمات السحابية بضوابط أمان ومعلومات موثقة',
    ],
    relatedTech: ['AI-Assisted Dev', 'Vibe Coding', 'Cloudflare Workers'],
    objectType: 'neural',
  },
];

export const VERIFIED_GAMING_LIBRARY = [
  {
    slug: 'marvels-spider-man-2',
    title: "Marvel's Spider-Man 2",
    platform: 'PlayStation / PC',
    platformAr: 'بلايستيشن / كمبيوتر',
    genre: 'Action-Adventure',
    genreAr: 'أكشن ومغامرات',
    releaseYear: '2023 / 2025',
    releaseStatusEn: 'Released · PS5 (2023) / PC (2025)',
    releaseStatusAr: 'صدرت · PS5 (2023) / PC (2025)',
    artworkOrientation: 'portrait' as const,
    taglineEn: 'Be Greater. Together.',
    taglineAr: 'كن أعظم. معاً.',
    summaryEn: 'Fast-paced traversal, dual-protagonist storytelling, and fluid combat across an expansive New York.',
    summaryAr: 'أكشن ومغامرات سريعة الإيقاع بتجربة تنقل سلسة وقصة ثنائية الأبطال في نيويورك المفتوحة.',
    descriptionEn: 'Fast-paced traversal, dual-protagonist storytelling, and fluid combat across an expansive New York.',
    descriptionAr: 'أكشن ومغامرات سريعة الإيقاع بتجربة تنقل سلسة وقصة ثنائية الأبطال في نيويورك المفتوحة.',
    accentColor: '#E11D48',
    coverImage: 'images/gaming/spiderman2-cover.jpg',
    heroImage: 'images/gaming/spiderman2-hero.jpg',
  },
  {
    slug: 'pragmata',
    title: 'Pragmata',
    platform: 'PlayStation / PC',
    platformAr: 'بلايستيشن / كمبيوتر / Switch 2',
    genre: 'Sci-Fi Action-Adventure',
    genreAr: 'خيال علمي وأكشن ومغامرات',
    releaseYear: '2026',
    releaseStatusEn: 'Released · Apr 2026',
    releaseStatusAr: 'صدرت · أبريل 2026',
    artworkOrientation: 'landscape' as const,
    taglineEn: 'Released April 17, 2026 (Capcom).',
    taglineAr: 'صدرت في 17 أبريل 2026 (Capcom).',
    summaryEn: 'Atmospheric futuristic sci-fi action-adventure from Capcom blending mystery, technology, and cinematic storytelling.',
    summaryAr: 'مغامرة خيال علمي مستقبلية من Capcom تمزج الغموض بالتكنولوجيا المتقدمة والسرد البصري السينمائي.',
    descriptionEn: 'Atmospheric futuristic sci-fi action-adventure from Capcom blending mystery, technology, and cinematic storytelling.',
    descriptionAr: 'مغامرة خيال علمي مستقبلية من Capcom تمزج الغموض بالتكنولوجيا المتقدمة والسرد البصري السينمائي.',
    accentColor: '#377DFF',
    coverImage: 'images/gaming/pragmata-cover.jpg',
    heroImage: 'images/gaming/pragmata-hero.jpg',
  },
  {
    slug: 'god-of-war',
    title: 'God of War',
    platform: 'PlayStation / PC',
    platformAr: 'بلايستيشن / كمبيوتر',
    genre: 'Action-Adventure',
    genreAr: 'أكشن ومغامرات',
    releaseYear: '2018 / 2022',
    releaseStatusEn: 'Released · PS4 (2018) / PC (2022)',
    releaseStatusAr: 'صدرت · PS4 (2018) / PC (2022)',
    artworkOrientation: 'portrait' as const,
    taglineEn: 'Mythological Action Craft.',
    taglineAr: 'ملحمة أكشن أسطورية.',
    summaryEn: 'Cinematic mythological action with weighty combat mechanics and deeply crafted narrative direction.',
    summaryAr: 'ملحمة أكشن سينمائية بقتال عميق وإخراج قصصي مؤثر في العالم الإسكندنافي.',
    descriptionEn: 'Cinematic mythological action with weighty combat mechanics and deeply crafted narrative direction.',
    descriptionAr: 'ملحمة أكشن سينمائية بقتال عميق وإخراج قصصي مؤثر في العالم الإسكندنافي.',
    accentColor: '#2563EB',
    coverImage: 'images/gaming/godofwar-cover.jpg',
    heroImage: 'images/gaming/godofwar-hero.jpg',
  },
  {
    slug: 'resident-evil',
    title: 'Resident Evil Series',
    platform: 'PlayStation / PC',
    platformAr: 'بلايستيشن / كمبيوتر',
    genre: 'Survival Horror',
    genreAr: 'رعب وبقاء',
    releaseYear: 'RE4 Remake',
    releaseStatusEn: 'Series · RE4 Remake (2023)',
    releaseStatusAr: 'سلسلة · ريميك RE4 (2023)',
    artworkOrientation: 'portrait' as const,
    taglineEn: 'Survival. Tension. Precision.',
    taglineAr: 'توتر وبقاء ودقة.',
    summaryEn: 'Iconic survival horror series built on tense atmosphere, resource management, and puzzle solving.',
    summaryAr: 'سلسلة رعب البقاء الشهيرة بأجوائها المتوترة وإدارة الموارد وحل الألغاز.',
    descriptionEn: 'Iconic survival horror series built on tense atmosphere, resource management, and puzzle solving.',
    descriptionAr: 'سلسلة رعب البقاء الشهيرة بأجوائها المتوترة وإدارة الموارد وحل الألغاز.',
    accentColor: '#047857',
    coverImage: 'images/gaming/residentevil-cover.jpg',
    heroImage: 'images/gaming/residentevil-hero.jpg',
  },
];

