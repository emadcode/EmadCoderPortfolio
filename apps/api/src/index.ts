import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { adminRoutes } from './routes/admin.js';
import { publicRoutes } from './routes/public.js';
import { randomTokenHex } from './security.js';
import { ensureSeeded } from './seed.js';
import { runAmazonEgyptPriceSync } from './services/amazonPricing.js';
import type { AppVariables, EnvBindings } from './types.js';

export function createApp() {
  const app = new Hono<{ Bindings: EnvBindings; Variables: AppVariables }>();

  app.use('*', async (c, next) => {
    c.set('requestId', randomTokenHex(8));
    await next();
    c.header('X-Content-Type-Options', 'nosniff');
    c.header('X-Frame-Options', 'DENY');
    c.header('Referrer-Policy', 'strict-origin-when-cross-origin');
    c.header('Permissions-Policy', 'camera=(), geolocation=(), payment=()');
    c.header('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'; base-uri 'none'");
    c.header('Cross-Origin-Resource-Policy', 'same-site');
    if (c.req.path === '/api/v1/contact' || c.req.path.startsWith('/api/v1/admin/')) {
      c.header('Cache-Control', 'no-store, no-cache, must-revalidate');
    }
    if (c.env.ENVIRONMENT === 'production' || c.env.ENVIRONMENT === 'staging') {
      c.header('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
  });

  app.use('/api/*', async (c, next) => {
    const isUpload = c.req.path === '/api/v1/admin/media/upload';
    const maxBytes = isUpload ? 16 * 1024 * 1024 : 64 * 1024;
    const contentLength = Number(c.req.header('Content-Length') || '0');
    if (Number.isFinite(contentLength) && contentLength > maxBytes) {
      return c.json(
        { ok: false, error: 'PAYLOAD_TOO_LARGE', message: `Request body exceeds ${maxBytes} bytes.` },
        413,
      );
    }

    // Count bytes incrementally, including multipart uploads without a length header.
    if (c.req.raw.body) {
      const reader = c.req.raw.clone().body!.getReader();
      let bytes = 0;
      try {
        while (true) {
          const chunk = await reader.read();
          if (chunk.done) break;
          bytes += chunk.value.byteLength;
          if (bytes > maxBytes) {
            void reader.cancel().catch(() => {});
            return c.json({ ok: false, error: 'PAYLOAD_TOO_LARGE', message: 'Request body too large.' }, 413);
          }
        }
      } finally {
        reader.releaseLock();
      }
    }

    const allowed = (c.env.ALLOWED_ORIGINS || 'http://localhost:5173')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const corsMw = cors({
      origin: (origin) => (origin && allowed.includes(origin) ? origin : ''),
      credentials: true,
      allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowHeaders: ['Content-Type', 'X-CSRF-Token'],
    });
    return corsMw(c, next);
  });

  app.use('/api/v1/admin/*', async (c, next) => {
    await next();
    c.header('Cache-Control', 'no-store, no-cache, must-revalidate');
    c.header('Pragma', 'no-cache');
  });

  app.use('/api/v1/*', async (c, next) => {
    await ensureSeeded(c.env.DB, c.env);
    await next();
  });

  app.route('/api/v1', publicRoutes);
  app.route('/api/v1/admin', adminRoutes);

  app.onError((err, c) => {
    console.error(`[${c.get('requestId')}] API Error`, err instanceof Error ? err.name : 'Unknown');
    return c.json({ ok: false, error: 'INTERNAL_ERROR', message: 'Unexpected server error.' }, 500);
  });

  return app;
}

const app = createApp();

export default {
  fetch: app.fetch,
  async scheduled(_event: ScheduledEvent, env: EnvBindings, ctx: ExecutionContext) {
    ctx.waitUntil(runAmazonEgyptPriceSync(env.DB, env, 'cron'));
  },
};
