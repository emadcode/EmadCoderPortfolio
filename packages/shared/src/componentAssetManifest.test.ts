import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { COMPONENT_ASSET_MANIFEST } from './componentAssetManifest.js';
import { VERIFIED_PC_COMPONENTS } from './seedData.js';

const THIS_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(THIS_DIR, '../../..');
const WEB_PUBLIC = path.join(REPO_ROOT, 'apps', 'web', 'public');

describe('Per-Model Desktop PC Component 3D Asset Manifest Integrity', () => {
  const inspectable = VERIFIED_PC_COMPONENTS.filter(
    (c) => !c.specs?.isNoneOption && !['fans', 'accessory'].includes(c.category),
  );

  it('has strict 1:1 parity across all 42 inspectable desktop PC components', () => {
    expect(inspectable.length).toBe(42);
    expect(COMPONENT_ASSET_MANIFEST.length).toBe(42);
    expect(new Set(COMPONENT_ASSET_MANIFEST.map((c) => c.componentId))).toEqual(
      new Set(inspectable.map((c) => c.id)),
    );
  });

  it('verifies unique SHA-256 hashes, geometry fingerprints, glTF 2.0 headers, and honest disclosures', () => {
    const shas = new Set<string>();
    const fps = new Set<string>();

    for (const entry of COMPONENT_ASSET_MANIFEST) {
      expect(entry.accuracyStatus).toBe('reference_based_model');
      expect(entry.accuracyDisclosureEn.length).toBeGreaterThan(20);
      expect(entry.accuracyDisclosureAr.length).toBeGreaterThan(20);

      expect(shas.has(entry.assetSha256)).toBe(false);
      shas.add(entry.assetSha256);
      expect(fps.has(entry.geometryFingerprint)).toBe(false);
      fps.add(entry.geometryFingerprint);

      const filePath = path.join(WEB_PUBLIC, entry.assetPath);
      expect(fs.existsSync(filePath), `Missing ${entry.assetPath}`).toBe(true);
      const buf = fs.readFileSync(filePath);
      expect(buf.length).toBe(entry.fileSizeBytes);
      expect(buf.length).toBeLessThan(350_000);
      expect(buf.subarray(0, 4).toString('ascii')).toBe('glTF');
      expect(buf.readUInt32LE(4)).toBe(2);
      expect(crypto.createHash('sha256').update(buf).digest('hex')).toBe(entry.assetSha256);
    }
  });
});
