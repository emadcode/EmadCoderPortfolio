import type { EgyptianLaptopProduct } from './pcCompatibility.js';

type CatalogInput = Pick<EgyptianLaptopProduct, 'id' | 'name' | 'brand' | 'modelNumber' | 'cpuBrand' | 'gpuBrand' | 'category' | 'ramGb' | 'storageGb' | 'screenInches' | 'specs' | 'chassisSpecs' | 'upgradeSlots' | 'manufacturerUrl' | 'specSourceName' | 'prosEn' | 'prosAr' | 'consEn' | 'consAr' | 'upgradeabilityEn' | 'upgradeabilityAr'> & {
  gallery?: EgyptianLaptopProduct['gallery'];
  confirmed: boolean;
  noteEn: string;
  noteAr: string;
};

// Official specifications are facts, not proof of local stock or a license to reuse product photography.
function verifiedEntry({ confirmed, noteEn, noteAr, ...input }: CatalogInput): EgyptianLaptopProduct {
  return {
    ...input,
    identifierLabelEn: confirmed ? 'Manufacturer SKU' : 'Model family',
    identifierLabelAr: confirmed ? 'رمز الشركة المصنّعة' : 'عائلة الموديل',
    condition: 'new',
    modelVariant: 'pro',
    modelFidelity: 'chassis_approximation',
    visualAssetClass: 'photography_only',
    photoType: input.gallery?.length ? 'family_image' : 'category_reference',
    photoSourceEn: input.gallery?.length ? 'Wikimedia Commons — licensed family photograph' : 'No licensed photograph bundled; see manufacturer reference.',
    photoSourceAr: input.gallery?.length ? 'ويكيميديا كومنز — صورة مرخّصة لعائلة الموديل' : 'لا توجد صورة مرخّصة مضمنة؛ راجع مرجع الشركة المصنّعة.',
    verifiedDate: '2026-12-28',
    lastUpdated: '2026-12-28',
    gpuTgp: 'Integrated GPU; no separate published TGP',
    panelDetails: input.specs.display,
    internalDetails: {
      mediaClass: 'unavailable',
      sourceNoteEn: 'No verified teardown image or licensed exact CAD. See manufacturer specifications.',
      sourceNoteAr: 'لا يوجد تصوير تفكيك موثق أو مجسم مطابق مرخّص. راجع مواصفات الشركة.',
      ramDetailEn: input.upgradeSlots.ramSlots, ramDetailAr: input.upgradeSlots.ramSlots,
      ssdDetailEn: input.upgradeSlots.storageSlots, ssdDetailAr: input.upgradeSlots.storageSlots,
      batteryDetailEn: input.specs.battery, batteryDetailAr: input.specs.battery,
      coolingDetailEn: input.specs.cooling, coolingDetailAr: input.specs.cooling,
    },
    regionalConfigurations: [{
      sku: input.modelNumber, configStatus: confirmed ? 'confirmed' : 'series_option',
      regionNoteEn: noteEn, regionNoteAr: noteAr, cpu: input.specs.cpu, gpu: input.specs.gpu,
      gpuTgp: 'Integrated GPU; no separate published TGP', ram: input.specs.ram,
      storage: input.specs.storage, display: input.specs.display, battery: input.specs.battery,
    }],
    gallery: input.gallery ?? [], hasVerifiedInternals: false, verifiedHotspots: ['display', 'keyboard', 'ports'],
    reviewMatchType: confirmed ? 'exact_sku' : 'family_series',
    image: input.gallery?.[0]?.url ?? '', accentColor: '#64748B',
    warrantyNoteEn: 'Check actual seller stock, condition and written local warranty.',
    warrantyNoteAr: 'تحقق من التوافر والحالة والضمان المحلي المكتوب لدى البائع.',
    retailerOffers: [], lowestVerifiedPriceEgp: null, lowestVerifiedRetailer: null,
  };
}

export const ADDITIONAL_VERIFIED_LAPTOPS: EgyptianLaptopProduct[] = [
  verifiedEntry({
    id: 'lap-thinkpad-t14-g5-21ml00ekiu', name: 'Lenovo ThinkPad T14 Gen 5 (Intel)', brand: 'Lenovo',
    modelNumber: '21ML00EKIU', confirmed: true, category: 'business', cpuBrand: 'Intel', gpuBrand: 'Intel',
    ramGb: 16, storageGb: 512, screenInches: 14,
    manufacturerUrl: 'https://psref.lenovo.com/Detail/ThinkPad_T14_Gen_5_Intel?M=21ML00EKIU',
    specSourceName: 'Lenovo PSREF — 21ML00EKIU',
    noteEn: 'Documented Arabic/English SKU; Lenovo marks it withdrawn. Current seller availability unknown.',
    noteAr: 'نسخة عربية/إنجليزية موثقة؛ أوقفت Lenovo طرحها. التوافر الحالي غير مؤكد.',
    specs: { cpu: 'Intel Core Ultra 7 165U', gpu: 'Intel integrated graphics', ram: '16GB DDR5-5600 (2×8GB)', storage: '512GB M.2 2280 PCIe 4.0 SSD', display: '14" 1920×1200 IPS, 400 nits, 100% sRGB', refreshRate: '60Hz', battery: '52.5Wh', ports: '2× USB-A, 2× Thunderbolt 4, HDMI 2.1, RJ-45, 3.5mm', cooling: 'Internal cooling layout not verified', weight: 'Starting at 1.38 kg' },
    chassisSpecs: { materialsEn: 'Polycarbonate and carbon-fiber composite', materialsAr: 'بولي كربونات مقوى بألياف الكربون', dimensionsMm: '315.9 × 223.7 × 17.7 mm', ports: '2× USB-A, 2× Thunderbolt 4, HDMI 2.1, RJ-45, 3.5mm', cooling: 'Internal cooling layout not verified', weight: 'Starting at 1.38 kg' },
    upgradeSlots: { ramSlots: '2× DDR5 SO-DIMM; up to 64GB', storageSlots: '1× M.2 2280; up to 2TB' },
    prosEn: ['Replaceable memory', 'Ethernet and Thunderbolt 4'], prosAr: ['ذاكرة قابلة للاستبدال', 'منفذ شبكة وThunderbolt 4'],
    consEn: ['Integrated graphics', 'Withdrawn SKU; local availability unknown'], consAr: ['رسوميات مدمجة', 'نسخة متوقفة؛ التوافر المحلي غير مؤكد'],
    upgradeabilityEn: 'Two memory sockets and one replaceable NVMe drive.', upgradeabilityAr: 'منفذا ذاكرة وقرص NVMe قابل للاستبدال.',
  }),
  verifiedEntry({
    gallery: [{ url: 'images/hardware/laptops/macbook-air-m4-13-cc0.jpg', angle: 'overview', captionEn: 'Silver 13-inch M4 MacBook Air (family photograph)', captionAr: 'ماك بوك إير M4 مقاس 13 بوصة باللون الفضي (صورة العائلة)', isExactSku: false, verificationStatus: 'family_reference', sourceName: 'AzureSaturn / Wikimedia Commons', sourceUrl: 'https://commons.wikimedia.org/wiki/File:MacBook_Air_(13-inch,_M4,_Silver).jpg', license: 'CC0 1.0' }],
    id: 'lap-macbook-air-m4-13', name: 'Apple MacBook Air 13-inch M4 (2025)', brand: 'Apple',
    modelNumber: 'MacBook Air 13-inch M4 (2025)', confirmed: false, category: 'thin_light', cpuBrand: 'Apple', gpuBrand: 'Apple',
    ramGb: 16, storageGb: 256, screenInches: 13.6,
    manufacturerUrl: 'https://support.apple.com/en-ie/122209', specSourceName: 'Apple technical specifications (2025)',
    noteEn: 'Manufacturer base configuration; local retail SKU and stock not verified.', noteAr: 'التهيئة الأساسية من Apple؛ رمز البيع والتوافر المحلي غير مؤكدين.',
    specs: { cpu: 'Apple M4 (10-core CPU)', gpu: 'Apple M4 (8-core GPU option)', ram: '16GB unified memory', storage: '256GB SSD', display: '13.6" 2560×1664 IPS, 500 nits, P3', refreshRate: '60Hz', battery: '53.8Wh', ports: 'MagSafe 3, 2× Thunderbolt 4, 3.5mm', cooling: 'Fanless design', weight: '1.24 kg' },
    chassisSpecs: { materialsEn: 'Recycled aluminium enclosure', materialsAr: 'هيكل ألمنيوم معاد التدوير', dimensionsMm: '304.1 × 215 × 11.3 mm', ports: 'MagSafe 3, 2× Thunderbolt 4, 3.5mm', cooling: 'Fanless design', weight: '1.24 kg' },
    upgradeSlots: { ramSlots: 'Unified memory; configure 16/24/32GB at purchase', storageSlots: 'Configure 256GB–2TB at purchase' },
    prosEn: ['Light chassis', 'P3 display and two external display support'], prosAr: ['هيكل خفيف', 'شاشة P3 ودعم شاشتين خارجيتين'],
    consEn: ['Memory and storage must be configured at purchase', 'Limited physical ports'], consAr: ['حدد الذاكرة والتخزين عند الشراء', 'منافذ محدودة'],
    upgradeabilityEn: 'Select memory and storage capacity before purchase; no user upgrade slots.', upgradeabilityAr: 'حدد سعة الذاكرة والتخزين قبل الشراء؛ لا توجد منافذ ترقية للمستخدم.',
  }),
];
