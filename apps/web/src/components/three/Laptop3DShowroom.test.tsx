import type { LaptopAssetManifestEntry } from '@emadcoder/shared';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import Laptop3DShowroom from './Laptop3DShowroom.js';

const UNAVAILABLE_FIXTURE: LaptopAssetManifestEntry = {
  modelId: 'lap-latitude-5440',
  brand: 'Dell',
  modelName: 'Dell Latitude 5440',
  modelNumber: 'Latitude 5440',
  generation: '13th Gen',
  assetPath: null,
  assetSha256: null,
  geometryFingerprint: null,
  archetype: 'dell_enterprise',
  vertexCount: 0,
  triangleCount: 0,
  fileSizeBytes: 0,
  dimensionsMm: { width: 321.4, depth: 212, heightFront: 19.1, heightRear: 21 },
  fanCount: 1,
  hasDiscreteGpu: false,
  ramSoldered: false,
  ssdSlots: 1,
  exhaustVents: [],
  hingePivot: [0, 0, 0],
  partAnchors: {
    display: [0, 0, 0], keyboard: [0, 0, 0], ports: [0, 0, 0], cover: [0, 0, 0],
    cooling: [0, 0, 0], motherboard: [0, 0, 0], ram: [0, 0, 0], ssd: [0, 0, 0],
    wifi: [0, 0, 0], speakers: [0, 0, 0], battery: [0, 0, 0],
  },
  source: 'Test fixture',
  sourceUrl: '',
  license: 'Internal test',
  accuracyStatus: 'unavailable',
  accuracyDisclosureEn: 'Unavailable for test',
  accuracyDisclosureAr: 'غير متوفر',
  verifiedDate: '2026-12-28',
};

describe('Laptop3DShowroom no-generic-fallback gate', () => {
  it('renders honest unavailable state and fallback photography when assetManifest is missing', () => {
    const html = renderToStaticMarkup(
      <Laptop3DShowroom
        laptopId="lap-custom-unmodeled"
        laptopName="Test Custom Laptop"
        modelNumber="TEST-001"
        selectedPart={null}
        onSelectPart={() => {}}
        fallback={<div data-testid="ref-photo-fallback">Reference photo placeholder</div>}
      />,
    );

    expect(html).toContain('data-testid="laptop-3d-unavailable"');
    expect(html).toContain('Dedicated 3D model unavailable');
    expect(html).toContain('data-testid="ref-photo-fallback"');
    expect(html).not.toContain('<canvas');
  });

  it('renders honest unavailable state when accuracyStatus is unavailable', () => {
    const html = renderToStaticMarkup(
      <Laptop3DShowroom
        laptopId="lap-latitude-5440"
        laptopName="Dell Latitude 5440"
        modelNumber="Latitude 5440"
        assetManifest={UNAVAILABLE_FIXTURE}
        selectedPart={null}
        onSelectPart={() => {}}
        fallback={<img src="test.jpg" alt="Fallback" />}
      />,
    );

    expect(html).toContain('data-testid="laptop-3d-unavailable"');
    expect(html).toContain('Shared generic chassis fallbacks have been removed');
    expect(html).not.toContain('<canvas');
  });
});
