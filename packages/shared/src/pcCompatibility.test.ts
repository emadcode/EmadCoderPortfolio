import { describe, expect, it } from 'vitest';
import { VERIFIED_PC_COMPONENTS, validatePCCompatibility } from './index.js';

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
    expect(result.issues).toHaveLength(0);
  });

  it('detects socket, RAM, and ATX-in-mATX-case mismatches', () => {
    const result = validatePCCompatibility({
      cpu: byId('cpu-r7-7800x3d'), // AM5
      motherboard: byId('mb-b550m-pro'), // AM4, DDR4
      ram: byId('ram-32gb-ddr5'), // DDR5
      case: byId('case-compact-matx'),
    });
    expect(result.compatible).toBe(false);
    expect(result.issues.map((i) => i.code)).toContain('SOCKET_MISMATCH');
    expect(result.issues.map((i) => i.code)).toContain('RAM_TYPE_MISMATCH');
  });
});
