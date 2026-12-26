# Security Audit, Hosting & Operations Runbook — Emad Coder Portfolio

> **Honesty notice:** No web application can be claimed completely vulnerability-free. This document records the OWASP Top 10 / ASVS controls implemented, verified gaps, remaining risks, and production operations steps.

## 1. Environment Variables & Secrets (Names Only — Never Commit Values)

Set production secrets exclusively via **Cloudflare Workers Secrets** (`npx wrangler secret put <NAME>`):

| Variable | Purpose | Required For |
|---|---|---|
| `ADMIN_BOOTSTRAP_EMAIL` | Owner login email for initial admin seed | Admin Dashboard |
| `ADMIN_BOOTSTRAP_PASSWORD` | Strong initial password (hashed with PBKDF2-SHA256 100k iterations) | Admin Dashboard |
| `ALLOWED_ORIGINS` | Comma-separated CORS allowlist (e.g. `https://emadcoder.com,https://emadcode.github.io`) | API CORS |
| `ENVIRONMENT` | `production` / `staging` / `development` (enables HSTS & `Secure` cookies) | Security Headers |
| `ELEVENLABS_API_KEY` | Server-side ElevenLabs TTS & signed URL proxy | E.C.O Realistic Voice |
| `ELEVENLABS_AGENT_ID` | Optional ElevenLabs Conversational Agent ID | E.C.O Realtime Voice |
| `OPENAI_API_KEY` / `AI_API_KEY` | Optional LLM provider key | E.C.O Smart Chat |
| `RESEND_API_KEY` | Optional transactional email notifications | Contact / Service Forms |
| `TURNSTILE_SECRET_KEY` | Cloudflare Turnstile bot verification secret | Public Form Protection |
| `AMAZON_EG_ACCESS_KEY` / `AMAZON_EG_SECRET_KEY` / `AMAZON_EG_PARTNER_TAG` | Authorized Amazon Egypt PA-API credentials | Live Price Sync |
| `AMAZON_EG_PROVIDER` / `AMAZON_EG_API_KEY` | Optional licensed JSON feed adapter | Live Price Sync |

> **CRITICAL:** If any API key (such as an ElevenLabs key) was ever pasted in chat, logs, or committed files, **rotate it immediately** in the provider dashboard and store only the replacement via `npx wrangler secret put ELEVENLABS_API_KEY`.

## 2. OWASP Top 10 Controls Implemented

- **A01 Broken Access Control & RBAC:** Server-side `requireAdmin` verifies D1 session token hash, active user, expiry, and `role IN ('owner','admin')`. All admin endpoints validate constant-time CSRF (`timingSafeEqual`).
- **A02 Cryptographic Failures:** PBKDF2-SHA256 (100,000 iterations, random 16-byte salt), SHA-256 hashed session tokens & IP hashes, `HttpOnly`, `SameSite=Lax`, `Secure` cookies in production/staging, HSTS header.
- **A03 Injection / XSS:** Parameterized D1 prepared statements everywhere; HTML notification emails escape all user inputs via `escapeHtml()`; strict Zod validation; React JSX escaping.
- **A05 Security Misconfiguration:** `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'; base-uri 'none'`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Cross-Origin-Resource-Policy: same-site`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, strict CORS allowlist (never `*` with credentials), `Cache-Control: no-store` on `/admin/*` & `/assistant/*`.
- **A07 Identification & Authentication Failures:** Per-IP + per-account brute-force rate limiting (`6 attempts / 10 min` per account, `8 / 5 min` per IP) and audit logging of failed/successful logins.
- **A08 Software & File Integrity:** `/api/v1/admin/media/upload` validates MIME, matching extension, rejects path traversal (`..`, `/`, `\`), and checks **magic-byte signatures** (PNG, JPEG, WebP, PDF, glTF GLB).
- **A10 SSRF Prevention:** `validateRetailerUrl()` strictly enforces HTTPS-only, rejects credentials and IP literals, and allowlists only verified Egyptian retailer hosts (`amazon.eg`, `2b.com.eg`, `btech.com`, `sigma-computer.com`, `elbadrgroupeg.store`, `maximumhardware.store`, `compumarts.com`).
- **API Abuse & Body Size Limits:** Global 64 KB body limit (16 MB for `/media/upload` only) returning `413`; rate limiting on `/contact`, `/service-requests`, `/pc-configurations`, `/pc-builder/validate`, `/assistant/*`, and `/analytics/event`; `assistant_enabled` kill switch enforced across all assistant endpoints.
- **Prompt Injection Defense:** Regex pattern screening + strict allowlisted client actions + no access to admin routes or secrets.

## 3. Remaining Known Risks & Limitations

1. **Dependency Audit (`npm audit`):**
   - `zod <4.6.6` (high, `GHSA-mrhx-c7xc-m3w5`: memory exhaustion on oversized collections) — mitigated partly by 64 KB API body limits; upgrade path requires major version bump to `zod@4.6.7`.
   - `vitest` / `tinypool` / `jsdom` / `parse5` (dev/test dependencies only, not bundled into production Worker or frontend assets).
2. **MFA / SSO:** Recommended to enable **Cloudflare Access** (Zero Trust with MFA/OTP) in front of `/admin` and `/api/v1/admin/*` when deploying the custom domain.
3. **Egyptian Retailer Feeds:** Local retailers (2B, B.TECH, Sigma Computer, El Badr Group, Maximum Hardware, Compumarts) do not provide free unauthenticated public pricing APIs; no scraping or CAPTCHA bypassing is performed. Live snapshots require authorized feeds or admin-verified entries.
4. **GitHub Pages Preview:** Static hosting has no backend API; `/admin` and live pricing/voice endpoints operate only when paired with the deployed Cloudflare Worker.

## 4. Database Migrations, Backup & Rollback

```bash
# Apply migrations (staging / production)
cd apps/api
npx wrangler d1 migrations apply emadcoder-portfolio-db --remote

# Export full D1 backup before deployments
npx wrangler d1 export emadcoder-portfolio-db --remote --output=backup-$(date +%Y%m%d).sql

# Restore backup if rollback is needed
npx wrangler d1 execute emadcoder-portfolio-db --remote --file=backup-YYYYMMDD.sql

# Rollback Worker deployment
npx wrangler deployments list
npx wrangler rollback <DEPLOYMENT_ID>
```

## 5. Custom Domain & Cloudflare Checklist

- Configure `emadcoder.com` DNS in Cloudflare with **Full (Strict)** SSL/TLS and Always Use HTTPS.
- Attach `api.emadcoder.com` route to the Worker (`apps/api/wrangler.toml`) and configure `ALLOWED_ORIGINS="https://emadcoder.com"`.
- Enable Cloudflare WAF Managed Rules, Bot Fight Mode, and Turnstile keys on Contact & Service Request forms.
- Scheduled cron (`0 */6 * * *`) automatically triggers `runAmazonEgyptPriceSync(env.DB, env, 'cron')` every 6 hours.
- Monitor Worker health via `GET /api/v1/health` and sync health via `GET /api/v1/hardware/sync-status`.
