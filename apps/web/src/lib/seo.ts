import { EGYPTIAN_MARKET_LAPTOPS, VERIFIED_PC_COMPONENTS } from '@emadcoder/shared';

export const DEFAULT_CANONICAL_ORIGIN = 'https://emadcode.github.io/EmadCoderPortfolio';

export function isIndexableLocation(hostname: string, pathname: string): boolean {
  const host = hostname.toLowerCase();
  if (host === 'emadcoder.com' || host === 'www.emadcoder.com') {
    return true;
  }

  if (host === 'emadcode.github.io') {
    const isPortfolioPath =
      pathname === '/EmadCoderPortfolio' || pathname.startsWith('/EmadCoderPortfolio/');
    const isPreviewPath =
      pathname === '/EmadCoderPortfolio/preview' ||
      pathname.startsWith('/EmadCoderPortfolio/preview/');
    return isPortfolioPath && !isPreviewPath;
  }

  return false;
}

export function buildCanonicalUrl(
  pathname: string,
  canonicalOrigin: string = DEFAULT_CANONICAL_ORIGIN,
): string {
  const cleanOrigin = canonicalOrigin.replace(/\/+$/, '');
  const normalizedPath = pathname.startsWith('/') ? pathname : `/${pathname}`;

  if (normalizedPath === '/' || normalizedPath === '') {
    return `${cleanOrigin}/`;
  }

  let originPath = '';
  try {
    originPath = new URL(cleanOrigin).pathname.replace(/\/+$/, '');
  } catch {
    originPath = '';
  }

  const strippedPath =
    originPath && (normalizedPath === originPath || normalizedPath.startsWith(`${originPath}/`))
      ? normalizedPath.slice(originPath.length) || '/'
      : normalizedPath;

  return strippedPath === '/' ? `${cleanOrigin}/` : `${cleanOrigin}${strippedPath}`;
}

export interface RouteSeoMeta {
  title: string;
  description: string;
}

export function getRouteSeoMeta(pathname: string, lang: 'en' | 'ar'): RouteSeoMeta {
  const clean = pathname.replace(/\/+$/, '') || '/';
  const isAr = lang === 'ar';

  if (clean === '/' || clean === '/EmadCoderPortfolio') {
    return isAr
      ? {
          title: 'عماد كودر | متخصص هاردوير ومطور برمجيات',
          description: 'عماد عبد الحليم أحمد — 10 سنوات في صيانة وتجميع أجهزة الكمبيوتر و3 سنوات في تطوير الويب وبوتات تيليجرام.',
        }
      : {
          title: 'Emad Coder — I Fix. I Build. I Code.',
          description: 'Emad Abdelhalim Ahmed — 10 years in computer hardware & custom PC building, 3 years in web development, Telegram bots, and AI-assisted software.',
        };
  }
  if (clean.endsWith('/about')) {
    return isAr
      ? {
          title: 'عن عماد | EMAD CODER',
          description: 'قصة عماد عبد الحليم أحمد، التعليم (بكالوريوس نظم المعلومات وALX)، والرحلة من الهاردوير إلى البرمجة.',
        }
      : {
          title: 'About Emad | EMAD CODER',
          description: 'Background, B.Sc. Information Systems, ALX learning journey, and 10 years of hands-on hardware to software engineering.',
        };
  }
  if (clean.includes('/projects')) {
    return isAr
      ? {
          title: 'المشاريع | EMAD CODER',
          description: 'مشاريع عماد كودر المنشورة في تطوير الويب وبوتات تيليجرام ومكتبات React.',
        }
      : {
          title: 'Projects | EMAD CODER',
          description: 'Selected software projects and case studies by Emad Coder, including SmartServicesBot, LaRose.js, Noor Al-Quran, and DeepVision.',
        };
  }
  if (clean.endsWith('/hardware')) {
    return isAr
      ? {
          title: 'مُجمّع الكمبيوتر 3D التفاعلي | EMAD CODER',
          description: 'عاين تجميعة الكمبيوتر ثلاثية الأبعاد مع فحص التوافق الهندسي وروابط متاجر السوق المصري الموثقة.',
        }
      : {
          title: '3D PC Configurator & Compatibility | EMAD CODER',
          description: 'Interactive PBR 3D PC Builder with verified compatibility checks, wattage estimates, and Egyptian retailer links.',
        };
  }
  const hwDetailMatch = clean.match(/\/hardware\/([^/]+)$/);
  if (hwDetailMatch) {
    const itemId = decodeURIComponent(hwDetailMatch[1]);
    const comp = VERIFIED_PC_COMPONENTS.find((c) => c.id === itemId && !c.specs.isNoneOption);
    if (comp) {
      return {
        title: `${comp.name} | EMAD CODER`,
        description: isAr ? comp.descriptionAr : comp.descriptionEn,
      };
    }
    const lap = EGYPTIAN_MARKET_LAPTOPS.find((l) => l.id === itemId);
    if (lap) {
      return {
        title: `${lap.name} | EMAD CODER`,
        description: isAr
          ? `${lap.name} (${lap.modelNumber}) — ${lap.specs.cpu} · ${lap.specs.gpu} · ${lap.specs.ram}`
          : `${lap.name} (${lap.modelNumber}) — ${lap.specs.cpu} · ${lap.specs.gpu} · ${lap.specs.ram}`,
      };
    }
    return {
      title: isAr ? 'تفاصيل الهاردوير | EMAD CODER' : 'Hardware Specifications | EMAD CODER',
      description: isAr
        ? 'مواصفات فنية موثقة لقطع الكمبيوتر وأجهزة اللابتوب.'
        : 'Verified technical specifications for PC components and laptops.',
    };
  }
  if (clean.endsWith('/services')) {
    return isAr
      ? {
          title: 'دليل اللابتوب وصيانة الأجهزة في مصر | EMAD CODER',
          description: 'موديلات لابتوب حقيقية متوفرة في مصر بمواصفاتها الدقيقة وإمكانية الترقية ومقارنة روابط المتاجر المصرية.',
        }
      : {
          title: 'Laptop & PC Support — Egypt Market | EMAD CODER',
          description: 'Real laptop models sold in Egypt with exact model specs, upgradeability notes, interactive 3D inspection, and verified retailer links.',
        };
  }
  if (clean.endsWith('/gaming')) {
    return isAr
      ? {
          title: 'الألعاب المفضلة | EMAD CODER',
          description: 'مكتبة الألعاب المفضلة على PlayStation وPC لعماد كودر.',
        }
      : {
          title: 'Favorite Games | EMAD CODER',
          description: "Marvel's Spider-Man 2, Pragmata, God of War, and Resident Evil — Emad Coder's PlayStation and PC favorites.",
        };
  }
  if (clean.endsWith('/os')) {
    return isAr
      ? {
          title: 'EMAD OS | EMAD CODER',
          description: 'تجربة سطح مكتب تفاعلية داخل المتصفح لاستعراض المشاريع والطرفية.',
        }
      : {
          title: 'EMAD OS | EMAD CODER',
          description: 'Interactive browser desktop experience featuring draggable windows, terminal commands, and portfolio modules.',
        };
  }
  if (clean.endsWith('/contact')) {
    return isAr
      ? {
          title: 'تواصل مع عماد | EMAD CODER',
          description: 'تواصل مباشر عبر البريد الإلكتروني أو GitHub أو LinkedIn لمشاريع الويب وبوتات تيليجرام واستشارات الهاردوير.',
        }
      : {
          title: 'Contact | EMAD CODER',
          description: 'Reach Emad Abdelhalim Ahmed directly for custom PC builds, hardware diagnostics, websites, or Telegram bots.',
        };
  }
  if (clean.endsWith('/admin')) {
    return {
      title: isAr ? 'لوحة الإدارة | EMAD CODER' : 'Owner Administration | EMAD CODER',
      description: isAr
        ? 'لوحة إدارة محمية لمالك الموقع.'
        : 'Protected owner administration console.',
    };
  }
  return {
    title: isAr ? 'الصفحة غير موجودة | EMAD CODER' : 'Page Not Found | EMAD CODER',
    description: isAr
      ? 'الصفحة التي تبحث عنها غير متاحة.'
      : 'The requested page could not be found on Emad Coder portfolio.',
  };
}
