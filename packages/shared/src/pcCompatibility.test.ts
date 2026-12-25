import { describe, expect, it } from 'vitest';
import { PC_BUILD_CATEGORIES, VERIFIED_PC_COMPONENTS, validatePCCompatibility } from './index.js';

describe('validatePCCompatibility', () => {
  const byId = (id: string) => VERIFIED_PC_COMPONENTS.find((c) => c.id === id);

  it('passes for compatible AM5 DDR5 ATX build', () => {
    const result = validatePCCompatibility({
      cpu: byId('cpu-r7-7800x3d'),
      motherboard: byId('mb-b650-tomahawk'),
      gpu: byId('gpu-rtx-4070-super'),
      ram: byId('ram-32gb-ddr5'),
      storage: byId('ssd-2tb-nvme'),
      psu: byId('psu-850w-gold'),
      case: byId('case-airflow-atx'),
      cooling: byId('cool-240-aio'),
    });
    expect(result.compatible).toBe(true);
    expect(result.issues.filter((i) => i.severity === 'error')).toHaveLength(0);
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

  it('validates all 8 PC build category presets are mutually compatible', () => {
    expect(PC_BUILD_CATEGORIES).toHaveLength(8);
    for (const preset of PC_BUILD_CATEGORIES) {
      const result = validatePCCompatibility({
        cpu: byId(preset.selection.cpu),
        motherboard: byId(preset.selection.motherboard),
        gpu: byId(preset.selection.gpu),
        ram: byId(preset.selection.ram),
        storage: byId(preset.selection.storage),
        psu: byId(preset.selection.psu),
        case: byId(preset.selection.case),
        cooling: byId(preset.selection.cooling),
      });
      expect(result.compatible, `Preset ${preset.id} should be compatible`).toBe(true);
    }
  });
});
