# Deployment, Verification & Rollback Guide

This document describes how **preview** and **production** environments are built, deployed, configured, verified, and rolled back.

---

## Environments

| Environment | URL | Branch | Workflow | Purpose |
|---|---|---|---|---|
| **Preview** | `https://emadcode.github.io/EmadCoderPortfolio/preview/` | `redesign/v3-visual-overhaul` | [`.github/workflows/deploy-gh-pages.yml`](.github/workflows/deploy-gh-pages.yml) | Static owner QA preview (`noindex`) |
| **Preserved Root** | `https://emadcode.github.io/EmadCoderPortfolio/` | `main` (untouched at `5200ea4`) | [`.github/workflows/deploy-gh-pages.yml`](.github/workflows/deploy-gh-pages.yml) | Existing live GitHub Pages site |
| **Cloudflare Staging/Prod** *(gated)* | `https://emadcoder.pages.dev` / `https://emadcoder.com` | `main` / `develop` | [`.github/workflows/deploy-preview.yml`](.github/workflows/deploy-preview.yml) | Full-stack Worker API + D1 + KV + Pages (runs only when `vars.CLOUDFLARE_DEPLOY_ENABLED == 'true'`) |

---

## 1. GitHub Pages Preview Build & Deployment

Pushing to `redesign/v3-visual-overhaul` triggers [`.github/workflows/deploy-gh-pages.yml`](.github/workflows/deploy-gh-pages.yml), which:

1. Checks out `main` into `_main` and `redesign/v3-visual-overhaul` into `_preview`.
2. Builds `main` with `VITE_BASE_PATH=/EmadCoderPortfolio/`.
3. Builds the preview branch with `VITE_BASE_PATH=/EmadCoderPortfolio/preview/`.
4. Combines both into `_site/` (`main` at `/`, preview at `/preview/`) with a smart `404.html` SPA router.
5. Uploads and deploys `_site/` to GitHub Pages via `actions/deploy-pages@v4`.

On static GitHub Pages (`*.github.io` with no `VITE_API_BASE_URL`), `IS_STATIC_GH_PAGES` in [`apps/web/src/lib/api.ts`](apps/web/src/lib/api.ts) disables `/api/v1/*` requests and serves verified local data cleanly.

---

## 2. Cloudflare Full-Stack Deployment (Optional / Production)

Before enabling `CLOUDFLARE_DEPLOY_ENABLED=true`:

1. **Provision resources & update IDs** in [`apps/api/wrangler.toml`](apps/api/wrangler.toml) (`DB` D1 database ID and `CACHE_KV` namespace ID, plus optional `MEDIA_BUCKET` R2 bucket).
2. **Apply D1 migrations (`0001`–`0006`):**
   ```bash
   cd apps/api
   npx wrangler d1 migrations apply emadcoder_db --remote
   ```
3. **Store secrets via Wrangler (never commit values):**
   ```bash
   npx wrangler secret put ADMIN_BOOTSTRAP_PASSWORD
   npx wrangler secret put SESSION_SECRET
   npx wrangler secret put GITHUB_TOKEN
   npx wrangler secret put TURNSTILE_SECRET_KEY
   npx wrangler secret put RESEND_API_KEY
   npx wrangler secret put YOUTUBE_API_KEY
   npx wrangler secret put AMAZON_EG_ACCESS_KEY
   npx wrangler secret put AMAZON_EG_SECRET_KEY
   npx wrangler secret put AMAZON_EG_PARTNER_TAG
   # Optional 5-platform Social Reach provider secrets:
   npx wrangler secret put INSTAGRAM_ACCESS_TOKEN
   npx wrangler secret put FACEBOOK_ACCESS_TOKEN
   npx wrangler secret put LINKEDIN_ACCESS_TOKEN
   ```
4. **Deploy API Worker & Frontend:**
   ```bash
   npm run build --workspace=packages/shared
   cd apps/api && npx wrangler deploy --env staging
   cd ../web && npm run build && npx wrangler pages deploy dist --project-name=emadcoder
   ```

---

## 3. Environment Variables & Secrets Reference

Verified against [`apps/api/src/types.ts`](apps/api/src/types.ts), [`apps/api/wrangler.toml`](apps/api/wrangler.toml), and `apps/web/src/lib/api.ts`:

### Frontend Build Variables (`apps/web`)
| Variable | Purpose |
|---|---|
| `VITE_BASE_PATH` | Hosting base path (`/EmadCoderPortfolio/preview/` for preview, `/` for custom domain) |
| `VITE_API_BASE_URL` | Optional Cloudflare Worker API origin (blank on static GitHub Pages preview) |

### Backend Worker Vars & Secrets (`apps/api`)
| Name | Kind | Purpose |
|---|---|---|
| `ENVIRONMENT` | var | `development`, `staging`, or `production` |
| `ALLOWED_ORIGINS` | var | Comma-separated strict CORS allowlist |
| `GITHUB_USERNAME` | var | Public GitHub username (`emadcode`) |
| `CONTACT_RECIPIENT_EMAIL` | var | Destination email for contact/service forms |
| `CONTACT_FROM_EMAIL` | var/secret | Verified sender address for Resend |
| `ADMIN_BOOTSTRAP_EMAIL` | secret | Initial owner admin login email |
| `ADMIN_BOOTSTRAP_PASSWORD` | secret | Initial owner admin bootstrap password |
| `SESSION_SECRET` | secret | Session signing secret |
| `GITHUB_TOKEN` | secret | Optional GitHub PAT to raise API rate limits |
| `TURNSTILE_SECRET_KEY` | secret | Cloudflare Turnstile bot protection secret |
| `RESEND_API_KEY` | secret | Transactional email API key |
| `YOUTUBE_API_KEY` | secret | YouTube Data API v3 key (review videos + subscriber count) |
| `YOUTUBE_CHANNEL_ID` | var | Official YouTube channel ID for subscriber count |
| `YOUTUBE_CHANNEL_URL` | var | Official clickable YouTube channel URL |
| `INSTAGRAM_USER_ID` / `INSTAGRAM_ACCESS_TOKEN` | var / secret | Instagram Graph API follower count |
| `FACEBOOK_PAGE_ID` / `FACEBOOK_ACCESS_TOKEN` | var / secret | Facebook Page Graph API follower count |
| `FACEBOOK_PAGE_URL` | var | Official clickable Facebook Page URL |
| `LINKEDIN_PERSON_URN` / `LINKEDIN_ACCESS_TOKEN` | var / secret | LinkedIn API follower count |
| `SOCIAL_REACH_MANUAL_JSON` | var/secret | Optional JSON map of manually verified counts & dates (`instagram`, `facebook`, `youtube`, `github`, `linkedin`) |
| `AMAZON_EG_PROVIDER` / `AMAZON_EG_API_KEY` | var / secret | Optional licensed Egypt pricing feed adapter |
| `AMAZON_EG_ACCESS_KEY` / `AMAZON_EG_SECRET_KEY` / `AMAZON_EG_PARTNER_TAG` | secret | Authorized Amazon Egypt PA-API credentials |

*(Legacy E.C.O / Gemini Live / ElevenLabs secrets have been completely removed from Worker bindings and code.)*

---

## 4. Verification Steps

Run locally before pushing:
```bash
npm run build --workspace=packages/shared
npm run typecheck
npm run lint
npm run test
npm run build
```

Verify deployed services:
- **GitHub Actions:** Confirm `CI & Security Verification`, `CodeQL Security Analysis`, and `Deploy GitHub Pages Preview` all report `success` (`gh run list --limit 6`).
- **Lazy 3D Check:** Confirm `SceneContainer-` is NOT statically imported in `apps/web/dist/assets/index-*.js`.
- **Preview Smoke Check:** Open `https://emadcode.github.io/EmadCoderPortfolio/preview/`, verify Light/Dark modes, EN/AR RTL, `/gaming` grounded 3D shelf, `/services` Internals & Catalog, `/#ch-systems` project list, `/#ch-signals` 5-platform total, and zero console/network errors to removed chatbot hosts.
- **API Health (when deployed):** `GET /api/v1/health`, `GET /api/v1/social-reach`, `GET /api/v1/hardware/sync-status`.

---

## 5. Rollback Instructions

### GitHub Pages Preview Rollback
```bash
# Inspect recent commits on the preview branch
git log --oneline -n 10 redesign/v3-visual-overhaul

# Revert the bad commit safely (preserves history) and push
git checkout redesign/v3-visual-overhaul
git revert <BAD_COMMIT_SHA>
git push origin redesign/v3-visual-overhaul
```
`deploy-gh-pages.yml` automatically rebuilds and redeploys the reverted preview.

### Cloudflare Worker Rollback
```bash
cd apps/api
npx wrangler deployments list
npx wrangler rollback <PREVIOUS_DEPLOYMENT_ID>
```

### Cloudflare D1 Backup & Restore
```bash
cd apps/api
# Export backup before any migration or release
npx wrangler d1 export emadcoder_db --remote --output=backup-$(date +%Y%m%d).sql

# Restore from a verified backup if required
npx wrangler d1 execute emadcoder_db --remote --file=backup-YYYYMMDD.sql
```
