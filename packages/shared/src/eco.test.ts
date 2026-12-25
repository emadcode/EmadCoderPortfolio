import { describe, expect, it } from 'vitest';
import { EcoToolActionSchema, recommendPCBuildForQuery } from './eco.js';

describe('E.C.O shared schemas & hardware consultant', () => {
  it('recommends verified compatible builds for workload queries', () => {
    const gaming = recommendPCBuildForQuery('Need a 1440p gaming PC around 65000 EGP');
    expect(gaming.presetId).toBe('gaming-1440p');
    expect(gaming.compatibility.compatible).toBe(true);
    expect(gaming.detectedBudgetEgp).toBe(65000);
    expect(gaming.noteEn.toLowerCase()).toContain('not fabricated');

    const ai = recommendPCBuildForQuery('local AI workstation for LLM workloads');
    expect(ai.presetId).toBe('ai-workstation');
    expect(ai.compatibility.compatible).toBe(true);

    const office = recommendPCBuildForQuery('جهاز مكتب ومذاكرة');
    expect(office.presetId).toBe('essential-office');
  });

  it('strictly enforces EcoToolActionSchema allowlist', () => {
    expect(EcoToolActionSchema.safeParse({ type: 'navigate_to', target: 'hardware' }).success).toBe(true);
    expect(EcoToolActionSchema.safeParse({ type: 'navigate_to', target: 'admin' }).success).toBe(false);
    expect(EcoToolActionSchema.safeParse({ type: 'execute_js', code: 'alert(1)' }).success).toBe(false);
    expect(EcoToolActionSchema.safeParse({ type: 'reset_3d_camera', scene: 'hardware' }).success).toBe(true);
  });
});
