# Security Policy

## Reporting a Vulnerability (Disclosure Policy)
If you discover a security vulnerability in `EmadCoderPortfolio`, please report it privately instead of opening a public GitHub issue:

- **Contact:** `emad.abdelhalim.dev@gmail.com`
- **Include:** Affected route or file, minimal reproduction steps, expected vs. actual behavior, and impact summary.
- **Response Target:** Initial acknowledgement within 72 hours; triage and remediation timeline shared once confirmed.
- **Scope:** Public frontend (`emadcode.github.io/EmadCoderPortfolio/`, `emadcoder.com`), Cloudflare Worker API routes, and authentication/upload/pricing endpoints.
- **Safe Harbor:** Good-faith security testing that avoids disrupting service availability, accessing other users' data, or violating third-party terms is welcomed and will not be pursued adversely. Do not run automated denial-of-service scans or credential stuffing.

## Implemented Controls (OWASP Top 10 / ASVS)
- **Authentication & RBAC:** PBKDF2-SHA256 (100k iterations, random 16-byte salt), hashed session tokens, `HttpOnly` / `SameSite=Lax` / `Secure` cookies, server-side `requireAdmin` role allowlist (`owner`, `admin`), constant-time CSRF (`timingSafeEqual`), case-insensitive login matching, and opportunistic expired-session cleanup.
- **Brute-Force & Abuse Prevention:** Per-IP + per-account login rate limits, actual-byte 64 KB API body limit (16 MB for `/admin/media/upload` only), endpoint rate limits on forms, PC builder, assistant, and analytics, plus global daily quotas for voice synthesis and Gemini Live sessions.
- **Injection & XSS Prevention:** Parameterized D1 queries, strict Zod v4 validation (`https://` URLs, hex colors, allowlisted setting keys and inbox statuses), `escapeHtml()` in HTML email notifications, and React JSX escaping.
- **Privacy & Voice Controls:** Public `GET /api/v1/profile` omits raw `birth_date` (returns computed `age` only); public `POST /api/v1/assistant/speak` enforces owner-configured voice/model settings; `assistant_enabled = false` disables all five assistant endpoints.
- **SSRF, Outbound Calls & Upload Integrity:** `validateRetailerUrl()` restricts retailer URLs to HTTPS on verified Egyptian retailer hosts (no IP literals or embedded credentials); outbound provider fetches enforce timeouts, disable redirects, and keep API keys in HTTP headers rather than query strings; `/media/upload` verifies extension, rejects path traversal, checks actual byte size, and validates magic bytes (PNG, JPEG, WebP, PDF, GLB).
- **Security Headers & CORS:** Strict CORS allowlist (never `*` with credentials), API CSP (`default-src 'none'; frame-ancestors 'none'; base-uri 'none'`), Cloudflare Pages `_headers` CSP (`'wasm-unsafe-eval'` for self-hosted Draco WASM), `Cross-Origin-Resource-Policy: same-site`, HSTS in staging/production, and `Cache-Control: no-store` on `/admin/*` & `/assistant/*` (including SSE streams).
- **Dependency & CI Hygiene:** Production and dev dependencies audited via `npm audit` with blocking CI checks on High/Critical production advisories, plus CodeQL JS/TS analysis and tracked secret scanning.
- **PWA Safety:** `sw.js` strictly bypasses `/api/`, `/admin`, non-GET, and cross-origin requests.

## Pre-Hosting Deployment Requirements
Before switching production traffic (`emadcoder.com`) live:
1. Replace placeholder D1/KV/R2 IDs in `apps/api/wrangler.toml` and apply all D1 migrations (`0001`–`0006`).
2. Store all credentials solely via `npx wrangler secret put` — rotate any key ever pasted in chat or logs (e.g., `ELEVENLABS_API_KEY`, `GEMINI_API_KEY`, `YOUTUBE_API_KEY`, `RESEND_API_KEY`, `AMAZON_EG_*`, `ADMIN_BOOTSTRAP_PASSWORD`).
3. Configure exact production `ALLOWED_ORIGINS` (no wildcards or localhost in production) and set `ENVIRONMENT = "production"`.
4. Place **Cloudflare Access** (Zero Trust MFA) in front of `/admin` as defense-in-depth.
5. Enable Turnstile (`TURNSTILE_SECRET_KEY`) on public contact and service-request forms.
6. Confirm `npm audit --omit=dev --audit-level=high`, CodeQL, and CI test suites are green on the release commit.

See [docs/SECURITY_AND_HOSTING.md](docs/SECURITY_AND_HOSTING.md) for the full operations runbook.
