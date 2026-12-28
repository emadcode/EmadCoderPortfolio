import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { EGYPTIAN_MARKET_LAPTOPS } from './index.js';
import {
  LAPTOP_ASSET_MANIFEST,
  getLaptopAssetManifest,
} from './laptopAssetManifest.js';

const THIS_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(THIS_DIR, '../../..');
const WEB_PUBLIC = path.join(REPO_ROOT, 'apps', 'web', 'public');
const LAPTOP_MODELS_DIR = path.join(WEB_PUBLIC, 'models', 'laptops');

const REQUIRED_GLTF_NODES = [
  'laptop_root',
  'lid_assembly',
  'hinges',
  'chassis_base',
  'keyboard_deck',
  'bottom_cover',
  'bottom_screws',
  'motherboard',
  'cpu_die',
  'cooling_assembly',
  'ram_assembly',
  'ssd_assembly',
  'battery_pack',
  'wifi_module',
  'speakers',
];

function parseGlbJsonChunk(buf: Buffer): {
  magic: string;
  version: number;
  length: number;
  gltf: { nodes?: Array<{ name?: string }> };
} {
  const magic = buf.subarray(0, 4).toString('ascii');
  const version = buf.readUInt32LE(4);
  const length = buf.readUInt32LE(8);
  const jsonChunkLen = buf.readUInt32LE(12);
  const jsonChunkType = buf.readUInt32LE(16);
  expect(jsonChunkType).toBe(0x4e4f534a); // 'JSON'
  const jsonStr = buf.subarray(20, 20 + jsonChunkLen).toString('utf8');
  return { magic, version, length, gltf: JSON.parse(jsonStr) };
}

describe('Per-Model Laptop 3D Asset Manifest & Anti-Duplication Integrity', () => {
  it('has strict 1:1 parity with all 39 catalog laptops', () => {
    expect(EGYPTIAN_MARKET_LAPTOPS.length).toBe(39);
    expect(LAPTOP_ASSET_MANIFEST.length).toBe(EGYPTIAN_MARKET_LAPTOPS.length);

    const catalogIds = new Set(EGYPTIAN_MARKET_LAPTOPS.map((l) => l.id));
    const manifestIds = new Set(LAPTOP_ASSET_MANIFEST.map((m) => m.modelId));
    expect(manifestIds).toEqual(catalogIds);

    for (const lap of EGYPTIAN_MARKET_LAPTOPS) {
      const entry = getLaptopAssetManifest(lap.id);
      expect(entry).toBeDefined();
      expect(entry?.modelNumber).toBe(lap.modelNumber);
      expect(entry?.brand).toBe(lap.brand);
    }
  });

  it('has strictly unique asset paths, SHA-256 hashes, and geometry fingerprints', () => {
    const paths = new Set<string>();
    const shas = new Set<string>();
    const fps = new Set<string>();

    for (const entry of LAPTOP_ASSET_MANIFEST) {
      expect(entry.assetPath).toBeTruthy();
      expect(entry.assetPath).toContain(entry.modelId);
      expect(paths.has(entry.assetPath!)).toBe(false);
      paths.add(entry.assetPath!);

      expect(entry.assetSha256).toBeTruthy();
      expect(shas.has(entry.assetSha256!)).toBe(false);
      shas.add(entry.assetSha256!);

      expect(entry.geometryFingerprint).toBeTruthy();
      expect(fps.has(entry.geometryFingerprint!)).toBe(false);
      fps.add(entry.geometryFingerprint!);
    }

    expect(paths.size).toBe(39);
    expect(shas.size).toBe(39);
    expect(fps.size).toBe(39);
  });

  it('verifies every GLB binary on disk matches its manifest SHA-256, structural nodes, fan count, and dGPU presence', () => {
    for (const entry of LAPTOP_ASSET_MANIFEST) {
      const filePath = path.join(WEB_PUBLIC, entry.assetPath!);
      expect(fs.existsSync(filePath), `Missing GLB: ${filePath}`).toBe(true);

      const buf = fs.readFileSync(filePath);
      expect(buf.length).toBeGreaterThan(10_000);
      expect(buf.length).toBeLessThan(500_000);
      expect(buf.length).toBe(entry.fileSizeBytes);

      const sha = crypto.createHash('sha256').update(buf).digest('hex');
      expect(sha, `SHA mismatch for ${entry.modelId}`).toBe(entry.assetSha256);

      const parsed = parseGlbJsonChunk(buf);
      expect(parsed.magic).toBe('glTF');
      expect(parsed.version).toBe(2);
      expect(parsed.length).toBe(buf.length);

      const nodeNames = new Set((parsed.gltf.nodes ?? []).map((n) => n.name ?? ''));
      for (const req of REQUIRED_GLTF_NODES) {
        expect(nodeNames.has(req), `${entry.modelId} missing node "${req}"`).toBe(true);
      }

      const rotorCount = [...nodeNames].filter((n) => n.startsWith('fan_rotor_')).length;
      expect(rotorCount, `${entry.modelId} fan rotor mismatch`).toBe(entry.fanCount);

      expect(nodeNames.has('gpu_die'), `${entry.modelId} gpu_die mismatch`).toBe(entry.hasDiscreteGpu);
    }

    // Spot-check key architectural diversity requirements
    expect(getLaptopAssetManifest('lap-macbook-air-m3-13')?.fanCount).toBe(0);
    expect(getLaptopAssetManifest('lap-macbook-air-m4-13')?.fanCount).toBe(0);
    expect(getLaptopAssetManifest('lap-msi-cyborg-15-a13vf')?.fanCount).toBe(1);
    expect(getLaptopAssetManifest('lap-msi-cyborg-15-a13ve')?.fanCount).toBe(1);
    expect(getLaptopAssetManifest('lap-rog-strix-g16-g614')?.fanCount).toBe(3);
    expect(getLaptopAssetManifest('lap-proart-p16-h7606')?.fanCount).toBe(3);
    expect(getLaptopAssetManifest('lap-macbook-pro-14-m3-pro')?.fanCount).toBe(2);
  });

  it('keeps runtime manifest.json synchronized with TypeScript manifest', () => {
    const jsonPath = path.join(LAPTOP_MODELS_DIR, 'manifest.json');
    expect(fs.existsSync(jsonPath)).toBe(true);
    const parsed = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
    expect(parsed.length).toBe(LAPTOP_ASSET_MANIFEST.length);
    expect(parsed[0].assetSha256).toBe(LAPTOP_ASSET_MANIFEST[0].assetSha256);
  });

  it('discloses accuracy limitations honestly and removes legacy generic laptop GLBs', () => {
    for (const entry of LAPTOP_ASSET_MANIFEST) {
      expect(entry.accuracyStatus).not.toBe('oem_cad_verified');
      expect(entry.accuracyDisclosureEn.length).toBeGreaterThan(20);
      expect(entry.accuracyDisclosureAr.length).toBeGreaterThan(20);
      expect(entry.license.length).toBeGreaterThan(5);
      expect(entry.source.length).toBeGreaterThan(5);
    }

    // Legacy generic shared laptop GLBs must stay deleted
    expect(fs.existsSync(path.join(WEB_PUBLIC, 'models', 'hardware', 'laptop-gaming.glb'))).toBe(false);
    expect(fs.existsSync(path.join(WEB_PUBLIC, 'models', 'hardware', 'laptop-pro.glb'))).toBe(false);

    // No source code references to deleted shared generic laptop GLBs
    const loaderSrc = fs.readFileSync(
      path.join(REPO_ROOT, 'apps', 'web', 'src', 'components', 'three', 'hardwareLoader.tsx'),
      'utf8',
    );
    const sceneSrc = fs.readFileSync(
      path.join(REPO_ROOT, 'apps', 'web', 'src', 'components', 'three', 'LaptopDiagnosticScene.tsx'),
      'utf8',
    );
    expect(loaderSrc).not.toMatch(/laptop-gaming\.glb|laptop-pro\.glb|laptopGaming|laptopPro/);
    expect(sceneSrc).not.toMatch(/laptop-gaming\.glb|laptop-pro\.glb|laptopGaming|laptopPro/);
  });
});
