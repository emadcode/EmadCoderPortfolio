# Security Policy

## Reporting a Vulnerability
If you discover a security issue in `EmadCoderPortfolio`, please email **emad.abdelhalim.dev@gmail.com** with a concise reproduction summary instead of opening a public issue containing exploit details.

## Implemented Controls (OWASP Top 10 / ASVS)
- **Authentication & RBAC:** PBKDF2-SHA256 (100k iterations, random 16-byte salt), hashed session tokens, `HttpOnly` / `SameSite=Lax` / `Secure` cookies, server-side `requireAdmin` role allowlist (`owner`, `admin`), constant-time CSRF (`timingSafeEqual`).
- **Brute-Force & Abuse Prevention:** Per-IP + per-account login rate limits, global 64 KB body limit (16 MB for `/admin/media/upload` only), endpoint rate limits on forms, PC builder, assistant, and analytics.
- **Injection & XSS Prevention:** Parameterized D1 queries, strict Zod validation, `escapeHtml()` in HTML email notifications, React JSX escaping.
- **SSRF & Upload Integrity:** `validateRetailerUrl()` allows HTTPS only on verified Egyptian retailer hosts (no IP literals/credentials); `/media/upload` verifies extension, rejects traversal, and checks magic bytes (PNG, JPEG, WebP, PDF, GLB).
- **Security Headers & CORS:** Strict CORS allowlist (never `*` with credentials), `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'; base-uri 'none'`, `Cross-Origin-Resource-Policy: same-site`, HSTS in staging/production, `Cache-Control: no-store` on `/admin/*` & `/assistant/*`.
- **PWA Safety:** `sw.js` strictly bypasses `/api/`, `/admin`, non-GET, and cross-origin requests.
- **Secret Hygiene:** Zero credentials committed; all secrets stored via `npx wrangler secret put`.

## Honest Remaining Risks
No software can be declared 100% vulnerability-free:
1. **`zod <4.6.6` (high, `GHSA-mrhx-c7xc-m3w5`):** Memory exhaustion on oversized collections; partially mitigated by the 64 KB API body limit. Full fix requires a breaking upgrade to `zod@4.6.7`.
2. **Dev/test dependencies (`vitest`, `tinypool`, `jsdom`, `parse5`):** Flagged by `npm audit` in dev dependencies only — not bundled into production Worker or frontend assets.
3. **MFA / Zero Trust:** Recommended to enable **Cloudflare Access** in front of `/admin` when deploying `emadcoder.com`.
4. **Secret Rotation:** Any key ever pasted in chat or logs (such as an ElevenLabs key) must be rotated immediately before production use.

See [docs/SECURITY_AND_HOSTING.md](docs/SECURITY_AND_HOSTING.md) for the full operations runbook.
