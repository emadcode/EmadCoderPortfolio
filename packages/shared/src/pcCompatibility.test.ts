import { describe, expect, it } from 'vitest';
import {
  PC_BUILD_CATEGORIES,
  VERIFIED_PC_COMPONENTS,
  calculateBuildTotalEgp,
  decodeBuildFromQuery,
  encodeBuildToQuery,
  recommendBuildByBudgetAndWorkload,
  validatePCCompatibility,
} from './index.js';

describe('validatePCCompatibility', () => {
  const byId = (id: string) => VERIFIED_PC_COMPONENTS.find((c) => c.id === id);

  it('passes for compatible AM5 DDR5 ATX build with EGP total', () => {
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
    expect(result.estimatedTotalEgp).toBeGreaterThan(80000);
    expect(result.priceType).toBe('estimated_egp');
    expect(result.unverifiedChecks).toHaveLength(0);
  });

  it('detects socket, RAM, GPU length, and radiator clearance errors', () => {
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

  it('recommends compatible builds by EGP budget and workload and sums totals', () => {
    const rec = recommendBuildByBudgetAndWorkload(
      70000,
      'gaming',
      VERIFIED_PC_COMPONENTS,
      PC_BUILD_CATEGORIES,
    );
    expect(rec.compatibility.compatible).toBe(true);
    expect(rec.totalEgp).toBeGreaterThan(0);

    const pricing = calculateBuildTotalEgp({
      cpu: byId('cpu-r5-5600'),
      hdd: byId('hdd-none'),
    });
    expect(pricing.totalEgp).toBe(6800);
    expect(pricing.missingPriceCount).toBe(0);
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
});
