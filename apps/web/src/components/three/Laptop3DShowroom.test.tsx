import { getLaptopAssetManifest } from '@emadcoder/shared';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import Laptop3DShowroom from './Laptop3DShowroom.js';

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
    const base = getLaptopAssetManifest('lap-latitude-5440')!;
    const html = renderToStaticMarkup(
      <Laptop3DShowroom
        laptopId="lap-latitude-5440"
        laptopName="Dell Latitude 5440"
        modelNumber="Latitude 5440"
        assetManifest={{ ...base, assetPath: null, accuracyStatus: 'unavailable' }}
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
