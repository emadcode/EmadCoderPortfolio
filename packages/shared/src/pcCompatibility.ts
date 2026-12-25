export interface PCComponentSpec {
  id: string;
  category: 'cpu' | 'motherboard' | 'gpu' | 'ram' | 'storage' | 'psu' | 'case' | 'cooling';
  name: string;
  brand: string;
  descriptionEn: string;
  descriptionAr: string;
  specs: {
    socket?: string;
    ramType?: 'DDR4' | 'DDR5';
    formFactor?: 'ATX' | 'mATX' | 'ITX';
    tdpWatts?: number;
    recommendedPsuWatts?: number;
    wattage?: number;
    supportedFormFactors?: Array<'ATX' | 'mATX' | 'ITX'>;
    supportedSockets?: string[];
    capacity?: string;
    interface?: string;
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
}): PCCompatibilityResult {
  const issues: PCCompatibilityResult['issues'] = [];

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

  const cpuTdp = selected.cpu?.specs.tdpWatts ?? 0;
  const gpuTdp = selected.gpu?.specs.tdpWatts ?? 0;
  const estimatedTdpWatts = cpuTdp + gpuTdp + 75; // +75W for motherboard, RAM, SSD, fans
  const recommendedPsuWatts = Math.max(
    Math.ceil((estimatedTdpWatts * 1.35) / 50) * 50,
    selected.gpu?.specs.recommendedPsuWatts ?? 0,
  );

  if (selected.psu?.specs.wattage && selected.psu.specs.wattage < recommendedPsuWatts) {
    const isCritical = selected.psu.specs.wattage < estimatedTdpWatts;
    issues.push({
      code: 'PSU_HEADROOM',
      severity: isCritical ? 'error' : 'warning',
      messageEn: `Selected PSU (${selected.psu.specs.wattage}W) is below the recommended ${recommendedPsuWatts}W for this configuration.`,
      messageAr: `مزود الطاقة المختار (${selected.psu.specs.wattage}W) أقل من القدرة الموصى بها (${recommendedPsuWatts}W) لهذه التجميعة.`,
    });
  }

  return {
    compatible: issues.every((i) => i.severity !== 'error'),
    issues,
    estimatedTdpWatts,
    recommendedPsuWatts,
  };
}
