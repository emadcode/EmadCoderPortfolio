import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it, vi } from 'vitest';

const source = readFileSync(new URL('../../public/sw.js', import.meta.url), 'utf8');
const scope = 'https://example.test/portfolio/preview/';
function harness() {
  const listeners: Record<string, (event: any) => void> = {};
  const cached = { headers: new Headers({ date: new Date().toUTCString() }) };
  const cache = { match: vi.fn(async () => cached), keys: vi.fn(async () => []), put: vi.fn(), delete: vi.fn() };
  const fetch = vi.fn(async () => { throw new Error('unexpected network'); });
  const caches = { open: vi.fn(async () => cache), keys: vi.fn(async () => ['emadcoder-public:/portfolio/preview/:v1:assets', 'emadcoder-public:/portfolio/:v1:assets', 'other-app']), delete: vi.fn(async () => true) };
  const self = { registration: { scope }, addEventListener: (name: string, callback: (event: any) => void) => { listeners[name] = callback; }, clients: { claim: vi.fn(async () => {}) }, skipWaiting: vi.fn() };
  const context = { self, caches, fetch, URL, Date, Response, Promise, Number };
  runInNewContext(source, context);
  const classify = runInNewContext('publicAssetKind', context) as (req: Request) => string | null;
  return { classify, listeners, fetch, cache, caches, cached };
}

describe('public preview asset caching', () => {
  it('allows only scoped public media and hashed static assets', () => {
    const { classify } = harness();
    expect(classify(new Request(scope + 'images/hardware/catalog/lap-test.webp'))).toBe('media');
    expect(classify(new Request(scope + 'models/laptops/test.glb?v=1'))).toBe('media');
    expect(classify(new Request(scope + 'assets/index-a1b2c3.js'))).toBe('static');
    expect(classify(new Request(scope + 'api/v1/private'))).toBeNull();
    expect(classify(new Request(scope + 'admin/private.webp'))).toBeNull();
    expect(classify(new Request(scope + 'models/laptops/manifest.json'))).toBeNull();
    expect(classify(new Request('https://example.test/portfolio/images/private.webp'))).toBeNull();
    expect(classify(new Request('https://external.test/images/mod.webp'))).toBeNull();
    expect(classify(new Request(scope + 'models/test.glb', { headers: { Range: 'bytes=0-20' } }))).toBeNull();
    expect(classify(new Request(scope + 'images/a.webp', { headers: { Authorization: 'test' } }))).toBeNull();
  });
  it('serves fresh cached GLB without requesting it again', async () => {
    const { listeners, fetch, cached } = harness();
    let response: Promise<unknown> | undefined;
    const tasks: Promise<unknown>[] = [];
    listeners.fetch({ request: new Request(scope + 'models/laptops/test.glb'), respondWith: (p: Promise<unknown>) => { response = p; }, waitUntil: (p: Promise<unknown>) => tasks.push(p) });
    expect(await response).toBe(cached);
    await Promise.all(tasks);
    expect(fetch).not.toHaveBeenCalled();
  });
  it('does not delete production or unrelated caches on activation', async () => {
    const { listeners, caches } = harness();
    let task: Promise<unknown> | undefined;
    listeners.activate({ waitUntil: (p: Promise<unknown>) => { task = p; } });
    await task;
    expect(caches.delete).toHaveBeenCalledTimes(1);
    expect(caches.delete).toHaveBeenCalledWith('emadcoder-public:/portfolio/preview/:v1:assets');
  });
});
