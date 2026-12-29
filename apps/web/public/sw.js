/* Public-only, scoped cache. Never cache private API or navigation HTML. */
const SCOPE = new URL(self.registration.scope);
const PREFIX = 'emadcoder-public:' + SCOPE.pathname + ':';
const VERSION = 'v2';
const STATIC_CACHE = PREFIX + VERSION + ':assets';
const MEDIA_CACHE = PREFIX + VERSION + ':media';
const OFFLINE_URL = new URL('offline.html', SCOPE).href;
const MAX_MEDIA_BYTES = 12 * 1024 * 1024;
const MEDIA_TTL_MS = 24 * 60 * 60 * 1000;

function publicAssetKind(req) {
  if (req.method !== 'GET' || req.headers.has('authorization') || req.headers.has('range')) return null;
  const url = new URL(req.url);
  if (url.origin !== SCOPE.origin || !url.pathname.startsWith(SCOPE.pathname)) return null;
  const path = url.pathname.slice(SCOPE.pathname.length);
  if (/^(?:api|admin|auth)(?:\/|$)/i.test(path) || req.mode === 'navigate') return null;
  // Vite hashes these names; no revalidation required.
  if (/^assets\/[\w.-]+-[\w-]+\.(?:js|css|wasm|woff2?|png|webp|jpg|jpeg|svg)$/i.test(path)) return 'static';
  // Explicit public media extensions only. JSON stays network-led; no user data here.
  if (/^images\/[\w./-]+\.(?:webp|png|jpe?g|avif|svg)$/i.test(path)) return 'media';
  if (/^models\/[\w./-]+\.glb$/i.test(path)) return 'media';
  if (/^draco\/[\w./-]+\.(?:js|wasm)$/i.test(path)) return 'media';
  return null;
}

async function trim(cache, maximum) {
  const keys = await cache.keys();
  await Promise.all(keys.slice(0, Math.max(0, keys.length - maximum)).map(key => cache.delete(key)));
}

function isCacheable(res, kind) {
  if (!res.ok || res.status !== 200 || res.type !== 'basic' || res.redirected) return false;
  if (/\b(?:no-store|private)\b/i.test(res.headers.get('cache-control') || '')) return false;
  if (kind === 'media') {
    const size = Number(res.headers.get('content-length'));
    if (!Number.isFinite(size) || size <= 0 || size > MAX_MEDIA_BYTES) return false;
  }
  return true;
}

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(STATIC_CACHE).then(cache => cache.add(OFFLINE_URL)).catch(() => {}));
  self.skipWaiting();
});
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== STATIC_CACHE && k !== MEDIA_CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== SCOPE.origin || !url.pathname.startsWith(SCOPE.pathname)) return;
  const relative = url.pathname.slice(SCOPE.pathname.length);
  if (/^(?:api|admin|auth)(?:\/|$)/i.test(relative) || req.headers.has('authorization')) return;
  if (req.mode === 'navigate') {
    event.respondWith(fetch(req).catch(async () => {
      const cache = await caches.open(STATIC_CACHE);
      return (await cache.match(OFFLINE_URL)) || Response.error();
    }));
    return;
  }
  const kind = publicAssetKind(req);
  if (!kind) return;
  const cacheName = kind === 'static' ? STATIC_CACHE : MEDIA_CACHE;
  const cached = caches.open(cacheName).then(async cache => ({ cache, response: await cache.match(req) })).catch(() => ({ cache: null, response: undefined }));
  // Reuse local media immediately. Refresh mutable public media in the background
  // once stale; a failed refresh does not discard the previously working resource.
  const update = cached.then(async ({ cache, response }) => {
    const date = response ? Date.parse(response.headers.get('date') || '') : 0;
    if (response && req.cache !== 'reload' && (kind === 'static' || (Number.isFinite(date) && Date.now() - date < MEDIA_TTL_MS))) return response;
    const res = await fetch(req);
    if (cache && isCacheable(res, kind)) {
      const clone = res.clone();
      event.waitUntil(cache.put(req, clone).then(() => trim(cache, kind === 'static' ? 100 : 90)).catch(() => {}));
    }
    return res;
  });
  event.waitUntil(update.then(() => undefined, () => undefined));
  event.respondWith(cached.then(({response}) => req.cache === 'reload' ? update : response || update));
});
