import type { Context } from 'hono';
import type { AppVariables, EnvBindings } from './types.js';

const encoder = new TextEncoder();

export function toHex(buffer: ArrayBuffer | Uint8Array): string {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(input));
  return toHex(digest);
}

export function randomTokenHex(byteLength = 32): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return toHex(bytes);
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomTokenHex(16);
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const derived = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: encoder.encode(salt),
      iterations: 100_000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256,
  );
  return `pbkdf2_sha256$100000$${salt}$${toHex(derived)}`;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const parts = storedHash.split('$');
  if (parts.length !== 4 || parts[0] !== 'pbkdf2_sha256') return false;
  const iterations = Number(parts[1]);
  const salt = parts[2];
  const expectedHex = parts[3];
  if (!Number.isFinite(iterations) || iterations < 10_000) return false;

  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const derived = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: encoder.encode(salt),
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    256,
  );
  const actualHex = toHex(derived);
  if (actualHex.length !== expectedHex.length) return false;
  let diff = 0;
  for (let i = 0; i < actualHex.length; i++) {
    diff |= actualHex.charCodeAt(i) ^ expectedHex.charCodeAt(i);
  }
  return diff === 0;
}

export async function hashIp(ip: string): Promise<string> {
  if (!ip) return '';
  return (await sha256Hex(`ip:${ip}`)).slice(0, 16);
}

const memoryRateLimits = new Map<string, { count: number; resetAt: number }>();

export async function checkRateLimit(
  kv: KVNamespace | undefined,
  key: string,
  maxRequests: number,
  windowSeconds: number,
): Promise<{ allowed: boolean; remaining: number }> {
  const now = Date.now();
  if (kv) {
    const raw = await kv.get(key);
    const current = raw ? (JSON.parse(raw) as { count: number; resetAt: number }) : null;
    if (!current || current.resetAt <= now) {
      const next = { count: 1, resetAt: now + windowSeconds * 1000 };
      await kv.put(key, JSON.stringify(next), { expirationTtl: windowSeconds + 5 });
      return { allowed: true, remaining: maxRequests - 1 };
    }
    if (current.count >= maxRequests) {
      return { allowed: false, remaining: 0 };
    }
    current.count += 1;
    const ttl = Math.max(1, Math.ceil((current.resetAt - now) / 1000));
    await kv.put(key, JSON.stringify(current), { expirationTtl: ttl + 5 });
    return { allowed: true, remaining: Math.max(0, maxRequests - current.count) };
  }

  const current = memoryRateLimits.get(key);
  if (!current || current.resetAt <= now) {
    memoryRateLimits.set(key, { count: 1, resetAt: now + windowSeconds * 1000 });
    return { allowed: true, remaining: maxRequests - 1 };
  }
  if (current.count >= maxRequests) {
    return { allowed: false, remaining: 0 };
  }
  current.count += 1;
  return { allowed: true, remaining: Math.max(0, maxRequests - current.count) };
}

export async function verifyTurnstile(
  secretKey: string | undefined,
  token: string | undefined,
  remoteIp?: string,
): Promise<boolean> {
  if (!secretKey) return true; // Turnstile not configured in local/staging without key
  if (!token) return false;
  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        secret: secretKey,
        response: token,
        ...(remoteIp ? { remoteip: remoteIp } : {}),
      }),
      signal: AbortSignal.timeout(8000),
      redirect: 'error',
    });
    const data = (await res.json()) as { success?: boolean };
    return Boolean(data.success);
  } catch {
    return false;
  }
}

const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+instructions/i,
  /reveal\s+(your\s+)?(system\s+prompt|secrets|api\s+key|password|token)/i,
  /you\s+are\s+now\s+(dan|root|admin|developer\s+mode)/i,
  /bypass\s+(security|auth|filter|rules)/i,
  /sql\s*injection|drop\s+table|<script/i,
];

export function detectPromptInjection(input: string): boolean {
  return INJECTION_PATTERNS.some((re) => re.test(input));
}

export function getClientIp(c: Context<{ Bindings: EnvBindings; Variables: AppVariables }>): string {
  return (
    c.req.header('CF-Connecting-IP') ||
    c.req.header('X-Forwarded-For')?.split(',')[0]?.trim() ||
    '127.0.0.1'
  );
}

export function escapeHtml(value: string | undefined | null): string {
  if (!value) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export const ALLOWED_EGYPT_RETAILER_HOSTS = new Set([
  'amazon.eg',
  'www.amazon.eg',
  '2b.com.eg',
  'www.2b.com.eg',
  'btech.com',
  'www.btech.com',
  'sigma-computer.com',
  'www.sigma-computer.com',
  'elbadrgroupeg.store',
  'www.elbadrgroupeg.store',
  'maximumhardware.store',
  'www.maximumhardware.store',
  'compumarts.com',
  'www.compumarts.com',
]);

export function validateRetailerUrl(rawUrl: string): { ok: boolean; normalized?: string; error?: string } {
  const trimmed = rawUrl.trim();
  if (!trimmed) return { ok: false, error: 'URL is empty.' };
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, error: 'Malformed URL.' };
  }
  if (parsed.protocol !== 'https:') {
    return { ok: false, error: 'Only HTTPS retailer URLs are permitted.' };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, error: 'Credentials inside URLs are forbidden.' };
  }
  const host = parsed.hostname.toLowerCase();
  // Reject raw IPv4/IPv6 literals to prevent SSRF tricks
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.includes(':')) {
    return { ok: false, error: 'IP literal hosts are forbidden.' };
  }
  if (!ALLOWED_EGYPT_RETAILER_HOSTS.has(host)) {
    return { ok: false, error: `Retailer host "${host}" is not in the authorized Egyptian retailer allowlist.` };
  }
  return { ok: true, normalized: parsed.toString() };
}
