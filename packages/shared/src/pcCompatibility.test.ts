import { describe, expect, it } from 'vitest';
import {
  CURATED_HARDWARE_REVIEW_CHANNELS,
  CURATED_HARDWARE_VIDEO_TOPICS,
  EGYPTIAN_MARKET_LAPTOPS,
  EUROPEAN_HARDWARE_RETAILERS,
  PC_BUILD_CATEGORIES,
  VERIFIED_PC_COMPONENTS,
  calculateBuildTotalEgp,
  decodeBuildFromQuery,
  encodeBuildToQuery,
  recommendBuildByBudgetAndWorkload,
  searchHardwareCatalog,
  validatePCCompatibility,
} from './index.js';

describe('validatePCCompatibility', () => {
  const byId = (id: string) => VERIFIED_PC_COMPONENTS.find((c) => c.id === id);

  it('passes for compatible AM5 DDR5 ATX build and honestly reports unavailable live Amazon.eg prices', () => {
    const result = validatePCCompatibility({
      cpu: byId('cpu-r7-7800x3d'),
      motherboard: byId('mb-b650-tomahawk'),
      gpu: byId('gpu-rtx-4070-super'),
      ram: byId('ram-32gb-ddr5'),
      storage: byId('ssd-2tb-nvme'),
      hdd: byId('hdd-2tb-sata'),
      psu: byId('psu-850w-gold'),
      case: byId('case-airflow-atx'),
      cooling: byId('cool-240-aio'),
      fans: byId('fans-3pack-120-pwm'),
    });
    expect(result.compatible).toBe(true);
    expect(result.issues.filter((i) => i.severity === 'error')).toHaveLength(0);
    expect(result.unverifiedChecks).toHaveLength(0);
    expect(result.pricingAvailable).toBe(false);
    expect(result.priceType).toBe('unavailable');
    expect(result.estimatedTotalEgp).toBe(0);
  });

  it('detects socket, RAM, GPU length, and radiator clearance errors without emitting mismatched BIOS advisories', () => {
    const result = validatePCCompatibility({
      cpu: byId('cpu-r7-7800x3d'), // AM5
      motherboard: byId('mb-b550m-pro'), // AM4, DDR4
      gpu: byId('gpu-rtx-4090'), // 356mm
      ram: byId('ram-32gb-ddr5'), // DDR5
      case: byId('case-compact-matx'), // max 310mm GPU, max 240mm rad
      cooling: byId('cool-360-aio'), // 360mm
      psu: byId('psu-650w-bronze'),
    });
    expect(result.compatible).toBe(false);
    const codes = result.issues.map((i) => i.code);
    expect(codes).toContain('SOCKET_MISMATCH');
    expect(codes).toContain('RAM_TYPE_MISMATCH');
    expect(codes).toContain('GPU_CLEARANCE');
    expect(codes).toContain('RADIATOR_CLEARANCE');
    expect(codes).toContain('PSU_HEADROOM');
    expect(codes).not.toContain('BIOS_ADVISORY');
  });

  it('reports incomplete verification when critical specs are missing', () => {
    const incompleteResult = validatePCCompatibility({
      cpu: {
        id: 'custom-cpu',
        category: 'cpu',
        name: 'Unknown CPU',
        brand: 'Unknown',
        descriptionEn: '',
        descriptionAr: '',
        specs: {},
      },
      motherboard: byId('mb-b650-tomahawk'),
    });
    expect(incompleteResult.verificationStatus).toBe('incomplete');
    expect(incompleteResult.unverifiedChecks.some((c) => c.code === 'SOCKET_UNVERIFIED')).toBe(true);
  });

  it('encodes and decodes shareable build query strings safely', () => {
    const encoded = encodeBuildToQuery({
      cpu: 'cpu-r7-7800x3d',
      gpu: 'gpu-rtx-4070-super',
      hdd: 'hdd-2tb-sata',
    });
    const decoded = decodeBuildFromQuery(`${encoded}&badkey=evil&cpu2=drop`);
    expect(decoded).toEqual({
      cpu: 'cpu-r7-7800x3d',
      gpu: 'gpu-rtx-4070-super',
      hdd: 'hdd-2tb-sata',
    });
  });

  it('sums real live prices when supplied and respects unavailable prices honestly', () => {
    const liveCpu = { ...byId('cpu-r5-5600')!, livePriceEgp: 6850, priceStatus: 'live' as const };
    const staleGpu = { ...byId('gpu-rtx-4060')!, livePriceEgp: 17500, priceStatus: 'stale' as const };
    const pricing = calculateBuildTotalEgp({
      cpu: liveCpu,
      gpu: staleGpu,
      hdd: byId('hdd-none'),
    });
    expect(pricing.totalEgp).toBe(24350);
    expect(pricing.allPriced).toBe(true);
    expect(pricing.hasStalePrices).toBe(true);
    expect(pricing.priceType).toBe('mixed');

    const rec = recommendBuildByBudgetAndWorkload(
      70000,
      'gaming',
      VERIFIED_PC_COMPONENTS,
      PC_BUILD_CATEGORIES,
      true,
    );
    expect(rec.compatibility.compatible).toBe(true);
    expect(rec.pricingAvailable).toBe(false);
    expect(rec.withinBudget).toBeNull();
  });

  it('validates all 9 PC build category presets are mutually compatible', () => {
    expect(PC_BUILD_CATEGORIES).toHaveLength(9);
    for (const preset of PC_BUILD_CATEGORIES) {
      const result = validatePCCompatibility({
        cpu: byId(preset.selection.cpu),
        motherboard: byId(preset.selection.motherboard),
        gpu: byId(preset.selection.gpu),
        ram: byId(preset.selection.ram),
        storage: byId(preset.selection.storage),
        hdd: preset.selection.hdd ? byId(preset.selection.hdd) : undefined,
        psu: byId(preset.selection.psu),
        case: byId(preset.selection.case),
        cooling: byId(preset.selection.cooling),
        fans: preset.selection.fans ? byId(preset.selection.fans) : undefined,
      });
      expect(result.compatible, `Preset ${preset.id} should be compatible`).toBe(true);
    }
  });

  it('excludes owned components from purchase total while still validating compatibility and wattage', () => {
    const ownedGpu = { ...byId('gpu-rtx-4090')!, livePriceEgp: 95000, priceStatus: 'live' as const };
    const cpu = { ...byId('cpu-r7-7800x3d')!, livePriceEgp: 22000, priceStatus: 'live' as const };
    const result = validatePCCompatibility(
      {
        cpu,
        motherboard: byId('mb-b650-tomahawk'),
        gpu: ownedGpu,
        case: byId('case-compact-matx'), // 310mm max vs 356mm RTX 4090
        psu: byId('psu-650w-bronze'),
      },
      { ownedCategories: ['gpu'] },
    );
    expect(result.ownedCount).toBe(1);
    expect(result.estimatedTotalEgp).toBe(22000);
    expect(result.compatible).toBe(false);
    expect(result.issues.map((i) => i.code)).toContain('GPU_CLEARANCE');
    expect(result.issues.map((i) => i.code)).toContain('PSU_HEADROOM');
  });

  it('supports fuzzy EN and Arabic-alias hardware search plus EU retailers and review channels', () => {
    expect(EUROPEAN_HARDWARE_RETAILERS.length).toBe(5);
    expect(CURATED_HARDWARE_REVIEW_CHANNELS.length).toBeGreaterThanOrEqual(5);

    const rtxHits = searchHardwareCatalog('rtx4070');
    expect(rtxHits.some((h) => h.id === 'gpu-rtx-4070-super')).toBe(true);

    const cpuHits = searchHardwareCatalog('7800x3d');
    expect(cpuHits.some((h) => h.id === 'cpu-r7-7800x3d')).toBe(true);

    const arGpuHits = searchHardwareCatalog('كرت شاشة');
    expect(arGpuHits.length).toBeGreaterThan(0);
    expect(arGpuHits.every((h) => h.category === 'gpu')).toBe(true);

    const arLapHits = searchHardwareCatalog('لابتوب');
    expect(arLapHits.length).toBeGreaterThan(0);
    expect(arLapHits.every((h) => h.kind === 'laptop')).toBe(true);
  });

  it('includes Intel Arc GPUs, laptop visual classifications, and video topics', () => {
    const arcB580 = byId('gpu-arc-b580');
    const arcA770 = byId('gpu-arc-a770');
    expect(arcB580?.brand).toBe('Intel');
    expect(arcB580?.specs.vramGb).toBe(12);
    expect(arcA770?.brand).toBe('Intel');
    expect(arcA770?.specs.vramGb).toBe(16);

    const mac = EGYPTIAN_MARKET_LAPTOPS.find((l) => l.id === 'lap-macbook-air-m3-13');
    const loq = EGYPTIAN_MARKET_LAPTOPS.find((l) => l.id === 'lap-loq-15irx9');
    expect(mac?.visualAssetClass).toBe('photography_only');
    expect(mac?.hasVerifiedInternals).toBe(false);
    expect(mac?.verifiedHotspots).not.toContain('cooling');
    expect(loq?.visualAssetClass).toBe('approximate_3d');
    expect(loq?.hasVerifiedInternals).toBe(true);

    expect(CURATED_HARDWARE_VIDEO_TOPICS.length).toBe(7);
  });

  it('computes transparent powerBreakdown and emits GPU thickness warnings on compact cases', () => {
    const res = validatePCCompatibility({
      cpu: byId('cpu-r7-7800x3d'),
      gpu: byId('gpu-rtx-4090'),
      case: byId('case-compact-matx'),
      motherboard: byId('mb-b650-tomahawk'),
      ram: byId('ram-32gb-ddr5'),
      psu: byId('psu-850w-gold'),
    });
    expect(res.powerBreakdown.estimatedDrawWatts).toBe(
      res.powerBreakdown.cpuWatts +
        res.powerBreakdown.gpuWatts +
        res.powerBreakdown.systemOverheadWatts +
        res.powerBreakdown.hddWatts +
        res.powerBreakdown.fansWatts,
    );
    expect(res.powerBreakdown.recommendedPsuWatts).toBeGreaterThan(res.powerBreakdown.estimatedDrawWatts);
    expect(res.issues.some((i) => i.code === 'GPU_THICKNESS_WARNING')).toBe(true);
  });

  it('exposes verified ssdFormFactor, coolingFansCount, and upgrade warnings on key laptops', () => {
    const lat = EGYPTIAN_MARKET_LAPTOPS.find((l) => l.id === 'lap-latitude-5440');
    const tp = EGYPTIAN_MARKET_LAPTOPS.find((l) => l.id === 'lap-thinkpad-e14-g5');
    const loq = EGYPTIAN_MARKET_LAPTOPS.find((l) => l.id === 'lap-loq-15irx9');
    const mac = EGYPTIAN_MARKET_LAPTOPS.find((l) => l.id === 'lap-macbook-air-m3-13');

    expect(lat?.ssdFormFactor).toBe('M.2 2230');
    expect(lat?.coolingFansCount).toBe(1);
    expect(lat?.upgradeWarningsEn?.length).toBeGreaterThan(0);

    expect(tp?.ssdFormFactor).toBe('M.2 2242');
    expect(tp?.coolingFansCount).toBe(1);
    expect(tp?.verifiedPorts?.length).toBeGreaterThan(0);

    expect(loq?.ssdFormFactor).toBe('M.2 2280');
    expect(loq?.coolingFansCount).toBe(2);

    expect(mac?.ssdFormFactor).toBe('Soldered');
    expect(mac?.coolingFansCount).toBe(0);
  });

  it('covers all 11 manufacturers with zero cross-brand image reuse and accurate flagship layouts', () => {
    const brands = new Set(EGYPTIAN_MARKET_LAPTOPS.map((l) => l.brand));
    for (const expected of [
      'Lenovo',
      'Dell',
      'ASUS',
      'MSI',
      'HP',
      'Acer',
      'GIGABYTE',
      'Apple',
      'Razer',
      'Samsung',
      'Microsoft',
    ]) {
      expect(brands.has(expected), `Missing brand: ${expected}`).toBe(true);
    }

    // Zero cross-brand mismatched local image reuse
    const nonEmptyImages = EGYPTIAN_MARKET_LAPTOPS.filter((l) => l.image.trim().length > 0);
    const seen = new Map<string, string>();
    for (const lap of nonEmptyImages) {
      const prevBrand = seen.get(lap.image);
      if (prevBrand) {
        expect(prevBrand).toBe(lap.brand);
      } else {
        seen.set(lap.image, lap.brand);
      }
    }

    const cyborg = EGYPTIAN_MARKET_LAPTOPS.find((l) => l.id === 'lap-msi-cyborg-15-a13vf');
    const tuf = EGYPTIAN_MARKET_LAPTOPS.find((l) => l.id === 'lap-tuf-a15-fa507nu');
    const loq = EGYPTIAN_MARKET_LAPTOPS.find((l) => l.id === 'lap-loq-15irx9');
    const lat = EGYPTIAN_MARKET_LAPTOPS.find((l) => l.id === 'lap-latitude-5440');

    expect(cyborg?.coolingFansCount).toBe(1);
    expect(cyborg?.internalLayout?.ssdHasEmptyFootprint).toBe(true);
    expect(tuf?.internalLayout?.exhaustVents).toBe(4);
    expect(tuf?.internalLayout?.batteryWh).toBe(90);
    expect(loq?.internalLayout?.ramShieldType).toBe('metal_plate');
    expect(lat?.internalLayout?.bottomScrewCount).toBe(8);

    // Wave H: 36 verified models across 11 brands, productFamily metadata, expanded PC parts
    expect(EGYPTIAN_MARKET_LAPTOPS.length).toBeGreaterThanOrEqual(33);
    for (const lap of EGYPTIAN_MARKET_LAPTOPS) {
      expect(Boolean(lap.productFamily), `Missing productFamily on ${lap.id}`).toBe(true);
    }
    expect(byId('cpu-r5-7500f')?.specs.socket).toBe('AM5');
    expect(byId('gpu-rtx-4080-super')?.specs.vramGb).toBe(16);
    expect(byId('acc-dell-u2723qe-4k')?.brand).toBe('Dell');
  });
});
