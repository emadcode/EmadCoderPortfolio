# Deployment & Monitoring Guide

## Environments
| Environment | Host | Branch | Purpose |
|---|---|---|---|
| Preview | `https://emadcode.github.io/EmadCoderPortfolio/preview/` | `redesign/v3-visual-overhaul` | Owner visual QA (`noindex`) |
| Production *(pending approval)* | `https://emadcoder.com` | `main` | Public portfolio + Cloudflare API |

## Cloudflare Full-Stack Deployment
1. **D1 Database & Migrations:**
   ```bash
   cd apps/api
   npx wrangler d1 migrations apply emadcoder_db --remote
   ```
2. **Store Secrets (never commit values):**
   ```bash
   npx wrangler secret put ADMIN_BOOTSTRAP_PASSWORD
   npx wrangler secret put ELEVENLABS_API_KEY
   npx wrangler secret put RESEND_API_KEY
   npx wrangler secret put TURNSTILE_SECRET_KEY
   npx wrangler secret put AMAZON_EG_ACCESS_KEY
   npx wrangler secret put AMAZON_EG_SECRET_KEY
   npx wrangler secret put AMAZON_EG_PARTNER_TAG
   ```
3. **Deploy API Worker & Frontend:**
   ```bash
   cd apps/api && npx wrangler deploy --env staging
   cd ../web && npm run build && npx wrangler pages deploy dist --project-name=emadcoder
   ```

## Backup & Rollback
```bash
# Export D1 backup prior to migrations/releases
npx wrangler d1 export emadcoder_db --remote --output=backup-$(date +%Y%m%d).sql

# Restore D1 from backup
npx wrangler d1 execute emadcoder_db --remote --file=backup-YYYYMMDD.sql

# Rollback Worker deployment
npx wrangler deployments list
npx wrangler rollback <DEPLOYMENT_ID>
```

## Monitoring Checklist
- **Uptime & DB Health:** `GET /api/v1/health`
- **Price Sync Health:** `GET /api/v1/hardware/sync-status` (monitors `0 */6 * * *` cron, stale `>48h` offers, unmapped ASINs)
- **ElevenLabs Usage:** Daily character counter tracked in D1 (`dailyUsage`) with configurable cap in Admin > Voice Studio
- **Security Alerts:** GitHub Dependabot + CodeQL + Cloudflare WAF / Bot Fight Mode
- **Core Web Vitals:** Run Lighthouse against deployed preview/production URLs and verify LCP/INP/CLS budgets
