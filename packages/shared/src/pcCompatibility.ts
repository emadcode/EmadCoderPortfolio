export type PCComponentCategory =
  | 'cpu'
  | 'motherboard'
  | 'gpu'
  | 'ram'
  | 'storage'
  | 'hdd'
  | 'psu'
  | 'case'
  | 'cooling'
  | 'fans'
  | 'accessory';

export type PCWorkloadId =
  | 'gaming'
  | 'workstation'
  | 'programming'
  | 'ai'
  | 'streaming'
  | 'video_editing'
  | '3d_rendering';

export type PCModelFidelity = 'exact_licensed' | 'dimension_approximation';

export type MarketRegion = 'eg' | 'eu';

export type CurrencyCode = 'EGP' | 'EUR';

export type AssetClassification =
  | 'exact_manufacturer'
  | 'verified_reconstruction'
  | 'approximate_3d'
  | 'photography_only';

export type EuropeanRetailerId =
  | 'amazon_de'
  | 'mindfactory_de'
  | 'alternate_de'
  | 'caseking_de'
  | 'ldlc_fr';

export interface HardwareRetailerMeta {
  id: EgyptianRetailerId | EuropeanRetailerId;
  name: string;
  shortName: string;
  domain: string;
  country: 'EG' | 'DE' | 'FR';
  currency: CurrencyCode;
  searchUrlTemplate: string;
  integrationStatus: 'authorized_api_ready' | 'manual_or_feed_verified';
  noteEn: string;
  noteAr: string;
}

export interface HardwareReviewChannel {
  id: string;
  name: string;
  language: 'en' | 'ar';
  focusEn: string;
  focusAr: string;
  searchUrlTemplate: string;
  channelUrl: string;
}

export interface HardwareReviewVideo {
  videoId: string;
  title: string;
  channelTitle: string;
  publishedAt: string;
  thumbnailUrl: string;
  url: string;
}

export type EgyptianRetailerId =
  | 'amazon_eg'
  | '2b_eg'
  | 'btech_eg'
  | 'sigma_eg'
  | 'elbadr_eg'
  | 'maximum_eg'
  | 'compumarts_eg';

export interface EgyptianRetailerMeta {
  id: EgyptianRetailerId;
  name: string;
  shortName: string;
  domain: string;
  searchUrlTemplate: string;
  integrationStatus: 'authorized_api_ready' | 'manual_or_feed_verified';
  noteEn: string;
  noteAr: string;
}

export interface RetailerOffer {
  retailer: EgyptianRetailerId;
  retailerName: string;
  priceEgp: number | null;
  availability: 'in_stock' | 'out_of_stock' | 'unavailable';
  seller: string;
  productUrl: string;
  fetchedAt: string | null;
  isStale: boolean;
  priceDeltaEgp: number | null;
  priceSource: string;
}

export type LaptopVisualAssetClass = 'exact_3d' | 'approximate_3d' | 'photography_only';
export type LaptopPhotoType = 'exact_sku' | 'family_image' | 'category_reference';
export type LaptopHotspotId = 'display' | 'keyboard' | 'ports' | 'cooling';

export interface HardwareVideoTopic {
  id: string;
  labelEn: string;
  labelAr: string;
  query: string;
  defaultLang: 'all' | 'en' | 'ar';
}

export type LaptopGalleryAngle =
  | 'overview'
  | 'front'
  | 'rear'
  | 'left'
  | 'right'
  | 'side'
  | 'keyboard'
  | 'display'
  | 'bottom'
  | 'internals'
  | 'cooling'
  | 'ports'
  | 'charger';

export interface LaptopGalleryItem {
  url: string;
  angle: LaptopGalleryAngle;
  captionEn: string;
  captionAr: string;
  isExactSku: boolean;
  sourceName?: string;
  sourceUrl?: string;
  license?: string;
  verificationStatus?: 'verified_sku' | 'family_reference' | 'pending';
}

export type LaptopAssetAccuracyStatus =
  | 'oem_cad_verified'
  | 'reference_based_model'
  | 'unavailable';

export interface LaptopAssetManifestEntry {
  modelId: string;
  brand: string;
  modelName: string;
  modelNumber: string;
  generation: string;
  assetPath: string | null;
  assetSha256: string | null;
  geometryFingerprint: string | null;
  archetype: string;
  vertexCount: number;
  triangleCount: number;
  fileSizeBytes: number;
  dimensionsMm: {
    width: number;
    depth: number;
    heightFront: number;
    heightRear: number;
  };
  fanCount: 0 | 1 | 2 | 3;
  hasDiscreteGpu: boolean;
  ramSoldered: boolean;
  ssdSlots: 0 | 1 | 2;
  exhaustVents: Array<{
    side: 'rear' | 'left' | 'right';
    pos: [number, number, number];
    dir: [number, number, number];
  }>;
  hingePivot: [number, number, number];
  partAnchors: Record<
    | 'display'
    | 'keyboard'
    | 'ports'
    | 'cover'
    | 'cooling'
    | 'motherboard'
    | 'ram'
    | 'ssd'
    | 'wifi'
    | 'speakers'
    | 'battery',
    [number, number, number]
  >;
  source: string;
  sourceUrl: string;
  license: string;
  accuracyStatus: LaptopAssetAccuracyStatus;
  accuracyDisclosureEn: string;
  accuracyDisclosureAr: string;
  verifiedDate: string;
}

export interface LaptopInternalLayoutProfile {
  layoutId:
    | 'latitude_5440'
    | 'loq_15irx9'
    | 'tuf_a15_fa507nu'
    | 'cyborg_15_a13vf'
    | 'thinkpad_e14_g5'
    | 'thinkpad_t14_g2'
    | 'precision_3581'
    | 'macbook_air_m3_fanless'
    | 'macbook_pro_14_m3'
    | 'rog_strix_g16_trifan'
    | 'legion_slim_5_rear_shelf'
    | 'alienware_m16_r2_stadium'
    | 'predator_helios_neo_16'
    | 'omen_16_tempest'
    | 'victus_15_gaming'
    | 'razer_blade_14_vapor'
    | 'xps_13_9340_compact'
    | 'proart_p16_creator'
    | 'surface_laptop_7_arm'
    | 'yoga_7_convertible'
    | 'zenbook_14_oled'
    | 'book4_pro_14'
    | 'swift_go_14'
    | 'stealth_16_studio'
    | 'katana_15_cooling'
    | 'aorus_15_windforce'
    | 'gigabyte_g5_kf'
    | 'nitro_v15_gaming'
    | 'standard_single_fan'
    | 'standard_dual_fan';
  hasDiscreteGpu: boolean;
  fanCount: 0 | 1 | 2 | 3;
  exhaustVents: 0 | 1 | 2 | 4;
  heatpipeCount: number;
  ramShieldType: 'none' | 'metal_plate' | 'black_foil';
  ramSoldered: boolean;
  ssdSlots: 0 | 1 | 2;
  ssdHasEmptyFootprint?: boolean;
  bottomScrewCount: number;
  batteryCells: 3 | 4;
  batteryWh: number;
  disassemblyNoteEn: string;
  disassemblyNoteAr: string;
}

export interface LaptopVerifiedPort {
  id: string;
  side: 'left' | 'right' | 'rear';
  labelEn: string;
  labelAr: string;
  specEn: string;
  specAr: string;
}

export interface LaptopRegionalConfig {
  sku: string;
  configStatus?: 'confirmed' | 'series_option' | 'not_verified';
  regionNoteEn: string;
  regionNoteAr: string;
  cpu: string;
  gpu: string;
  gpuTgp: string;
  ram: string;
  storage: string;
  display: string;
  battery: string;
}

export interface LaptopChassisSpecs {
  materialsEn: string;
  materialsAr: string;
  dimensionsMm: string;
  ports: string;
  cooling: string;
  weight: string;
}

export interface LaptopInternalDetails {
  mediaClass: 'illustrative_schematic' | 'unavailable';
  sourceNoteEn: string;
  sourceNoteAr: string;
  ramDetailEn: string;
  ramDetailAr: string;
  ssdDetailEn: string;
  ssdDetailAr: string;
  batteryDetailEn: string;
  batteryDetailAr: string;
  coolingDetailEn: string;
  coolingDetailAr: string;
}

export interface LaptopWorkloadEntry {
  id:
    | 'gaming'
    | 'programming'
    | 'office'
    | 'graphic_design'
    | 'engineering'
    | 'video_editing'
    | 'rendering_3d'
    | 'ai'
    | 'battery'
    | 'thermals';
  labelEn: string;
  labelAr: string;
  ratingEn: string;
  ratingAr: string;
  noteEn: string;
  noteAr: string;
  measuredScore?: string | null;
  testConfig?: string | null;
  sourceName: string;
  sourceUrl: string;
  verifiedDate: string;
}

export interface EgyptianLaptopProduct {
  id: string;
  modelNumber: string;
  identifierLabelEn: string;
  identifierLabelAr: string;
  brand: string;
  productFamily?: string;
  generation?: string;
  releaseYear?: number;
  cpuArchitecture?: string;
  chargerWatts?: number;
  wifiBluetooth?: string;
  osCompatibility?: string;
  availableColors?: string[];
  chassisColorHex?: string;
  chassisThicknessClass?: 'ultrabook' | 'standard' | 'gaming';
  name: string;
  category: 'business' | 'gaming' | 'thin_light' | 'workstation' | 'creator' | 'student' | 'budget' | 'refurbished';
  condition: 'new' | 'refurbished';
  modelVariant: 'gaming' | 'pro';
  modelFidelity: 'chassis_approximation';
  visualAssetClass: LaptopVisualAssetClass;
  photoType: LaptopPhotoType;
  photoSourceEn: string;
  photoSourceAr: string;
  specSourceName: string;
  verifiedDate: string;
  gpuTgp: string;
  panelDetails: string;
  chassisSpecs: LaptopChassisSpecs;
  internalDetails: LaptopInternalDetails;
  verifiedPorts?: LaptopVerifiedPort[];
  wifiModuleDetailEn?: string;
  wifiModuleDetailAr?: string;
  coolingFansCount?: 0 | 1 | 2 | 3;
  ssdFormFactor?: 'M.2 2230' | 'M.2 2242' | 'M.2 2280' | 'Soldered';
  serviceManualUrl?: string;
  speakersDetailEn?: string;
  speakersDetailAr?: string;
  upgradeWarningsEn?: string[];
  upgradeWarningsAr?: string[];
  workloadProfile?: LaptopWorkloadEntry[];
  internalLayout?: LaptopInternalLayoutProfile;
  published?: boolean;
  upgradeSlots: {
    ramSlots: string;
    storageSlots: string;
  };
  regionalConfigurations: LaptopRegionalConfig[];
  gallery: LaptopGalleryItem[];
  hasVerifiedInternals: boolean;
  verifiedHotspots: LaptopHotspotId[];
  reviewMatchType: 'exact_sku' | 'family_series';
  cpuBrand: 'Intel' | 'AMD' | 'Apple' | 'Qualcomm';
  gpuBrand: 'NVIDIA' | 'AMD' | 'Intel' | 'Apple' | 'Qualcomm';
  ramGb: number;
  storageGb: number;
  screenInches: number;
  lastUpdated: string;
  prosEn: string[];
  prosAr: string[];
  consEn: string[];
  consAr: string[];
  image: string;
  manufacturerUrl: string;
  accentColor: string;
  specs: {
    cpu: string;
    gpu: string;
    ram: string;
    storage: string;
    display: string;
    refreshRate: string;
    battery: string;
    ports: string;
    cooling: string;
    weight: string;
  };
  upgradeabilityEn: string;
  upgradeabilityAr: string;
  warrantyNoteEn: string;
  warrantyNoteAr: string;
  retailerOffers?: RetailerOffer[];
  lowestVerifiedPriceEgp?: number | null;
  lowestVerifiedRetailer?: string | null;
}

export interface PCComponentPriceHistoryPoint {
  priceEgp: number;
  fetchedAt: string;
  source: string;
}

export interface PCComponentSpec {
  id: string;
  category: PCComponentCategory;
  name: string;
  brand: string;
  descriptionEn: string;
  descriptionAr: string;
  image?: string;
  manufacturerUrl?: string;
  amazonEgAsin?: string;
  amazonEgUrl?: string;
  modelAssetPath?: string;
  modelFidelity?: PCModelFidelity;
  modelAttribution?: string;
  dimensionsMm?: {
    length?: number;
    width?: number;
    height?: number;
  };
  /** Live synced price or admin-verified snapshot. Null when unavailable. */
  livePriceEgp?: number | null;
  /** Multi-retailer verified Egyptian offers (empty when no authorized feed/snapshot exists). */
  retailerOffers?: RetailerOffer[];
  lowestVerifiedPriceEgp?: number | null;
  lowestVerifiedRetailer?: string | null;
  /** Optional explicit price override used by tests/custom quotes only. */
  estimatedPriceEgp?: number;
  priceType?: 'estimated_egp' | 'live_egp';
  priceStatus?: 'live' | 'stale' | 'unavailable';
  availability?: 'in_stock' | 'out_of_stock' | 'unavailable';
  seller?: string;
  lastPriceUpdatedAt?: string | null;
  priceDeltaEgp?: number | null;
  priceUpdatedNote?: string;
  priceHistory?: PCComponentPriceHistoryPoint[];
  specSourceName?: string;
  verifiedDate?: string;
  lastUpdated?: string;
  prosEn?: string[];
  prosAr?: string[];
  consEn?: string[];
  consAr?: string[];
  targetResolution?: string;
  aiSuitabilityEn?: string;
  aiSuitabilityAr?: string;
  videoEditingEn?: string;
  videoEditingAr?: string;
  specs: {
    socket?: string;
    chipset?: string;
    cores?: number;
    threads?: number;
    l3CacheMb?: number;
    boostGhz?: number;
    boostClockMhz?: number;
    architecture?: string;
    releaseYear?: number;
    memoryType?: string;
    memoryBusBit?: number;
    memoryBandwidthGbps?: number;
    pcieInterface?: string;
    displayOutputs?: string;
    rayTracing?: string;
    upscalingTech?: string;
    integratedGraphics?: string;
    formVariant?: 'desktop' | 'laptop';
    biosNote?: string;
    biosRequiresUpdateChipsets?: string[];
    ramType?: 'DDR4' | 'DDR5';
    ramSlots?: number;
    ramModules?: number;
    maxRamGb?: number;
    capacityGb?: number;
    formFactor?: 'ATX' | 'mATX' | 'ITX';
    m2Slots?: number;
    sataPorts?: number;
    tdpWatts?: number;
    vramGb?: number;
    lengthMm?: number;
    slotThickness?: number;
    powerConnector?: string;
    powerConnectorDetail?: string;
    gpuConnectors8Pin?: number;
    recommendedPsuWatts?: number;
    wattage?: number;
    connectors?: string;
    psuPcie8PinCount?: number;
    psuHas12Vhpwr?: boolean;
    supportedFormFactors?: Array<'ATX' | 'mATX' | 'ITX'>;
    maxGpuLengthMm?: number;
    maxRadiatorMm?: number;
    maxCoolerHeightMm?: number;
    hddBays35?: number;
    fanSlots120?: number;
    fanCount?: number;
    fanSizeMm?: number;
    coolerType?: 'air' | 'aio';
    coolerHeightMm?: number;
    radiatorMm?: number;
    tdpRatingWatts?: number;
    supportedSockets?: string[];
    capacity?: string;
    interface?: 'M.2 NVMe' | 'SATA III' | string;
    isNoneOption?: boolean;
    workloads?: PCWorkloadId[];
  };
}

export interface PCBuildSelectionMap {
  cpu: string;
  motherboard: string;
  gpu: string;
  ram: string;
  storage: string;
  hdd?: string;
  psu: string;
  case: string;
  cooling: string;
  fans?: string;
  accessory: string;
}

export interface PCBuildCategoryPreset {
  id: string;
  titleEn: string;
  titleAr: string;
  summaryEn: string;
  summaryAr: string;
  workloadEn: string;
  workloadAr: string;
  workloads?: PCWorkloadId[];
  image: string;
  defaultRgbPreset: string;
  gpuModelVariant: 'fe' | 'trio';
  coolerModelVariant: 'air' | 'aio';
  chassisTone: 'dark' | 'white' | 'graphite';
  highlights: string[];
  accentColor: string;
  selection: PCBuildSelectionMap;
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

export type PCVerificationStatus = 'verified' | 'warnings' | 'incomplete' | 'incompatible';

export interface PCCompatibilityResult {
  compatible: boolean;
  verificationStatus: PCVerificationStatus;
  issues: Array<{
    code: string;
    severity: 'error' | 'warning';
    messageEn: string;
    messageAr: string;
  }>;
  unverifiedChecks: Array<{
    code: string;
    messageEn: string;
    messageAr: string;
  }>;
  recommendations: Array<{
    en: string;
    ar: string;
  }>;
  estimatedTdpWatts: number;
  recommendedPsuWatts: number;
  powerBreakdown: {
    cpuWatts: number;
    gpuWatts: number;
    systemOverheadWatts: number;
    hddWatts: number;
    fansWatts: number;
    estimatedDrawWatts: number;
    recommendedPsuWatts: number;
  };
  estimatedTotalEgp: number;
  ownedCount: number;
  pricedCount: number;
  missingPriceCount: number;
  allPriced: boolean;
  hasStalePrices: boolean;
  pricingAvailable: boolean;
  priceType: 'live_egp' | 'stale_egp' | 'mixed' | 'estimated_egp' | 'unavailable';
}

export interface SelectedPCComponents {
  cpu?: PCComponentSpec;
  motherboard?: PCComponentSpec;
  gpu?: PCComponentSpec;
  ram?: PCComponentSpec;
  storage?: PCComponentSpec;
  hdd?: PCComponentSpec;
  psu?: PCComponentSpec;
  case?: PCComponentSpec;
  cooling?: PCComponentSpec;
  fans?: PCComponentSpec;
  accessory?: PCComponentSpec;
}

export function getEffectiveComponentPriceEgp(part?: PCComponentSpec): {
  price: number | null;
  kind: 'live' | 'stale' | 'estimated' | 'unavailable';
} {
  if (!part || part.specs.isNoneOption) {
    return { price: 0, kind: 'live' };
  }
  if (
    typeof part.livePriceEgp === 'number' &&
    Number.isFinite(part.livePriceEgp) &&
    part.livePriceEgp > 0 &&
    part.priceStatus !== 'unavailable'
  ) {
    return {
      price: part.livePriceEgp,
      kind: part.priceStatus === 'stale' ? 'stale' : 'live',
    };
  }
  if (typeof part.estimatedPriceEgp === 'number' && Number.isFinite(part.estimatedPriceEgp) && part.estimatedPriceEgp > 0) {
    return {
      price: part.estimatedPriceEgp,
      kind: part.priceType === 'live_egp' ? 'live' : 'estimated',
    };
  }
  return { price: null, kind: 'unavailable' };
}

export function calculateBuildTotalEgp(
  selected: SelectedPCComponents,
  ownedCategories?: Iterable<PCComponentCategory>,
): {
  totalEgp: number;
  ownedCount: number;
  pricedCount: number;
  missingPriceCount: number;
  allPriced: boolean;
  hasStalePrices: boolean;
  priceType: 'live_egp' | 'stale_egp' | 'mixed' | 'estimated_egp' | 'unavailable';
} {
  const ownedSet = new Set<PCComponentCategory>(ownedCategories ?? []);
  let totalEgp = 0;
  let ownedCount = 0;
  let pricedCount = 0;
  let missingPriceCount = 0;
  let hasLive = false;
  let hasStale = false;
  let hasEstimated = false;

  const entries = Object.entries(selected) as Array<[PCComponentCategory, PCComponentSpec | undefined]>;
  for (const [slotKey, part] of entries) {
    if (!part || part.specs.isNoneOption) continue;
    if (ownedSet.has(slotKey) || ownedSet.has(part.category)) {
      ownedCount += 1;
      continue;
    }
    const eff = getEffectiveComponentPriceEgp(part);
    if (eff.price !== null) {
      totalEgp += eff.price;
      pricedCount += 1;
      if (eff.kind === 'live') hasLive = true;
      else if (eff.kind === 'stale') hasStale = true;
      else if (eff.kind === 'estimated') hasEstimated = true;
    } else {
      missingPriceCount += 1;
    }
  }

  let priceType: 'live_egp' | 'stale_egp' | 'mixed' | 'estimated_egp' | 'unavailable' = 'unavailable';
  if (pricedCount === 0) priceType = 'unavailable';
  else if (hasEstimated && !hasLive && !hasStale) priceType = 'estimated_egp';
  else if (hasStale && !hasLive && !hasEstimated) priceType = 'stale_egp';
  else if (hasLive && !hasStale && !hasEstimated && missingPriceCount === 0) priceType = 'live_egp';
  else priceType = 'mixed';

  return {
    totalEgp,
    ownedCount,
    pricedCount,
    missingPriceCount,
    allPriced: pricedCount > 0 && missingPriceCount === 0,
    hasStalePrices: hasStale,
    priceType,
  };
}

export interface PCCompatibilityOptions {
  ownedCategories?: Iterable<PCComponentCategory>;
}

export function validatePCCompatibility(
  selected: SelectedPCComponents,
  options?: PCCompatibilityOptions,
): PCCompatibilityResult {
  const issues: PCCompatibilityResult['issues'] = [];
  const unverifiedChecks: PCCompatibilityResult['unverifiedChecks'] = [];
  const recommendations: PCCompatibilityResult['recommendations'] = [];

  // 1. CPU Socket vs Motherboard Socket
  if (selected.cpu && selected.motherboard) {
    if (!selected.cpu.specs.socket || !selected.motherboard.specs.socket) {
      unverifiedChecks.push({
        code: 'SOCKET_UNVERIFIED',
        messageEn: 'CPU or motherboard socket specification is missing; cannot verify socket compatibility.',
        messageAr: 'مواصفة المقبس للمعالج أو اللوحة الأم غير متوفرة؛ لا يمكن تأكيد التوافق.',
      });
    } else if (selected.cpu.specs.socket !== selected.motherboard.specs.socket) {
      issues.push({
        code: 'SOCKET_MISMATCH',
        severity: 'error',
        messageEn: `CPU socket (${selected.cpu.specs.socket}) does not match motherboard socket (${selected.motherboard.specs.socket}).`,
        messageAr: `مقبس المعالج (${selected.cpu.specs.socket}) غير متوافق مع مقبس اللوحة الأم (${selected.motherboard.specs.socket}).`,
      });
    }
  }

  // 2. BIOS / Chipset Advisory (only when CPU and motherboard sockets match)
  const socketsMatch =
    Boolean(selected.cpu?.specs.socket) &&
    Boolean(selected.motherboard?.specs.socket) &&
    selected.cpu?.specs.socket === selected.motherboard?.specs.socket;

  if (socketsMatch && selected.cpu && selected.motherboard?.specs.chipset) {
    const chipset = selected.motherboard.specs.chipset;
    if (selected.cpu.specs.biosRequiresUpdateChipsets?.includes(chipset)) {
      issues.push({
        code: 'BIOS_UPDATE_REQUIRED',
        severity: 'warning',
        messageEn: `${selected.cpu.name} on ${chipset} may require a BIOS update before booting. Confirm BIOS revision with the retailer.`,
        messageAr: `قد يحتاج ${selected.cpu.name} مع شريحة ${chipset} إلى تحديث BIOS قبل التشغيل. تأكد من الإصدار قبل التركيب.`,
      });
    } else if (selected.cpu.specs.biosNote) {
      issues.push({
        code: 'BIOS_ADVISORY',
        severity: 'warning',
        messageEn: `Verify BIOS revision on ${chipset} chipset: ${selected.cpu.specs.biosNote}`,
        messageAr: `يرجى التحقق من تحديث إصدار الـ BIOS للوحة (${chipset}) لضمان دعم المعالج واستقرار الذاكرة قبل التركيب.`,
      });
    }
  }

  // 3. RAM Type, Modules & Capacity Check
  if (selected.ram && selected.motherboard) {
    if (!selected.ram.specs.ramType || !selected.motherboard.specs.ramType) {
      unverifiedChecks.push({
        code: 'RAM_TYPE_UNVERIFIED',
        messageEn: 'RAM generation specification is missing; cannot confirm DDR compatibility.',
        messageAr: 'نوع الذاكرة غير محدد بالكامل؛ لا يمكن تأكيد توافق DDR.',
      });
    } else if (selected.ram.specs.ramType !== selected.motherboard.specs.ramType) {
      issues.push({
        code: 'RAM_TYPE_MISMATCH',
        severity: 'error',
        messageEn: `Memory type (${selected.ram.specs.ramType}) is not supported by the motherboard (${selected.motherboard.specs.ramType}).`,
        messageAr: `نوع الذاكرة (${selected.ram.specs.ramType}) غير مدعوم من اللوحة الأم (${selected.motherboard.specs.ramType}).`,
      });
    }

    if (
      selected.ram.specs.capacityGb &&
      selected.motherboard.specs.maxRamGb &&
      selected.ram.specs.capacityGb > selected.motherboard.specs.maxRamGb
    ) {
      issues.push({
        code: 'RAM_CAPACITY_EXCEEDED',
        severity: 'error',
        messageEn: `Selected RAM (${selected.ram.specs.capacityGb}GB) exceeds motherboard max capacity (${selected.motherboard.specs.maxRamGb}GB).`,
        messageAr: `سعة الذاكرة المختارة (${selected.ram.specs.capacityGb}GB) تتجاوز الحد الأقصى للوحة (${selected.motherboard.specs.maxRamGb}GB).`,
      });
    }

    if (
      selected.ram.specs.ramModules &&
      selected.motherboard.specs.ramSlots &&
      selected.ram.specs.ramModules > selected.motherboard.specs.ramSlots
    ) {
      issues.push({
        code: 'RAM_SLOTS_EXCEEDED',
        severity: 'error',
        messageEn: `RAM kit uses ${selected.ram.specs.ramModules} sticks, exceeding motherboard slots (${selected.motherboard.specs.ramSlots}).`,
        messageAr: `عدد شرائح الذاكرة (${selected.ram.specs.ramModules}) يتجاوز منافذ اللوحة (${selected.motherboard.specs.ramSlots}).`,
      });
    }
  }

  // 4. Motherboard Form Factor vs Case
  if (selected.motherboard && selected.case) {
    if (!selected.motherboard.specs.formFactor || !selected.case.specs.supportedFormFactors) {
      unverifiedChecks.push({
        code: 'FORM_FACTOR_UNVERIFIED',
        messageEn: 'Motherboard form factor or case support list is missing; confirm physical fit manually.',
        messageAr: 'مقاس اللوحة الأم أو قائمة المقاسات المدعومة بالصندوق غير متوفرة.',
      });
    } else if (!selected.case.specs.supportedFormFactors.includes(selected.motherboard.specs.formFactor)) {
      issues.push({
        code: 'FORM_FACTOR_MISMATCH',
        severity: 'error',
        messageEn: `Case does not support ${selected.motherboard.specs.formFactor} motherboards.`,
        messageAr: `الصندوق المختار لا يدعم لوحات ${selected.motherboard.specs.formFactor}.`,
      });
    }
  }

  // 5. GPU Physical Length vs Case Clearance
  if (selected.gpu && selected.case) {
    if (!selected.gpu.specs.lengthMm || !selected.case.specs.maxGpuLengthMm) {
      unverifiedChecks.push({
        code: 'GPU_CLEARANCE_UNVERIFIED',
        messageEn: 'GPU length or case clearance spec is unavailable; measure physical clearance before ordering.',
        messageAr: 'طول كرت الشاشة أو مساحة الصندوق غير متوفرة؛ يرجى التحقق يدوياً قبل الشراء.',
      });
    } else if (selected.gpu.specs.lengthMm > selected.case.specs.maxGpuLengthMm) {
      issues.push({
        code: 'GPU_CLEARANCE',
        severity: 'error',
        messageEn: `GPU length (${selected.gpu.specs.lengthMm}mm) exceeds case clearance (${selected.case.specs.maxGpuLengthMm}mm).`,
        messageAr: `طول كرت الشاشة (${selected.gpu.specs.lengthMm}mm) يتجاوز المساحة المتاحة في الصندوق (${selected.case.specs.maxGpuLengthMm}mm).`,
      });
    }
    if (
      selected.gpu.specs.slotThickness !== undefined &&
      selected.gpu.specs.slotThickness >= 3.2 &&
      selected.case.specs.supportedFormFactors &&
      !selected.case.specs.supportedFormFactors.includes('ATX')
    ) {
      issues.push({
        code: 'GPU_THICKNESS_WARNING',
        severity: 'warning',
        messageEn: `GPU uses ~${selected.gpu.specs.slotThickness} slots; verify bottom shroud clearance and airflow inside a compact chassis.`,
        messageAr: `سمك كرت الشاشة حوالي ${selected.gpu.specs.slotThickness} خانات؛ تأكد من المساحة السفلية وتدفق الهواء في الصندوق المدمج.`,
      });
    }
  }

  // 6. Cooler Socket, Height, Radiator & TDP Check
  if (selected.cpu?.specs.socket && selected.cooling?.specs.supportedSockets) {
    if (!selected.cooling.specs.supportedSockets.includes(selected.cpu.specs.socket)) {
      issues.push({
        code: 'COOLER_SOCKET_MISMATCH',
        severity: 'error',
        messageEn: `Selected cooler does not list mounting support for socket ${selected.cpu.specs.socket}.`,
        messageAr: `المبرد المختار لا يدعم مقبس ${selected.cpu.specs.socket}.`,
      });
    }
  }

  if (selected.cooling?.specs.coolerType === 'air' && selected.case) {
    if (selected.cooling.specs.coolerHeightMm && selected.case.specs.maxCoolerHeightMm) {
      if (selected.cooling.specs.coolerHeightMm > selected.case.specs.maxCoolerHeightMm) {
        issues.push({
          code: 'COOLER_HEIGHT_CLEARANCE',
          severity: 'error',
          messageEn: `Air cooler height (${selected.cooling.specs.coolerHeightMm}mm) exceeds case limit (${selected.case.specs.maxCoolerHeightMm}mm).`,
          messageAr: `ارتفاع المبرد الهوائي (${selected.cooling.specs.coolerHeightMm}mm) أكبر من المساحة المدعومة بالصندوق (${selected.case.specs.maxCoolerHeightMm}mm).`,
        });
      }
    } else {
      unverifiedChecks.push({
        code: 'COOLER_HEIGHT_UNVERIFIED',
        messageEn: 'Air cooler height or case max cooler height is unavailable.',
        messageAr: 'ارتفاع المبرد الهوائي أو أقصى ارتفاع يدعمه الصندوق غير متوفر.',
      });
    }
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

  if (
    selected.cpu?.specs.tdpWatts &&
    selected.cooling?.specs.tdpRatingWatts &&
    selected.cpu.specs.tdpWatts > selected.cooling.specs.tdpRatingWatts
  ) {
    issues.push({
      code: 'COOLING_TDP_WARNING',
      severity: 'warning',
      messageEn: `CPU peak power (${selected.cpu.specs.tdpWatts}W) exceeds cooler rating (${selected.cooling.specs.tdpRatingWatts}W). Under sustained loads, thermal throttling may occur.`,
      messageAr: `استهلاك المعالج (${selected.cpu.specs.tdpWatts}W) أعلى من قدرة المبرد المقدّرة (${selected.cooling.specs.tdpRatingWatts}W). قد ترتفع الحرارة مع الضغط المستمر.`,
    });
  }

  // 7. Storage Interfaces (Primary SSD + Secondary HDD) & Case Drive Bays
  let sataNeeded = 0;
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
    if (selected.storage.specs.interface.includes('SATA')) {
      sataNeeded += 1;
    }
  }

  const activeHdd = selected.hdd && !selected.hdd.specs.isNoneOption ? selected.hdd : undefined;
  if (activeHdd) {
    sataNeeded += 1;
    if (selected.case?.specs.hddBays35 !== undefined && selected.case.specs.hddBays35 < 1) {
      issues.push({
        code: 'HDD_BAY_MISMATCH',
        severity: 'error',
        messageEn: 'Selected case has no 3.5" drive bay for the selected HDD.',
        messageAr: 'الصندوق المختار لا يحتوي على مكان مخصص لقرص HDD مقاس 3.5 بوصة.',
      });
    }
  }

  if (
    sataNeeded > 0 &&
    selected.motherboard?.specs.sataPorts !== undefined &&
    selected.motherboard.specs.sataPorts < sataNeeded
  ) {
    issues.push({
      code: 'STORAGE_INTERFACE',
      severity: 'error',
      messageEn: `Selected drives require ${sataNeeded} SATA port(s), but motherboard provides ${selected.motherboard.specs.sataPorts}.`,
      messageAr: `الأقراص المختارة تحتاج ${sataNeeded} منفذ SATA، لكن اللوحة الأم توفر ${selected.motherboard.specs.sataPorts} فقط.`,
    });
  }

  // 8. Case Fans Check
  const activeFans = selected.fans && !selected.fans.specs.isNoneOption ? selected.fans : undefined;
  if (
    activeFans?.specs.fanCount &&
    selected.case?.specs.fanSlots120 !== undefined &&
    activeFans.specs.fanCount > selected.case.specs.fanSlots120
  ) {
    issues.push({
      code: 'FAN_SLOT_WARNING',
      severity: 'warning',
      messageEn: `Selected fan pack (${activeFans.specs.fanCount} fans) exceeds typical 120mm mounting positions (${selected.case.specs.fanSlots120}) on this case.`,
      messageAr: `عدد المراوح المختار (${activeFans.specs.fanCount}) أكبر من الأماكن المتاحة المعتادة (${selected.case.specs.fanSlots120}) في هذا الصندوق.`,
    });
  }

  // 9. PSU Wattage Headroom & Connectors
  const cpuTdp = selected.cpu?.specs.tdpWatts ?? 0;
  const gpuTdp = selected.gpu?.specs.tdpWatts ?? 0;
  const systemOverheadWatts = 75;
  const hddWatts = activeHdd ? 10 : 0;
  const fansWatts = (activeFans?.specs.fanCount ?? 0) * 4;
  const estimatedTdpWatts = cpuTdp + gpuTdp + systemOverheadWatts + hddWatts + fansWatts;
  const recommendedPsuWatts = Math.max(
    Math.ceil((estimatedTdpWatts * 1.35) / 50) * 50,
    selected.gpu?.specs.recommendedPsuWatts ?? 0,
  );
  const powerBreakdown = {
    cpuWatts: cpuTdp,
    gpuWatts: gpuTdp,
    systemOverheadWatts,
    hddWatts,
    fansWatts,
    estimatedDrawWatts: estimatedTdpWatts,
    recommendedPsuWatts,
  };

  if (selected.psu) {
    if (!selected.psu.specs.wattage) {
      unverifiedChecks.push({
        code: 'PSU_WATTAGE_UNVERIFIED',
        messageEn: 'PSU wattage specification is missing; cannot verify power headroom.',
        messageAr: 'قدرة مزود الطاقة غير محددة؛ لا يمكن تأكيد كفاية الطاقة.',
      });
    } else if (selected.psu.specs.wattage < recommendedPsuWatts) {
      const isCritical = selected.psu.specs.wattage < estimatedTdpWatts;
      issues.push({
        code: 'PSU_HEADROOM',
        severity: isCritical ? 'error' : 'warning',
        messageEn: `Selected PSU (${selected.psu.specs.wattage}W) is below recommended ${recommendedPsuWatts}W for this configuration.`,
        messageAr: `مزود الطاقة المختار (${selected.psu.specs.wattage}W) أقل من القدرة الموصى بها (${recommendedPsuWatts}W).`,
      });
    }
  }

  if (selected.gpu && selected.psu) {
    const needs12Vhpwr = Boolean(selected.gpu.specs.powerConnector?.includes('12VHPWR'));
    const has12Vhpwr =
      selected.psu.specs.psuHas12Vhpwr ??
      Boolean(selected.psu.specs.connectors?.includes('12VHPWR'));

    if (needs12Vhpwr && !has12Vhpwr) {
      issues.push({
        code: 'PSU_CONNECTOR_NOTE',
        severity: 'warning',
        messageEn: 'GPU uses a 12VHPWR / 12V-2x6 connector; confirm your PSU includes a native cable or use the manufacturer adapter.',
        messageAr: 'كرت الشاشة يستخدم موصل 12VHPWR؛ تأكد من توفر كابل أصلي أو استخدام المحول المرفق.',
      });
    }

    if (
      typeof selected.gpu.specs.gpuConnectors8Pin === 'number' &&
      typeof selected.psu.specs.psuPcie8PinCount === 'number' &&
      selected.gpu.specs.gpuConnectors8Pin > selected.psu.specs.psuPcie8PinCount
    ) {
      issues.push({
        code: 'PSU_PCIE_CONNECTORS',
        severity: 'error',
        messageEn: `GPU requires ${selected.gpu.specs.gpuConnectors8Pin}× 8-pin PCIe cable(s), but PSU provides ${selected.psu.specs.psuPcie8PinCount}.`,
        messageAr: `كرت الشاشة يحتاج ${selected.gpu.specs.gpuConnectors8Pin} كابل PCIe 8-pin لكن المزود يوفر ${selected.psu.specs.psuPcie8PinCount} فقط.`,
      });
    }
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
  if ((selected.ram?.specs.capacityGb ?? 0) > 0 && (selected.ram?.specs.capacityGb ?? 0) <= 16) {
    recommendations.push({
      en: '32GB RAM is recommended for modern multitasking, development containers, and AAA gaming.',
      ar: 'ذاكرة 32GB أفضل لتعدد المهام وبيئات التطوير والألعاب الحديثة.',
    });
  }

  const pricing = calculateBuildTotalEgp(selected, options?.ownedCategories);
  const hasErrors = issues.some((i) => i.severity === 'error');
  const hasWarnings = issues.some((i) => i.severity === 'warning');

  let verificationStatus: PCVerificationStatus = 'verified';
  if (hasErrors) verificationStatus = 'incompatible';
  else if (unverifiedChecks.length > 0) verificationStatus = 'incomplete';
  else if (hasWarnings) verificationStatus = 'warnings';

  return {
    compatible: !hasErrors,
    verificationStatus,
    issues,
    unverifiedChecks,
    recommendations,
    estimatedTdpWatts,
    recommendedPsuWatts,
    powerBreakdown,
    estimatedTotalEgp: pricing.totalEgp,
    ownedCount: pricing.ownedCount,
    pricedCount: pricing.pricedCount,
    missingPriceCount: pricing.missingPriceCount,
    allPriced: pricing.allPriced,
    hasStalePrices: pricing.hasStalePrices,
    pricingAvailable: pricing.pricedCount > 0,
    priceType: pricing.priceType,
  };
}

export function encodeBuildToQuery(selection: Record<string, string>): string {
  const params = new URLSearchParams();
  for (const [key, val] of Object.entries(selection)) {
    if (val) params.set(key, val);
  }
  return params.toString();
}

export function decodeBuildFromQuery(encoded: string): Record<string, string> {
  const result: Record<string, string> = {};
  const params = new URLSearchParams(encoded.startsWith('?') ? encoded.slice(1) : encoded);
  const allowedKeys = new Set([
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
  ]);
  params.forEach((value, key) => {
    if (allowedKeys.has(key) && /^[a-z0-9_-]{2,64}$/i.test(value)) {
      result[key] = value;
    }
  });
  return result;
}

export function recommendBuildByBudgetAndWorkload(
  budgetEgp: number,
  workload: PCWorkloadId,
  components: PCComponentSpec[],
  presets: PCBuildCategoryPreset[],
  preferUpgradePath = false,
): {
  preset: PCBuildCategoryPreset;
  totalEgp: number;
  withinBudget: boolean | null;
  deltaEgp: number | null;
  pricingAvailable: boolean;
  compatibility: PCCompatibilityResult;
} {
  const byId = new Map(components.map((c) => [c.id, c]));

  const evaluated = presets.map((preset) => {
    const selected: SelectedPCComponents = {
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
    };
    const compatibility = validatePCCompatibility(selected);
    const matchesWorkload = preset.workloads?.includes(workload) ?? false;
    const isModernUpgradePath =
      selected.motherboard?.specs.socket === 'AM5' && selected.motherboard?.specs.ramType === 'DDR5';
    return {
      preset,
      totalEgp: compatibility.estimatedTotalEgp,
      pricingAvailable: compatibility.pricingAvailable && compatibility.allPriced,
      withinBudget:
        compatibility.pricingAvailable && compatibility.allPriced
          ? compatibility.estimatedTotalEgp <= budgetEgp
          : null,
      deltaEgp:
        compatibility.pricingAvailable && compatibility.allPriced
          ? compatibility.estimatedTotalEgp - budgetEgp
          : null,
      compatibility,
      matchesWorkload,
      isModernUpgradePath,
    };
  });

  const compatible = evaluated.filter((e) => e.compatibility.compatible);
  const pool = compatible.length > 0 ? compatible : evaluated;
  const workloadPool = pool.filter((e) => e.matchesWorkload);
  let activePool = workloadPool.length > 0 ? workloadPool : pool;

  if (preferUpgradePath) {
    const am5Pool = activePool.filter((e) => e.isModernUpgradePath);
    if (am5Pool.length > 0) activePool = am5Pool;
  }

  const pricedPool = activePool.filter((e) => e.pricingAvailable && e.deltaEgp !== null);
  let best = activePool[0] ?? evaluated[0];

  if (pricedPool.length > 0) {
    const within = pricedPool
      .filter((e) => e.withinBudget === true)
      .sort((a, b) => b.totalEgp - a.totalEgp);
    best =
      within[0] ??
      [...pricedPool].sort((a, b) => Math.abs(a.deltaEgp ?? 0) - Math.abs(b.deltaEgp ?? 0))[0] ??
      activePool[0];
  } else {
    // When live Amazon.eg prices are unavailable, rank honestly by workload tier vs requested budget
    const tierOrder = [
      'essential-office',
      'budget-gaming',
      'competitive-gaming',
      'gaming-1440p',
      'developer-workstation',
      'creator-workstation',
      'gaming-4k',
      'ai-workstation',
      'ultimate-custom',
    ];
    const desiredIdx =
      budgetEgp < 40000
        ? 0
        : budgetEgp < 58000
          ? 1
          : budgetEgp < 78000
            ? 2
            : budgetEgp < 105000
              ? 3
              : budgetEgp < 140000
                ? 5
                : 7;
    best =
      [...activePool].sort((a, b) => {
        const ia = tierOrder.indexOf(a.preset.id);
        const ib = tierOrder.indexOf(b.preset.id);
        return Math.abs((ia === -1 ? 3 : ia) - desiredIdx) - Math.abs((ib === -1 ? 3 : ib) - desiredIdx);
      })[0] ?? activePool[0];
  }

  return {
    preset: best.preset,
    totalEgp: best.totalEgp,
    withinBudget: best.withinBudget,
    deltaEgp: best.deltaEgp,
    pricingAvailable: best.pricingAvailable,
    compatibility: best.compatibility,
  };
}

export interface ComponentComparisonRow {
  labelEn: string;
  labelAr: string;
  valueA: string;
  valueB: string;
}

export function comparePCComponents(
  partA: PCComponentSpec,
  partB: PCComponentSpec,
): ComponentComparisonRow[] {
  const effA = getEffectiveComponentPriceEgp(partA);
  const effB = getEffectiveComponentPriceEgp(partB);
  const fmt = (eff: ReturnType<typeof getEffectiveComponentPriceEgp>) =>
    eff.price !== null && eff.price > 0
      ? `${eff.price.toLocaleString()} EGP (${eff.kind})`
      : 'Live Amazon.eg price unavailable';

  const rows: ComponentComparisonRow[] = [
    { labelEn: 'Brand', labelAr: 'الشركة', valueA: partA.brand, valueB: partB.brand },
    {
      labelEn: 'Amazon.eg Price (EGP)',
      labelAr: 'سعر أمازون مصر (ج.م)',
      valueA: fmt(effA),
      valueB: fmt(effB),
    },
  ];

  if (partA.category === 'cpu' || partB.category === 'cpu') {
    rows.push(
      { labelEn: 'Architecture', labelAr: 'المعمارية', valueA: partA.specs.architecture || 'N/A', valueB: partB.specs.architecture || 'N/A' },
      { labelEn: 'Socket', labelAr: 'المقبس', valueA: partA.specs.socket || 'N/A', valueB: partB.specs.socket || 'N/A' },
      {
        labelEn: 'Cores / Threads',
        labelAr: 'الأنوية / المسارات',
        valueA: partA.specs.cores ? `${partA.specs.cores}C / ${partA.specs.threads ?? '—'}T` : 'N/A',
        valueB: partB.specs.cores ? `${partB.specs.cores}C / ${partB.specs.threads ?? '—'}T` : 'N/A',
      },
      {
        labelEn: 'Boost Clock',
        labelAr: 'تردد التعزيز',
        valueA: partA.specs.boostClockMhz ? `${(partA.specs.boostClockMhz / 1000).toFixed(2)} GHz` : 'N/A',
        valueB: partB.specs.boostClockMhz ? `${(partB.specs.boostClockMhz / 1000).toFixed(2)} GHz` : 'N/A',
      },
      {
        labelEn: 'L3 Cache',
        labelAr: 'ذاكرة L3',
        valueA: partA.specs.l3CacheMb ? `${partA.specs.l3CacheMb} MB` : 'N/A',
        valueB: partB.specs.l3CacheMb ? `${partB.specs.l3CacheMb} MB` : 'N/A',
      },
      { labelEn: 'TDP', labelAr: 'استهلاك الطاقة', valueA: partA.specs.tdpWatts ? `${partA.specs.tdpWatts}W` : 'N/A', valueB: partB.specs.tdpWatts ? `${partB.specs.tdpWatts}W` : 'N/A' },
    );
  }

  if (partA.category === 'gpu' || partB.category === 'gpu') {
    rows.push(
      { labelEn: 'Architecture', labelAr: 'المعمارية', valueA: partA.specs.architecture || 'N/A', valueB: partB.specs.architecture || 'N/A' },
      {
        labelEn: 'VRAM',
        labelAr: 'الذاكرة الرسومية',
        valueA: partA.specs.vramGb ? `${partA.specs.vramGb} GB ${partA.specs.memoryType ?? ''}`.trim() : 'N/A',
        valueB: partB.specs.vramGb ? `${partB.specs.vramGb} GB ${partB.specs.memoryType ?? ''}`.trim() : 'N/A',
      },
      {
        labelEn: 'Bus / Bandwidth',
        labelAr: 'ناقل / عرض نطاق الذاكرة',
        valueA: partA.specs.memoryBusBit ? `${partA.specs.memoryBusBit}-bit / ${partA.specs.memoryBandwidthGbps ?? '—'} GB/s` : 'N/A',
        valueB: partB.specs.memoryBusBit ? `${partB.specs.memoryBusBit}-bit / ${partB.specs.memoryBandwidthGbps ?? '—'} GB/s` : 'N/A',
      },
      {
        labelEn: 'Boost Clock',
        labelAr: 'تردد التعزيز',
        valueA: partA.specs.boostClockMhz ? `${partA.specs.boostClockMhz} MHz` : 'N/A',
        valueB: partB.specs.boostClockMhz ? `${partB.specs.boostClockMhz} MHz` : 'N/A',
      },
      { labelEn: 'PCIe Interface', labelAr: 'واجهة PCIe', valueA: partA.specs.pcieInterface || 'N/A', valueB: partB.specs.pcieInterface || 'N/A' },
      { labelEn: 'TDP', labelAr: 'استهلاك الطاقة', valueA: partA.specs.tdpWatts ? `${partA.specs.tdpWatts}W` : 'N/A', valueB: partB.specs.tdpWatts ? `${partB.specs.tdpWatts}W` : 'N/A' },
      { labelEn: 'Length', labelAr: 'الطول', valueA: partA.specs.lengthMm ? `${partA.specs.lengthMm} mm` : 'N/A', valueB: partB.specs.lengthMm ? `${partB.specs.lengthMm} mm` : 'N/A' },
      { labelEn: 'Recommended PSU', labelAr: 'المزود الموصى به', valueA: partA.specs.recommendedPsuWatts ? `${partA.specs.recommendedPsuWatts}W` : 'N/A', valueB: partB.specs.recommendedPsuWatts ? `${partB.specs.recommendedPsuWatts}W` : 'N/A' },
      { labelEn: 'Power Connector', labelAr: 'موصل الطاقة', valueA: partA.specs.powerConnector || 'N/A', valueB: partB.specs.powerConnector || 'N/A' },
    );
  }

  return rows;
}
