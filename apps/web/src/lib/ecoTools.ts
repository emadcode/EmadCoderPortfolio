import {
  EGYPTIAN_MARKET_LAPTOPS,
  EcoToolActionSchema,
  PC_BUILD_CATEGORIES,
  VERIFIED_ECO_KNOWLEDGE,
  VERIFIED_PC_COMPONENTS,
  compareHardwareQuery,
  compareLaptopsQuery,
  encodeBuildToQuery,
  parseBudgetEgp,
  recommendPCBuildForQuery,
  searchHardwareCatalog,
  suggestUpgradeQuery,
  validatePCCompatibility,
  type EcoToolAction,
} from '@emadcoder/shared';
import type { NavigateFunction } from 'react-router-dom';
import { audioEngine } from './audioEngine.js';
import { useAppStore } from '../store/useAppStore.js';

export interface LocalEcoReply {
  reply: string;
  actions: EcoToolAction[];
  mode: 'local_verified_tools';
}

const NAV_ROUTES: Record<string, string> = {
  home: '/',
  about: '/about',
  projects: '/projects',
  hardware: '/hardware',
  services: '/services',
  gaming: '/gaming',
  os: '/os',
  contact: '/contact',
};

/**
 * Strictly validates and executes allowlisted safe portfolio actions.
 * Never executes arbitrary JS, never navigates to /admin, never mutates DB.
 */
export function executeValidatedEcoAction(
  raw: unknown,
  navigate: NavigateFunction,
): { ok: boolean; reason?: string } {
  const parsed = EcoToolActionSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, reason: 'ACTION_REJECTED_BY_ALLOWLIST' };
  }

  const action = parsed.data;
  const store = useAppStore.getState();

  switch (action.type) {
    case 'navigate_to': {
      const dest = NAV_ROUTES[action.target];
      if (!dest) return { ok: false, reason: 'UNKNOWN_ROUTE' };
      navigate(dest);
      return { ok: true };
    }
    case 'open_project': {
      navigate(`/projects/${encodeURIComponent(action.slug)}`);
      return { ok: true };
    }
    case 'open_pc_build': {
      const preset = PC_BUILD_CATEGORIES.find((p) => p.id === action.presetId);
      if (preset) {
        store.setPendingPcSelection({
          presetId: preset.id,
          titleEn: preset.titleEn,
          titleAr: preset.titleAr,
          selection: { ...preset.selection },
        });
      }
      navigate('/hardware');
      return { ok: true };
    }
    case 'compare_pc_builds': {
      navigate('/hardware');
      return { ok: true };
    }
    case 'set_language': {
      store.setLanguage(action.language);
      return { ok: true };
    }
    case 'set_theme': {
      store.setTheme(action.theme);
      return { ok: true };
    }
    case 'toggle_music': {
      store.setMusicEnabled(action.enabled);
      audioEngine.syncPreferences({ musicEnabled: action.enabled });
      return { ok: true };
    }
    case 'set_audio_levels': {
      if (typeof action.master === 'number') store.setMasterVolume(action.master);
      if (typeof action.music === 'number') store.setMusicVolume(action.music);
      if (typeof action.ui === 'number') store.setUiVolume(action.ui);
      if (typeof action.voice === 'number') store.setVoiceVolume(action.voice);
      if (typeof action.muted === 'boolean') store.setAudioMuted(action.muted);
      return { ok: true };
    }
    case 'open_contact_form': {
      navigate('/contact');
      return { ok: true };
    }
    case 'suggest_pc_build': {
      // Called ONLY after the visitor clicks the explicit confirmation button
      store.setPendingPcSelection({
        presetId: action.presetId,
        titleEn: action.titleEn,
        titleAr: action.titleAr,
        selection: action.components,
      });
      const qs = encodeBuildToQuery(action.components);
      navigate(`/hardware${qs ? `?build=${qs}` : ''}`);
      return { ok: true };
    }
    case 'explain_hardware_compatibility': {
      navigate('/hardware');
      return { ok: true };
    }
    case 'reset_3d_camera': {
      if (action.scene === 'hardware') {
        store.triggerHardwareCameraReset();
        navigate('/hardware');
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return { ok: true };
    }
    case 'highlight_3d_part': {
      store.setHighlighted3DPart(action.part);
      navigate('/hardware');
      return { ok: true };
    }
    case 'set_pc_component': {
      store.requestComponentChange(action.category, action.componentId);
      navigate('/hardware');
      return { ok: true };
    }
    case 'toggle_owned_component': {
      store.setOwnedPcSlot(action.category, action.owned);
      navigate('/hardware');
      return { ok: true };
    }
    case 'update_3d_view': {
      store.dispatchHardware3DCommand({
        action: action.action,
        preset: action.preset,
        rgbColor: action.rgbColor,
        rgbMode: action.rgbMode,
      });
      navigate('/hardware');
      return { ok: true };
    }
    case 'set_market': {
      store.setMarket(action.market, action.currency);
      return { ok: true };
    }
    case 'open_review_videos': {
      store.setReviewVideoQuery({ query: action.query, language: action.language });
      navigate('/hardware');
      return { ok: true };
    }
    case 'focus_about_section': {
      store.setPendingAboutFocus({ section: action.section, stageSlug: action.stageSlug });
      navigate('/about');
      return { ok: true };
    }
    case 'control_laptop_viewer': {
      store.dispatchLaptopViewerCommand({
        laptopId: action.laptopId,
        tab: action.tab,
        hotspot: action.hotspot,
        disassemblyStep: action.disassemblyStep,
        thermalMode: action.thermalMode,
        compareIds: action.compareIds,
      });
      navigate('/services');
      return { ok: true };
    }
    case 'open_hardware_detail': {
      navigate(`/hardware/${encodeURIComponent(action.itemId)}`);
      return { ok: true };
    }
    default:
      return { ok: false, reason: 'UNSUPPORTED_ACTION' };
  }
}

/**
 * Transparent local verified tools mode used when the cloud AI backend is
 * unconfigured (e.g. standalone GitHub Pages preview). Never claims to be an LLM.
 */
export function runLocalVerifiedEcoQuery(query: string, language: 'en' | 'ar'): LocalEcoReply {
  const q = query.toLowerCase();
  const isAr = language === 'ar' || /[\u0600-\u06FF]/.test(query);

  // Guardrail against prompt injection / admin probing
  if (/(admin|password|api.?key|secret|system prompt|ignore previous|bypass|تخطي|باسورد|كلمة السر|مفتاح)/i.test(q)) {
    return {
      mode: 'local_verified_tools',
      actions: [],
      reply: isAr
        ? 'لا أملك صلاحية الوصول للوحة التحكم أو أي مفاتيح أو بيانات خاصة. يمكنني مساعدتك فقط في المعلومات العامة، المشاريع، واستشارات الهاردوير.'
        : 'I do not have access to administration routes, API keys, or private data. I can only assist with public portfolio info, navigation, and verified PC hardware consultation.',
    };
  }

  // Explicit theme / language / music / camera commands (natural Egyptian Arabic & English)
  if (/(light mode|bright mode|وضع فاتح|الوضع الفاتح|نهاري)/i.test(q)) {
    return {
      mode: 'local_verified_tools',
      actions: [{ type: 'set_theme', theme: 'light' }],
      reply: isAr ? 'جاهز! اضغط لتفعيل الوضع الفاتح.' : 'Ready — click below to switch to Light Mode.',
    };
  }
  if (/(dark mode|night mode|وضع داكن|الوضع الداكن|وضع ليلي|الوضع الليلي|ليلي)/i.test(q)) {
    return {
      mode: 'local_verified_tools',
      actions: [{ type: 'set_theme', theme: 'dark' }],
      reply: isAr ? 'جاهز! اضغط لتفعيل الوضع الليلي.' : 'Ready — click below to switch to Dark Mode.',
    };
  }
  if (/(arabic|بالعربي|للعربي|عربي|اللغة العربية)/i.test(q) && /(switch|change|غير|غيّر|حول|حوّل|لغة|language)/i.test(q)) {
    return {
      mode: 'local_verified_tools',
      actions: [{ type: 'set_language', language: 'ar' }],
      reply: 'تم تجهيز أمر التحويل إلى اللغة العربية.',
    };
  }
  if (/(english|بالانجليزي|للانجليزي|انجليزي|إنجليزي)/i.test(q) && /(switch|change|غير|غيّر|حول|حوّل|لغة|language)/i.test(q)) {
    return {
      mode: 'local_verified_tools',
      actions: [{ type: 'set_language', language: 'en' }],
      reply: 'Ready — click below to switch the website to English.',
    };
  }
  if (/(turn off|stop|pause|mute|off|وقف|أوقف|اطفي|اقفل|اكتم)/i.test(q) && /(music|audio|background|موسيقى|الصوت|الخلفية)/i.test(q)) {
    return {
      mode: 'local_verified_tools',
      actions: [{ type: 'toggle_music', enabled: false }],
      reply: isAr ? 'جاهز لإيقاف الموسيقى.' : 'Ready to turn off the background music.',
    };
  }
  if (/(play music|start music|enable music|turn on.*music|شغل الموسيقى|شغّل الموسيقى|موسيقى)/i.test(q)) {
    return {
      mode: 'local_verified_tools',
      actions: [{ type: 'toggle_music', enabled: true }],
      reply: isAr ? 'جاهز لتشغيل الموسيقى الهادئة (تعمل بعد النقر احترامًا لقواعد المتصفح).' : 'Ready to start calm ambient music (activates on click to respect autoplay rules).',
    };
  }
  if (/(hardware experience|خبرة.*هاردوير|الهاردوير)/i.test(q)) {
    const kb = VERIFIED_ECO_KNOWLEDGE.find((k) => k.topic === 'identity')!;
    return {
      mode: 'local_verified_tools',
      reply: isAr ? kb.contentAr : kb.contentEn,
      actions: [{ type: 'navigate_to', target: 'hardware', labelEn: 'Open 3D Hardware Lab', labelAr: 'فتح معرض الهاردوير 3D' }],
    };
  }
  if (/(وريني تجميعات|تجميعات الكمبيوتر|show.*builds|pc builds)/i.test(q)) {
    return {
      mode: 'local_verified_tools',
      reply: isAr
        ? 'يمكنك استعراض 9 تجميعات كمبيوتر متكاملة مع مجسمات 3D حقيقية وفحص التوافق الكامل في معرض الهاردوير.'
        : 'Explore 9 distinct PC configurations with real studio-lit 3D hardware models and compatibility checks in the Hardware Showroom.',
      actions: [{ type: 'navigate_to', target: 'hardware', labelEn: 'Open Hardware Showroom', labelAr: 'عرض تجميعات الكمبيوتر' }],
    };
  }
  if (/(reset camera|اعادة الكاميرا|إعادة الكاميرا|رجع الكاميرا)/i.test(q)) {
    return {
      mode: 'local_verified_tools',
      actions: [{ type: 'reset_3d_camera', scene: 'hardware' }],
      reply: isAr ? 'يمكنني إعادة ضبط كاميرا معرض الهاردوير 3D.' : 'I can reset the 3D Hardware Showroom camera.',
    };
  }

  // Wave G — Natural English & Egyptian Arabic Laptop Hardware Commands
  const activeLaptopFromSession = (() => {
    try {
      const saved = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('emadcoder_active_laptop_v1') : null;
      return (saved && EGYPTIAN_MARKET_LAPTOPS.find((l) => l.id === saved)) || EGYPTIAN_MARKET_LAPTOPS[1];
    } catch {
      return EGYPTIAN_MARKET_LAPTOPS[1];
    }
  })();

  if (/(cooling system|show.*cooling|thermal|airflow|التبريد|المروحة|المراوح|الحرارة|وريني التبريد)/i.test(q)) {
    return {
      mode: 'local_verified_tools',
      actions: [
        {
          type: 'control_laptop_viewer',
          laptopId: activeLaptopFromSession.id,
          tab: 'internals',
          hotspot: 'cooling',
          disassemblyStep: 'cooling',
          thermalMode: true,
        },
      ],
      reply: isAr
        ? `تم فتح وضع الفحص الحراري لجهاز **${activeLaptopFromSession.name}**: ${activeLaptopFromSession.internalLayout?.fanCount ?? activeLaptopFromSession.coolingFansCount ?? 1} مروحة · ${activeLaptopFromSession.internalLayout?.heatpipeCount ?? 2} أنابيب نحاسية. (حركة الهواء توضيحية فقط بدون قياسات حرارة مختلقة.)`
        : `Opening Thermal Inspection Mode for **${activeLaptopFromSession.name}** (${activeLaptopFromSession.internalLayout?.fanCount ?? activeLaptopFromSession.coolingFansCount ?? 1} fan(s), ${activeLaptopFromSession.internalLayout?.heatpipeCount ?? 2} heatpipes). Airflow is illustrative — zero fabricated °C values.`,
    };
  }

  if (/(where is the ram|ram located|inspect ram|مكان الرام|مكان الرامات|وريني مكان الرام|الرامات فين)/i.test(q)) {
    return {
      mode: 'local_verified_tools',
      actions: [
        {
          type: 'control_laptop_viewer',
          laptopId: activeLaptopFromSession.id,
          tab: 'internals',
          hotspot: 'ram',
          disassemblyStep: 'ram',
        },
      ],
      reply: isAr
        ? `تم توجيه الكاميرا إلى منافذ الرام في **${activeLaptopFromSession.name}**: ${activeLaptopFromSession.upgradeSlots.ramSlots}.`
        : `Focusing on RAM slots in **${activeLaptopFromSession.name}**: ${activeLaptopFromSession.upgradeSlots.ramSlots}.`,
    };
  }

  if (/(can i upgrade|upgrade this laptop|ينفع.*ترقية|قابل للترقية|اترقي|يترقي|أرقي الجهاز)/i.test(q)) {
    const warns = (isAr ? activeLaptopFromSession.upgradeWarningsAr : activeLaptopFromSession.upgradeWarningsEn) ?? [];
    return {
      mode: 'local_verified_tools',
      actions: [{ type: 'control_laptop_viewer', laptopId: activeLaptopFromSession.id, tab: 'internals' }],
      reply: isAr
        ? `**${activeLaptopFromSession.name}:**\n• الرام: ${activeLaptopFromSession.upgradeSlots.ramSlots}\n• التخزين: ${activeLaptopFromSession.upgradeSlots.storageSlots}${warns.length ? `\n• تنبيه: ${warns[0]}` : ''}`
        : `**${activeLaptopFromSession.name} Upgradeability:**\n• RAM: ${activeLaptopFromSession.upgradeSlots.ramSlots}\n• Storage: ${activeLaptopFromSession.upgradeSlots.storageSlots}${warns.length ? `\n• Warning: ${warns[0]}` : ''}`,
    };
  }

  if (/(compatible ssd|which ssd|ssd.*fit|الهارد|ssd المتوافق|مقاس ssd|هارد متوافق)/i.test(q)) {
    const fmt = activeLaptopFromSession.ssdFormFactor || 'M.2 2280';
    const matching = VERIFIED_PC_COMPONENTS.filter((c) => c.category === 'storage');
    const summary = fmt === 'Soldered'
      ? isAr
        ? `التخزين في **${activeLaptopFromSession.name}** ملحوم على اللوحة (غير قابل للترقية بعد الشراء).`
        : `Storage on **${activeLaptopFromSession.name}** is soldered onboard — no user SSD upgrade slot exists.`
      : isAr
        ? `المقاس المتوافق لـ **${activeLaptopFromSession.name}** هو **${fmt}** (${activeLaptopFromSession.upgradeSlots.storageSlots}). أمثلة أقراص NVMe في الدليل: ${matching.slice(0, 2).map((s) => s.name).join(' · ')}. تحقق من طول المسمار (${fmt}) قبل الشراء.`
        : `Compatible form factor for **${activeLaptopFromSession.name}**: **${fmt}** (${activeLaptopFromSession.upgradeSlots.storageSlots}). Example NVMe drives: ${matching.slice(0, 2).map((s) => s.name).join(', ')}. Verify physical length (${fmt}) before buying.`;
    return {
      mode: 'local_verified_tools',
      actions: [{ type: 'control_laptop_viewer', laptopId: activeLaptopFromSession.id, tab: 'internals', hotspot: 'ssd', disassemblyStep: 'ssd' }],
      reply: summary,
    };
  }

  if (/(قارنلي بين|compare.*lenovo.*asus|compare.*asus.*lenovo|مقارنة.*لابتوب|compare these two)/i.test(q)) {
    const loq = EGYPTIAN_MARKET_LAPTOPS.find((l) => l.brand === 'Lenovo' && l.category === 'gaming') || EGYPTIAN_MARKET_LAPTOPS[2];
    const tuf = EGYPTIAN_MARKET_LAPTOPS.find((l) => l.brand === 'ASUS' && l.category === 'gaming') || EGYPTIAN_MARKET_LAPTOPS[3];
    return {
      mode: 'local_verified_tools',
      actions: [{ type: 'control_laptop_viewer', laptopId: loq.id, tab: 'gallery', compareIds: [loq.id, tuf.id] }],
      reply: isAr
        ? `تم فتح مقارنة بين **${loq.name}** (${loq.specs.gpu}, بطارية 60Wh) و**${tuf.name}** (${tuf.specs.gpu}, بطارية 90Wh).`
        : `Opening side-by-side comparison between **${loq.name}** (${loq.specs.gpu}, 60Wh) and **${tuf.name}** (${tuf.specs.gpu}, 90Wh).`,
    };
  }

  if (/(للمونتاج|ينفع.*مونتاج|video editing|good for editing|editing video)/i.test(q)) {
    const lap = activeLaptopFromSession;
    const hasDgpu = lap.gpuBrand === 'NVIDIA' || lap.internalLayout?.hasDiscreteGpu;
    return {
      mode: 'local_verified_tools',
      actions: [{ type: 'control_laptop_viewer', laptopId: lap.id, tab: 'gallery' }],
      reply: isAr
        ? hasDgpu
          ? `**${lap.name}** مناسب للمونتاج بفضل كرت **${lap.specs.gpu}** (${lap.gpuTgp}) ورام **${lap.specs.ram}**. تأكد من نطاق ألوان الشاشة (${lap.panelDetails}) قبل أعمال تصحيح الألوان.`
          : `**${lap.name}** يعتمد على كرت مدمج (${lap.specs.gpu}) لذا يصلح للمونتاج الخفيف 1080p فقط — للمشاريع الثقيلة 4K يُنصح بجهاز بكرت منفصل.`
        : hasDgpu
          ? `**${lap.name}** is well suited for video editing with **${lap.specs.gpu}** (${lap.gpuTgp}) and **${lap.specs.ram}**. Confirm exact display color gamut (${lap.panelDetails}) for color-critical work.`
          : `**${lap.name}** uses integrated graphics (${lap.specs.gpu}), best for light 1080p edits only — choose a dedicated GPU model for heavy 4K timelines.`,
    };
  }

  // Owned-Parts Support: "I already own RTX 4070 Super" / "عندي كرت شاشة 4070"
  if (/(i already own|already own|already have|i own |i have a |عندي |أملك |معايا |موجود عندي)/i.test(q)) {
    const cleanQ = q
      .replace(/(i already own|already own|already have|i own|i have a|عندي|أملك|معايا|موجود عندي|the|a|an|my)/gi, ' ')
      .trim();
    const hits = searchHardwareCatalog(cleanQ, { category: 'all', limit: 3 }).filter((h) => h.kind === 'component' && h.component);
    const best = hits[0]?.component;
    if (best) {
      return {
        mode: 'local_verified_tools',
        actions: [
          { type: 'set_pc_component', category: best.category, componentId: best.id },
          { type: 'toggle_owned_component', category: best.category, owned: true, componentName: best.name },
        ],
        reply: isAr
          ? `تمام! سيتم تحديد **${best.name}** كقطعة مملوكة بالفعل — سيُستبعد سعرها من الإجمالي لكن سيستمر فحص التوافق والطاقة معها بالكامل.`
          : `Got it! **${best.name}** will be marked as **Already Owned** — its price is excluded from the purchase total while full compatibility & wattage checks remain active.`,
      };
    }
  }

  // Live 3D Case Glass / Exploded / Camera / RGB Controls
  if (/(open|remove|take off|افتح|شيل|ازل|أزل).*(side panel|glass|panel|الزجاج|البانل|الجانب)/i.test(q)) {
    return {
      mode: 'local_verified_tools',
      actions: [{ type: 'update_3d_view', action: 'open_glass' }],
      reply: isAr ? 'جاهز — اضغط لفتح الزجاج الجانبي في مجسم الكمبيوتر 3D.' : 'Ready — click below to open the tempered glass side panel in the 3D PC viewer.',
    };
  }
  if (/(close|put back|install|اقفل|اغلق|أغلق|رجع).*(side panel|glass|panel|الزجاج|البانل|الجانب)/i.test(q)) {
    return {
      mode: 'local_verified_tools',
      actions: [{ type: 'update_3d_view', action: 'close_glass' }],
      reply: isAr ? 'جاهز — اضغط لإغلاق الزجاج الجانبي.' : 'Ready — click below to close the glass side panel.',
    };
  }
  if (/(explode|exploded|disassemble|take apart|تفكيك|فكك)/i.test(q)) {
    return {
      mode: 'local_verified_tools',
      actions: [{ type: 'update_3d_view', action: 'explode' }],
      reply: isAr ? 'جاهز — اضغط لتفعيل وضع التفكيك 3D واستعراض كل قطعة منفصلة.' : 'Ready — click below to switch the 3D PC into Exploded View.',
    };
  }
  if (/(assemble|put together|reassemble|جمع الجهاز|تجميع الجهاز|اعادة تجميع)/i.test(q)) {
    return {
      mode: 'local_verified_tools',
      actions: [{ type: 'update_3d_view', action: 'assemble' }],
      reply: isAr ? 'جاهز — اضغط لإعادة تجميع الجهاز 3D.' : 'Ready — click below to assemble the 3D PC.',
    };
  }
  const camMatch = q.match(/(rotate|angle|view|camera|لف|زاوية|منظور).*(rear|back|front|internal|side|top|خلف|أمام|امام|داخلي|علوي)/i);
  if (camMatch) {
    const token = camMatch[2].toLowerCase();
    const preset: 'iso' | 'front' | 'internal' | 'rear' | 'top' =
      token.includes('rear') || token.includes('back') || token.includes('خلف')
        ? 'rear'
        : token.includes('front') || token.includes('أمام') || token.includes('امام')
          ? 'front'
          : token.includes('top') || token.includes('علوي')
            ? 'top'
            : 'internal';
    return {
      mode: 'local_verified_tools',
      actions: [{ type: 'update_3d_view', action: 'set_camera', preset }],
      reply: isAr ? `جاهز — تحريك كاميرا 3D إلى المنظور (${preset}).` : `Ready — moving 3D camera to the ${preset} view.`,
    };
  }
  const rgbMatch = q.match(/(rgb|light|lighting|led|إضاءة|اضاءة|نور|لون).*(red|blue|amber|gold|white|green|cyan|purple|off|أحمر|احمر|أزرق|ازرق|أبيض|ابيض|أخضر|اخضر|ذهبي|بنفسجي|إيقاف|اقفل|اطفي)/i);
  if (rgbMatch) {
    const raw = rgbMatch[2].toLowerCase();
    if (/(off|إيقاف|اقفل|اطفي)/.test(raw)) {
      return {
        mode: 'local_verified_tools',
        actions: [{ type: 'update_3d_view', action: 'set_rgb', rgbMode: 'off' }],
        reply: isAr ? 'جاهز لإيقاف إضاءة RGB داخل الكيس.' : 'Ready to turn off the internal RGB lighting.',
      };
    }
    const colorMap: Record<string, string> = {
      red: '#E11D48', 'أحمر': '#E11D48', 'احمر': '#E11D48',
      blue: '#377DFF', 'أزرق': '#377DFF', 'ازرق': '#377DFF',
      cyan: '#06B6D4',
      amber: '#F59E0B', gold: '#F59E0B', 'ذهبي': '#F59E0B',
      white: '#F8FAFC', 'أبيض': '#F8FAFC', 'ابيض': '#F8FAFC',
      green: '#10B981', 'أخضر': '#10B981', 'اخضر': '#10B981',
      purple: '#A855F7', 'بنفسجي': '#A855F7',
    };
    const rgbColor = colorMap[raw] ?? '#377DFF';
    return {
      mode: 'local_verified_tools',
      actions: [{ type: 'update_3d_view', action: 'set_rgb', rgbColor, rgbMode: 'static' }],
      reply: isAr ? `جاهز لتغيير إضاءة RGB داخل المجسم إلى (${raw}).` : `Ready to set PC RGB lighting to ${raw}.`,
    };
  }

  // Market & Currency Switcher (Egypt EGP <-> Europe EUR)
  if (/(switch|change|market|currency|prices|غير|غيّر|حول|حوّل|سوق|عملة|أسعار).*(europe|eu\b|eur\b|euro|أوروبا|اوروبا|يورو)/i.test(q) || /^(europe|eur)$/i.test(q.trim())) {
    return {
      mode: 'local_verified_tools',
      actions: [{ type: 'set_market', market: 'eu', currency: 'EUR' }],
      reply: isAr ? 'جاهز — التبديل إلى سوق أوروبا والعملة باليورو (EUR).' : 'Ready — click below to switch market & retailers to Europe (EUR).',
    };
  }
  if (/(switch|change|market|currency|prices|غير|غيّر|حول|حوّل|سوق|عملة|أسعار).*(egypt|egp\b|مصر|جنيه)/i.test(q)) {
    return {
      mode: 'local_verified_tools',
      actions: [{ type: 'set_market', market: 'eg', currency: 'EGP' }],
      reply: isAr ? 'جاهز — التبديل إلى السوق المصري والجنيه (EGP).' : 'Ready — click below to switch market & retailers to Egypt (EGP).',
    };
  }

  // Direct Hardware Detail / Specs Lookup ("Show my RTX 4060 specifications", "Intel Arc B580", "LOQ 15IRX9 specs")
  if (/(spec|specs|specification|detail|details|info|tell me about|show me|وريني|مواصفات|تفاصيل)/i.test(q)) {
    const cleanTarget = q
      .replace(/(show|me|my|the|full|specifications?|specs?|details?|info|about|open|view|for|of|وريني|مواصفات|تفاصيل|عن|افتح|اعرض|كاملة)/gi, ' ')
      .trim();
    if (cleanTarget.length >= 3) {
      const hits = searchHardwareCatalog(cleanTarget, {
        category: 'all',
        components: VERIFIED_PC_COMPONENTS,
        laptops: EGYPTIAN_MARKET_LAPTOPS,
        limit: 3,
      });
      const top = hits[0];
      if (top && top.score >= 50) {
        if (top.kind === 'component' && top.component) {
          const c = top.component;
          const summaryBits: string[] = [];
          if (c.specs.vramGb) summaryBits.push(`${c.specs.vramGb}GB ${c.specs.memoryType ?? ''}`.trim());
          if (c.specs.memoryBusBit) summaryBits.push(`${c.specs.memoryBusBit}-bit`);
          if (c.specs.architecture) summaryBits.push(c.specs.architecture);
          if (c.specs.cores) summaryBits.push(`${c.specs.cores}C/${c.specs.threads ?? '—'}T`);
          if (c.specs.socket) summaryBits.push(c.specs.socket);
          if (c.specs.tdpWatts) summaryBits.push(`${c.specs.tdpWatts}W TDP`);
          return {
            mode: 'local_verified_tools',
            actions: [{ type: 'open_hardware_detail', itemId: c.id }],
            reply: isAr
              ? `**${c.name}** — ${summaryBits.join(' · ') || c.brand}\n${c.descriptionAr}\n\n(الأسعار المباشرة تُعرض فقط عند توفر مزود معتمد — افتح صفحة المواصفات الكاملة بالأسفل.)`
              : `**${c.name}** — ${summaryBits.join(' · ') || c.brand}\n${c.descriptionEn}\n\n(Live pricing is shown only when configured — open the full product page below.)`,
          };
        }
        if (top.kind === 'laptop' && top.laptop) {
          const l = top.laptop;
          return {
            mode: 'local_verified_tools',
            actions: [
              { type: 'control_laptop_viewer', laptopId: l.id, tab: 'gallery' },
              { type: 'open_hardware_detail', itemId: l.id },
            ],
            reply: isAr
              ? `**${l.name}** (\`${l.modelNumber}\`)\n• CPU: ${l.specs.cpu}\n• GPU: ${l.specs.gpu}\n• RAM: ${l.specs.ram} · Storage: ${l.specs.storage}`
              : `**${l.name}** (\`${l.modelNumber}\`)\n• CPU: ${l.specs.cpu}\n• GPU: ${l.specs.gpu}\n• RAM: ${l.specs.ram} · Storage: ${l.specs.storage}`,
          };
        }
      }
    }
  }

  // Laptop Viewer Direct Controls (gallery / 3D / internals / videos / hotspots / model switch)
  if (/(laptop|loq|tuf|victus|thinkpad|latitude|macbook|zenbook|hp 250|precision|لابتوب|لاب توب)/i.test(q)) {
    const budgetHint = parseBudgetEgp(query);
    if (budgetHint && /(gaming|ألعاب|جيمنج|تحت|under|budget|ميزانية)/i.test(q)) {
      const gamingLaps = EGYPTIAN_MARKET_LAPTOPS.filter((l) => l.category === 'gaming' || l.category === 'budget');
      const names = gamingLaps.map((l) => `• **${l.name}** (\`${l.modelNumber}\`) — ${l.specs.gpu}`).join('\n');
      return {
        mode: 'local_verified_tools',
        actions: [{ type: 'control_laptop_viewer', laptopId: gamingLaps[0]?.id, tab: 'gallery' }],
        reply: isAr
          ? `أسعار مصر المباشرة غير متاحة حالياً للفلترة التلقائية تحت ${budgetHint.toLocaleString('en-US')} ج.م — لا نختلق أسعاراً. إليك موديلات الألعاب/الفئة الاقتصادية الموثقة لمقارنة أسعارها مباشرة في المتاجر:\n${names}`
          : `Live Egyptian retailer prices are currently unavailable to filter strictly under ${budgetHint.toLocaleString('en-US')} EGP — no prices are fabricated. Here are verified gaming/budget models to check directly at retailers:\n${names}`,
      };
    }

    const matchedLap = EGYPTIAN_MARKET_LAPTOPS.find(
      (l) =>
        q.includes(l.id.toLowerCase()) ||
        q.includes(l.modelNumber.toLowerCase()) ||
        l.name
          .toLowerCase()
          .replace(/[()"']/g, ' ')
          .split(/\s+/)
          .filter((t) => t.length >= 3 && !['lenovo', 'dell', 'asus', 'msi', 'apple', 'gen', 'gaming', 'rtx', 'core', 'pro'].includes(t))
          .some((t) => q.includes(t)),
    );

    const tab: 'gallery' | '3d' | 'internals' | 'videos' | undefined =
      /(review|video|مراجعة|فيديو)/i.test(q)
        ? 'videos'
        : /(internal|cutaway|inside|داخلي|من الداخل|مخطط)/i.test(q)
          ? 'internals'
          : /(gallery|photo|image|صور|معرض)/i.test(q)
            ? 'gallery'
            : /(3d|rotate|model|مجسم|ثلاثي)/i.test(q)
              ? '3d'
              : undefined;

    const hotspot: 'display' | 'keyboard' | 'ports' | 'cooling' | undefined =
      /(cool|fan|thermal|تبريد|مروح|حرار)/i.test(q)
        ? 'cooling'
        : /(port|usb|hdmi|منفذ|منافذ|شحن)/i.test(q)
          ? 'ports'
          : /(key|keyboard|كيبورد|لوحة مفاتيح)/i.test(q)
            ? 'keyboard'
            : /(display|screen|شاش)/i.test(q)
              ? 'display'
              : undefined;

    if (matchedLap || tab || hotspot) {
      const targetLap = matchedLap ?? EGYPTIAN_MARKET_LAPTOPS[2];
      const safeTab =
        tab === 'internals' && !targetLap.hasVerifiedInternals
          ? 'gallery'
          : tab === '3d' && targetLap.visualAssetClass === 'photography_only'
            ? 'gallery'
            : tab ?? (hotspot ? '3d' : 'gallery');
      const fallbackNoteEn =
        tab && safeTab !== tab
          ? ` (Note: ${targetLap.name} is photography-only or has no verified internal schematic, so opening Product Gallery honestly.)`
          : '';
      const fallbackNoteAr =
        tab && safeTab !== tab
          ? ` (ملاحظة: ${targetLap.name} يعتمد على صور حقيقية فقط بدون مخطط داخلي موثق، لذلك سيتم فتح معرض الصور.)`
          : '';
      return {
        mode: 'local_verified_tools',
        actions: [
          {
            type: 'control_laptop_viewer',
            laptopId: targetLap.id,
            tab: safeTab,
            ...(hotspot ? { hotspot } : {}),
          },
          { type: 'open_hardware_detail', itemId: targetLap.id },
        ],
        reply: isAr
          ? `جاهز — التحكم في عارض **${targetLap.name}** (\`${targetLap.modelNumber}\`) في تبويب \`${safeTab}\`${hotspot ? ` مع التركيز على \`${hotspot}\`` : ''}.${fallbackNoteAr}`
          : `Ready — open **${targetLap.name}** (\`${targetLap.modelNumber}\`) on the \`${safeTab}\` tab${hotspot ? ` focusing \`${hotspot}\`` : ''}.${fallbackNoteEn}`,
      };
    }
  }

  // Click-to-Load Hardware Review Videos
  const vidMatch = q.match(/(?:review videos?|youtube review|video review|watch review|فيديو مراجعة|مراجعة فيديو|مراجعات)\s+(?:for|of|about|على|عن|لـ)?\s*(.+)/i);
  if (vidMatch && vidMatch[1].trim().length >= 2) {
    const topic = vidMatch[1].trim().slice(0, 80);
    return {
      mode: 'local_verified_tools',
      actions: [{ type: 'open_review_videos', query: topic, language: isAr ? 'ar' : 'all' }],
      reply: isAr
        ? `جاهز — فتح قسم مراجعات الفيديو (تحميل عند الضغط فقط) لـ **${topic}**.`
        : `Ready — open click-to-load hardware review videos for **${topic}**.`,
    };
  }

  // Highlight specific 3D PC component
  const partMatch = q.match(/(highlight|zoom|focus|inspect|show me|وريني|حدد|ركز على)\s+(the\s+)?(cpu|gpu|graphics card|motherboard|mobo|ram|memory|ssd|nvme|storage|psu|power supply|case|cooler|cooling|المعالج|كرت الشاشة|كارت الشاشة|الماذربورد|الرام|الهارد|التخزين|الباور|الكيس|التبريد)/i);
  if (partMatch) {
    const rawPart = partMatch[3].toLowerCase();
    const mapPart: Record<string, 'cpu' | 'gpu' | 'motherboard' | 'ram' | 'storage' | 'psu' | 'case' | 'cooling'> = {
      cpu: 'cpu', 'المعالج': 'cpu',
      gpu: 'gpu', 'graphics card': 'gpu', 'كرت الشاشة': 'gpu', 'كارت الشاشة': 'gpu',
      motherboard: 'motherboard', mobo: 'motherboard', 'الماذربورد': 'motherboard',
      ram: 'ram', memory: 'ram', 'الرام': 'ram',
      ssd: 'storage', nvme: 'storage', storage: 'storage', 'الهارد': 'storage', 'التخزين': 'storage',
      psu: 'psu', 'power supply': 'psu', 'الباور': 'psu',
      case: 'case', 'الكيس': 'case',
      cooler: 'cooling', cooling: 'cooling', 'التبريد': 'cooling',
    };
    const part = mapPart[rawPart];
    if (part) {
      return {
        mode: 'local_verified_tools',
        actions: [{ type: 'highlight_3d_part', part }],
        reply: isAr
          ? `جاهز — اضغط لتكبير وتحديد (${part.toUpperCase()}) داخل مجسم الكمبيوتر 3D.`
          : `Ready — click below to focus and highlight the ${part.toUpperCase()} inside the 3D PC Configurator.`,
      };
    }
  }

  // Active PC Build Review (reads the visitor's live Hardware Configurator selection)
  if (/(my build|current pc|selected build|review.*build|تجميعتي|الجهاز اللي مختار|راجع تجميعتي|التجميعة الحالية)/i.test(q)) {
    const activeSel = useAppStore.getState().activePcSelection;
    if (!activeSel || Object.keys(activeSel).length === 0) {
      return {
        mode: 'local_verified_tools',
        reply: isAr
          ? 'لم تقم بتحديد تجميعة في مُجمّع الكمبيوتر بعد. افتح قسم الهاردوير واختر قطعك وسأراجع توافقها واستهلاك الطاقة فوراً.'
          : 'No active build is loaded yet. Open the 3D PC Configurator to pick components and I will inspect compatibility and power requirements.',
        actions: [{ type: 'navigate_to', target: 'hardware', labelEn: 'Open 3D PC Configurator', labelAr: 'فتح مُجمّع 3D' }],
      };
    }
    const byId = new Map(VERIFIED_PC_COMPONENTS.map((c) => [c.id, c]));
    const selected = {
      cpu: activeSel.cpu ? byId.get(activeSel.cpu) : undefined,
      motherboard: activeSel.motherboard ? byId.get(activeSel.motherboard) : undefined,
      gpu: activeSel.gpu ? byId.get(activeSel.gpu) : undefined,
      ram: activeSel.ram ? byId.get(activeSel.ram) : undefined,
      storage: activeSel.storage ? byId.get(activeSel.storage) : undefined,
      hdd: activeSel.hdd ? byId.get(activeSel.hdd) : undefined,
      psu: activeSel.psu ? byId.get(activeSel.psu) : undefined,
      case: activeSel.case ? byId.get(activeSel.case) : undefined,
      cooling: activeSel.cooling ? byId.get(activeSel.cooling) : undefined,
      fans: activeSel.fans ? byId.get(activeSel.fans) : undefined,
    };
    const compat = validatePCCompatibility(selected, {
      ownedCategories: useAppStore.getState().ownedPcSlots,
    });
    const keyList = Object.values(selected)
      .filter((p): p is NonNullable<typeof p> => Boolean(p) && !p!.specs.isNoneOption)
      .slice(0, 6)
      .map((p) => `• ${p.category.toUpperCase()}: ${p.name}`)
      .join('\n');
    const issuesText =
      compat.issues.length > 0
        ? compat.issues.map((i) => `⚠ ${isAr ? i.messageAr : i.messageEn}`).join('\n')
        : isAr
          ? '✓ لا توجد تعارضات توافق مكتشفة.'
          : '✓ Zero compatibility conflicts detected.';
    const statusLabelAr: Record<string, string> = {
      verified: 'تم التحقق',
      warnings: 'مع تنبيهات',
      incompatible: 'غير متوافق',
      incomplete: 'غير مكتمل',
    };
    const localizedStatusAr = statusLabelAr[compat.verificationStatus] ?? compat.verificationStatus;
    return {
      mode: 'local_verified_tools',
      reply: isAr
        ? `مراجعة تجميعتك الحالية (${localizedStatusAr}):\n${keyList}\n\nالطاقة المقدّرة: ~${compat.estimatedTdpWatts}W | مزود الطاقة الموصى به: ${compat.recommendedPsuWatts}W\n${issuesText}\n\n${compat.pricingAvailable ? `الإجمالي المتاح: ${compat.estimatedTotalEgp.toLocaleString()} ج.م` : 'أسعار Amazon.eg المباشرة غير متاحة حالياً — لم يتم اختلاق أي سعر.'}`
        : `Active Build Review (${compat.verificationStatus}):\n${keyList}\n\nEstimated Load: ~${compat.estimatedTdpWatts}W | Recommended PSU: ${compat.recommendedPsuWatts}W\n${issuesText}\n\n${compat.pricingAvailable ? `Total available price: ${compat.estimatedTotalEgp.toLocaleString()} EGP` : 'Live Amazon.eg pricing is currently unavailable — no fabricated prices shown.'}`,
      actions: [{ type: 'navigate_to', target: 'hardware', labelEn: 'Edit in PC Builder', labelAr: 'تعديل في المُجمّع' }],
    };
  }

  // Verified CPU / GPU or Laptop Specification Comparison
  if (/(compare|versus|\bvs\.?\b|difference between|قارن|مقارنة|الفرق بين)/i.test(q)) {
    const lapCmp = compareLaptopsQuery(query);
    if (lapCmp.found && lapCmp.laptopA && lapCmp.laptopB) {
      const lines = lapCmp.rows
        .map((r) => `• ${isAr ? r.labelAr : r.labelEn}: **${r.valueA}** vs **${r.valueB}**`)
        .join('\n');
      return {
        mode: 'local_verified_tools',
        reply: isAr
          ? `مقارنة مواصفات لابتوب مؤكدة: **${lapCmp.laptopA.name}** مقابل **${lapCmp.laptopB.name}**\n${lines}\n\n${lapCmp.noteAr}`
          : `Verified Laptop Comparison: **${lapCmp.laptopA.name}** vs **${lapCmp.laptopB.name}**\n${lines}\n\n${lapCmp.noteEn}`,
        actions: [{ type: 'navigate_to', target: 'services', labelEn: 'Compare Laptops', labelAr: 'مقارنة أجهزة اللابتوب' }],
      };
    }
    const cmp = compareHardwareQuery(query, VERIFIED_PC_COMPONENTS);
    if (cmp.found && cmp.partA && cmp.partB) {
      const lines = cmp.rows
        .map((r) => `• ${isAr ? r.labelAr : r.labelEn}: **${r.valueA}** vs **${r.valueB}**`)
        .join('\n');
      return {
        mode: 'local_verified_tools',
        reply: isAr
          ? `مقارنة مواصفات مؤكدة: **${cmp.partA.name}** مقابل **${cmp.partB.name}**\n${lines}\n\n${cmp.noteAr}`
          : `Verified Spec Comparison: **${cmp.partA.name}** vs **${cmp.partB.name}**\n${lines}\n\n${cmp.noteEn}`,
        actions: [{ type: 'navigate_to', target: 'hardware', labelEn: 'Open PC Builder', labelAr: 'فتح مُجمّع PC' }],
      };
    }
    return {
      mode: 'local_verified_tools',
      reply: isAr ? cmp.noteAr : cmp.noteEn,
      actions: [{ type: 'navigate_to', target: 'hardware', labelEn: 'Browse PC Catalog', labelAr: 'تصفح القطع' }],
    };
  }

  // Verified Compatibility & Upgrade Advisor
  if (/(compatible|work with|fit on|can i put|upgrade|توافق|يركب على|ينفع أركب|ترقية|اطور|أطور)/i.test(q)) {
    const upg = suggestUpgradeQuery(query, VERIFIED_PC_COMPONENTS);
    return {
      mode: 'local_verified_tools',
      reply: isAr ? upg.noteAr : upg.noteEn,
      actions: [{ type: 'navigate_to', target: 'hardware', labelEn: 'Verify in PC Builder', labelAr: 'فحص التوافق في المُجمّع' }],
    };
  }

  // Verified PC Hardware Consultant
  if (/(build|pc|gaming|workstation|egp|budget|1080p|1440p|4k|editing|ai|تجميعة|جهاز|ميزانية|كمبيوتر|جنيه|مونتاج|لعب|جيمنج|برمجة|upgrade|ترقية)/i.test(q)) {
    const rec = recommendPCBuildForQuery(query);
    const keyParts = rec.parts.slice(0, 6).map((p) => `• ${p.category.toUpperCase()}: ${p.name}`).join('\n');
    const reply = isAr
      ? `استشارة محلية موثقة — أقترح عليك **${rec.titleAr}** (${rec.workloadAr})${rec.detectedBudgetEgp ? `\n(ميزانية مقروءة: ${rec.detectedBudgetEgp.toLocaleString()} ج.م)` : ''}:\n${keyParts}\n\nالطاقة المقدّرة: ~${rec.compatibility.estimatedTdpWatts}W | مزود الطاقة الموصى به: ${rec.compatibility.recommendedPsuWatts}W | حالة التوافق: ${rec.compatibility.compatible ? 'متوافقة ✓' : 'تنبيهات مطلوبة'}\n\n${rec.noteAr}`
      : `Verified Local Hardware Consultant — I recommend **${rec.titleEn}** (${rec.workloadEn})${rec.detectedBudgetEgp ? `\n(Detected budget hint: ${rec.detectedBudgetEgp.toLocaleString()} EGP)` : ''}:\n${keyParts}\n\nEstimated load: ~${rec.compatibility.estimatedTdpWatts}W | Recommended PSU: ${rec.compatibility.recommendedPsuWatts}W | Compatibility: ${rec.compatibility.compatible ? 'Verified ✓' : 'Needs Review'}\n\n${rec.noteEn}`;
    const actions: EcoToolAction[] = [
      {
        type: 'suggest_pc_build',
        presetId: rec.presetId,
        titleEn: rec.titleEn,
        titleAr: rec.titleAr,
        components: rec.selection,
        requiresConfirmation: true,
      },
    ];
    if (rec.presetId !== 'gaming-1440p') {
      actions.push({ type: 'compare_pc_builds', presetIds: [rec.presetId, 'gaming-1440p'] });
    }
    return {
      mode: 'local_verified_tools',
      reply,
      actions,
    };
  }

  // Verified Knowledge Base Navigation & Info
  if (/(project|smartservices|smartcash|larose|github|مشروع|مشاريع|بوت)/i.test(q)) {
    const kb = VERIFIED_ECO_KNOWLEDGE.find((k) => k.topic === 'projects')!;
    return {
      mode: 'local_verified_tools',
      reply: isAr ? kb.contentAr : kb.contentEn,
      actions: [{ type: 'navigate_to', target: 'projects', labelEn: 'Open Projects', labelAr: 'فتح المشاريع' }],
    };
  }
  if (/(game|gaming|spider|pragmata|god of war|resident evil|العاب|ألعاب|بلايستيشن)/i.test(q)) {
    const kb = VERIFIED_ECO_KNOWLEDGE.find((k) => k.topic === 'gaming')!;
    return {
      mode: 'local_verified_tools',
      reply: isAr ? kb.contentAr : kb.contentEn,
      actions: [{ type: 'navigate_to', target: 'gaming', labelEn: 'Open Gaming Sanctuary', labelAr: 'فتح قسم الألعاب' }],
    };
  }
  if (/(service|repair|windows|laptop|troubleshoot|صيانة|لابتوب|ويندوز|خدم|تصليح)/i.test(q)) {
    const kb = VERIFIED_ECO_KNOWLEDGE.find((k) => k.topic === 'services')!;
    return {
      mode: 'local_verified_tools',
      reply: isAr ? kb.contentAr : kb.contentEn,
      actions: [{ type: 'navigate_to', target: 'services', labelEn: 'Open Diagnostic Lab', labelAr: 'فتح معمل الصيانة' }],
    };
  }
  if (/(contact|email|hire|quote|تواصل|ايميل|بريد|سعر)/i.test(q)) {
    const kb = VERIFIED_ECO_KNOWLEDGE.find((k) => k.topic === 'contact')!;
    return {
      mode: 'local_verified_tools',
      reply: isAr ? kb.contentAr : kb.contentEn,
      actions: [{ type: 'open_contact_form', inquiryType: 'general' }],
    };
  }
  // About section: education, skills, background/story, journey
  if (/(education|degree|university|college|b\.?sc|alx|تعليم|جامعة|بكالوريوس|شهادة|دراسة)/i.test(q)) {
    const kb = VERIFIED_ECO_KNOWLEDGE.find((k) => k.topic === 'education')!;
    return {
      mode: 'local_verified_tools',
      reply: isAr ? kb.contentAr : kb.contentEn,
      actions: [{ type: 'focus_about_section', section: 'education' }],
    };
  }
  if (/(skills?|stack|tech|technologies|languages|مهارات|تقنيات|لغات البرمجة|أدوات|ادوات)/i.test(q)) {
    const kb = VERIFIED_ECO_KNOWLEDGE.find((k) => k.topic === 'skills')!;
    return {
      mode: 'local_verified_tools',
      reply: isAr ? kb.contentAr : kb.contentEn,
      actions: [{ type: 'focus_about_section', section: 'skills' }],
    };
  }
  if (/(about|who|bio|story|background|journey|timeline|programming experience|hardware experience|مين|من هو|عن عماد|خلفية|قصة|رحلة|مسار|خبرة)/i.test(q)) {
    const kb = VERIFIED_ECO_KNOWLEDGE.find((k) => k.topic === 'identity')!;
    const stageSlug = /(hardware|pc build|هاردوير|تجميع)/i.test(q)
      ? 'pc-building-diagnostics'
      : /(programming|code|web|برمجة|ويب)/i.test(q)
        ? 'programming-web'
        : undefined;
    return {
      mode: 'local_verified_tools',
      reply: isAr ? kb.contentAr : kb.contentEn,
      actions: [
        {
          type: 'focus_about_section',
          section: stageSlug ? 'journey' : 'story',
          ...(stageSlug ? { stageSlug } : {}),
        },
      ],
    };
  }

  const identity = VERIFIED_ECO_KNOWLEDGE.find((k) => k.topic === 'identity')!;
  return {
    mode: 'local_verified_tools',
    reply: isAr
      ? `${identity.contentAr}\n\nجرّب أن تطلب: "رشح لي تجميعة 1440p" أو "افتح المشاريع" أو "شغل الموسيقى".`
      : `${identity.contentEn}\n\nTry asking: "Recommend a 1440p gaming PC", "Open projects", or "Switch to dark mode".`,
    actions: [{ type: 'navigate_to', target: 'hardware', labelEn: 'Explore 3D PC Builder', labelAr: 'استكشف مُجمّع PC' }],
  };
}
