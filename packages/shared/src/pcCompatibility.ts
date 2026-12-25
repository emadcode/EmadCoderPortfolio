export interface PCComponentSpec {
  id: string;
  category: 'cpu' | 'motherboard' | 'gpu' | 'ram' | 'storage' | 'psu' | 'case' | 'cooling' | 'accessory';
  name: string;
  brand: string;
  descriptionEn: string;
  descriptionAr: string;
  image?: string;
  specs: {
    socket?: string;
    chipset?: string;
    biosNote?: string;
    ramType?: 'DDR4' | 'DDR5';
    ramSlots?: number;
    maxRamGb?: number;
    capacityGb?: number;
    formFactor?: 'ATX' | 'mATX' | 'ITX';
    m2Slots?: number;
    sataPorts?: number;
    tdpWatts?: number;
    vramGb?: number;
    lengthMm?: number;
    powerConnector?: string;
    recommendedPsuWatts?: number;
    wattage?: number;
    connectors?: string;
    supportedFormFactors?: Array<'ATX' | 'mATX' | 'ITX'>;
    maxGpuLengthMm?: number;
    maxRadiatorMm?: number;
    coolerType?: 'air' | 'aio';
    radiatorMm?: number;
    supportedSockets?: string[];
    capacity?: string;
    interface?: 'M.2 NVMe' | 'SATA III' | string;
  };
}

export interface PCBuildCategoryPreset {
  id: string;
  titleEn: string;
  titleAr: string;
  summaryEn: string;
  summaryAr: string;
  workloadEn: string;
  workloadAr: string;
  image: string;
  defaultRgbPreset: string;
  gpuModelVariant: 'fe' | 'trio';
  coolerModelVariant: 'air' | 'aio';
  chassisTone: 'dark' | 'white' | 'graphite';
  highlights: string[];
  accentColor: string;
  selection: {
    cpu: string;
    motherboard: string;
    gpu: string;
    ram: string;
    storage: string;
    psu: string;
    case: string;
    cooling: string;
    accessory: string;
  };
}

export interface RGBPresetConfig {
  id: string;
  labelEn: string;
  labelAr: string;
  color: string;
  mode: 'static' | 'breathing' | 'off';
  brightness: number;
}

export interface LaptopCategorySpec {
  id: 'business' | 'gaming' | 'thin-light' | 'workstation';
  titleEn: string;
  titleAr: string;
  summaryEn: string;
  summaryAr: string;
  image: string;
  modelVariant: 'gaming' | 'pro';
  accentColor: string;
  upgradeabilityNoteEn: string;
  upgradeabilityNoteAr: string;
  specs: {
    display: string;
    cpuClass: string;
    ram: string;
    storage: string;
    cooling: string;
  };
}

export interface PCCompatibilityResult {
  compatible: boolean;
  issues: Array<{
    code: string;
    severity: 'error' | 'warning';
    messageEn: string;
    messageAr: string;
  }>;
  recommendations: Array<{
    en: string;
    ar: string;
  }>;
  estimatedTdpWatts: number;
  recommendedPsuWatts: number;
}

export function validatePCCompatibility(selected: {
  cpu?: PCComponentSpec;
  motherboard?: PCComponentSpec;
  gpu?: PCComponentSpec;
  ram?: PCComponentSpec;
  storage?: PCComponentSpec;
  psu?: PCComponentSpec;
  case?: PCComponentSpec;
  cooling?: PCComponentSpec;
  accessory?: PCComponentSpec;
}): PCCompatibilityResult {
  const issues: PCCompatibilityResult['issues'] = [];
  const recommendations: PCCompatibilityResult['recommendations'] = [];

  // 1. CPU Socket vs Motherboard Socket
  if (
    selected.cpu?.specs.socket &&
    selected.motherboard?.specs.socket &&
    selected.cpu.specs.socket !== selected.motherboard.specs.socket
  ) {
    issues.push({
      code: 'SOCKET_MISMATCH',
      severity: 'error',
      messageEn: `CPU socket (${selected.cpu.specs.socket}) does not match motherboard socket (${selected.motherboard.specs.socket}).`,
      messageAr: `مقبس المعالج (${selected.cpu.specs.socket}) غير متوافق مع مقبس اللوحة الأم (${selected.motherboard.specs.socket}).`,
    });
  }

  // 2. BIOS / Chipset Advisory
  if (selected.cpu?.specs.biosNote && selected.motherboard?.specs.chipset) {
    issues.push({
      code: 'BIOS_ADVISORY',
      severity: 'warning',
      messageEn: `Verify BIOS revision on ${selected.motherboard.specs.chipset} chipset: ${selected.cpu.specs.biosNote}`,
      messageAr: `يرجى التحقق من إصدار الـ BIOS للوحة (${selected.motherboard.specs.chipset}): ${selected.cpu.specs.biosNote}`,
    });
  }

  // 3. RAM Type Match & Capacity Check
  if (
    selected.ram?.specs.ramType &&
    selected.motherboard?.specs.ramType &&
    selected.ram.specs.ramType !== selected.motherboard.specs.ramType
  ) {
    issues.push({
      code: 'RAM_TYPE_MISMATCH',
      severity: 'error',
      messageEn: `Memory type (${selected.ram.specs.ramType}) is not supported by the motherboard (${selected.motherboard.specs.ramType}).`,
      messageAr: `نوع الذاكرة (${selected.ram.specs.ramType}) غير مدعوم من اللوحة الأم (${selected.motherboard.specs.ramType}).`,
    });
  }

  if (
    selected.ram?.specs.capacityGb &&
    selected.motherboard?.specs.maxRamGb &&
    selected.ram.specs.capacityGb > selected.motherboard.specs.maxRamGb
  ) {
    issues.push({
      code: 'RAM_CAPACITY_EXCEEDED',
      severity: 'error',
      messageEn: `Selected RAM (${selected.ram.specs.capacityGb}GB) exceeds motherboard max capacity (${selected.motherboard.specs.maxRamGb}GB).`,
      messageAr: `سعة الذاكرة المختارة (${selected.ram.specs.capacityGb}GB) تتجاوز الحد الأقصى للوحة (${selected.motherboard.specs.maxRamGb}GB).`,
    });
  }

  // 4. Motherboard Form Factor vs Case
  if (
    selected.motherboard?.specs.formFactor &&
    selected.case?.specs.supportedFormFactors &&
    !selected.case.specs.supportedFormFactors.includes(selected.motherboard.specs.formFactor)
  ) {
    issues.push({
      code: 'FORM_FACTOR_MISMATCH',
      severity: 'error',
      messageEn: `Case does not support ${selected.motherboard.specs.formFactor} motherboards.`,
      messageAr: `الصندوق المختار لا يدعم لوحات ${selected.motherboard.specs.formFactor}.`,
    });
  }

  // 5. GPU Physical Length vs Case Clearance
  if (
    selected.gpu?.specs.lengthMm &&
    selected.case?.specs.maxGpuLengthMm &&
    selected.gpu.specs.lengthMm > selected.case.specs.maxGpuLengthMm
  ) {
    issues.push({
      code: 'GPU_CLEARANCE',
      severity: 'error',
      messageEn: `GPU length (${selected.gpu.specs.lengthMm}mm) exceeds case clearance (${selected.case.specs.maxGpuLengthMm}mm).`,
      messageAr: `طول كرت الشاشة (${selected.gpu.specs.lengthMm}mm) يتجاوز المساحة المتاحة في الصندوق (${selected.case.specs.maxGpuLengthMm}mm).`,
    });
  }

  // 6. Cooler Socket & Radiator Clearance
  if (
    selected.cpu?.specs.socket &&
    selected.cooling?.specs.supportedSockets &&
    !selected.cooling.specs.supportedSockets.includes(selected.cpu.specs.socket)
  ) {
    issues.push({
      code: 'COOLER_SOCKET_MISMATCH',
      severity: 'error',
      messageEn: `Selected cooler does not list mounting support for socket ${selected.cpu.specs.socket}.`,
      messageAr: `المبرد المختار لا يدعم مقبس ${selected.cpu.specs.socket}.`,
    });
  }

  if (
    selected.cooling?.specs.coolerType === 'aio' &&
    selected.cooling.specs.radiatorMm &&
    selected.case?.specs.maxRadiatorMm &&
    selected.cooling.specs.radiatorMm > selected.case.specs.maxRadiatorMm
  ) {
    issues.push({
      code: 'RADIATOR_CLEARANCE',
      severity: 'error',
      messageEn: `Liquid cooler radiator (${selected.cooling.specs.radiatorMm}mm) exceeds case max radiator support (${selected.case.specs.maxRadiatorMm}mm).`,
      messageAr: `ردياتير التبريد المائي (${selected.cooling.specs.radiatorMm}mm) أكبر من المساحة المدعومة بالصندوق (${selected.case.specs.maxRadiatorMm}mm).`,
    });
  }

  // 7. Storage Interface Check
  if (selected.storage?.specs.interface && selected.motherboard) {
    if (
      selected.storage.specs.interface.includes('NVMe') &&
      selected.motherboard.specs.m2Slots !== undefined &&
      selected.motherboard.specs.m2Slots < 1
    ) {
      issues.push({
        code: 'STORAGE_INTERFACE',
        severity: 'error',
        messageEn: 'Motherboard has no M.2 NVMe slots for the selected SSD.',
        messageAr: 'اللوحة الأم لا تحتوي على منفذ M.2 NVMe للقرص المختار.',
      });
    }
    if (
      selected.storage.specs.interface.includes('SATA') &&
      selected.motherboard.specs.sataPorts !== undefined &&
      selected.motherboard.specs.sataPorts < 1
    ) {
      issues.push({
        code: 'STORAGE_INTERFACE',
        severity: 'error',
        messageEn: 'Motherboard has no available SATA ports for the selected SSD.',
        messageAr: 'اللوحة الأم لا تحتوي على منفذ SATA متاح للقرص المختار.',
      });
    }
  }

  // 8. PSU Wattage Headroom & Connector Advisory
  const cpuTdp = selected.cpu?.specs.tdpWatts ?? 0;
  const gpuTdp = selected.gpu?.specs.tdpWatts ?? 0;
  const estimatedTdpWatts = cpuTdp + gpuTdp + 75;
  const recommendedPsuWatts = Math.max(
    Math.ceil((estimatedTdpWatts * 1.35) / 50) * 50,
    selected.gpu?.specs.recommendedPsuWatts ?? 0,
  );

  if (selected.psu?.specs.wattage && selected.psu.specs.wattage < recommendedPsuWatts) {
    const isCritical = selected.psu.specs.wattage < estimatedTdpWatts;
    issues.push({
      code: 'PSU_HEADROOM',
      severity: isCritical ? 'error' : 'warning',
      messageEn: `Selected PSU (${selected.psu.specs.wattage}W) is below recommended ${recommendedPsuWatts}W for this configuration.`,
      messageAr: `مزود الطاقة المختار (${selected.psu.specs.wattage}W) أقل من القدرة الموصى بها (${recommendedPsuWatts}W).`,
    });
  }

  if (
    selected.gpu?.specs.powerConnector?.includes('12VHPWR') &&
    selected.psu?.specs.connectors &&
    !selected.psu.specs.connectors.includes('12VHPWR')
  ) {
    issues.push({
      code: 'PSU_CONNECTOR_NOTE',
      severity: 'warning',
      messageEn: 'GPU uses a 12VHPWR / 12V-2x6 connector; confirm your PSU includes a native cable or use the manufacturer adapter.',
      messageAr: 'كرت الشاشة يستخدم موصل 12VHPWR؛ تأكد من توفر كابل أصلي أو استخدام المحول المرفق.',
    });
  }

  // Helpful Improvement Recommendations
  if (selected.storage?.specs.interface?.includes('SATA')) {
    recommendations.push({
      en: 'Consider upgrading the primary OS drive to an M.2 PCIe 4.0 NVMe SSD for faster boot and asset loading.',
      ar: 'ننصح بالترقية إلى قرص M.2 NVMe PCIe 4.0 للنظام لسرعة إقلاع واستجابة أعلى.',
    });
  }
  if ((selected.cpu?.specs.tdpWatts ?? 0) >= 170 && selected.cooling?.specs.coolerType === 'air') {
    recommendations.push({
      en: 'For sustained high-TDP workloads, verify case airflow or consider a 360mm AIO liquid cooler.',
      ar: 'مع المعالجات عالية الاستهلاك، تأكد من تدفق الهواء أو اختر مبرداً مائياً 360mm.',
    });
  }
  if ((selected.ram?.specs.capacityGb ?? 0) <= 16) {
    recommendations.push({
      en: '32GB RAM is recommended for modern multitasking, development containers, and AAA gaming.',
      ar: 'ذاكرة 32GB أفضل لتعدد المهام وبيئات التطوير والألعاب الحديثة.',
    });
  }

  return {
    compatible: issues.every((i) => i.severity !== 'error'),
    issues,
    recommendations,
    estimatedTdpWatts,
    recommendedPsuWatts,
  };
}
