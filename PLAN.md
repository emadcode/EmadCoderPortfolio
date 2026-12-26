# Development Plan — EmadCoderPortfolio

This document tracks **actual implementation status** strictly by verified evidence. Unfinished items are never marked completed.

## Vision & Objectives
Present Emad Abdelhalim Ahmed authentically as a hardware specialist and software developer — uniting a fast editorial portfolio, realistic interactive 3D PC & laptop tools tailored to the Egyptian market, honest no-fake-price transparency, optional ElevenLabs E.C.O voice assistance, and a hardened Cloudflare full-stack backend.

## Target Audience
- Clients in Egypt seeking PC builds, hardware diagnostics, laptop upgrades, websites, or Telegram bots.
- Technical recruiters and engineering peers reviewing Emad's architecture and projects.
- Emad (owner) managing catalog items, verified retailer snapshots, messages, and voice settings via `/admin`.

## Status Matrix

### Completed
- **P0 — Core Identity & Design System:** Bilingual EN/AR RTL, Dark Carbon + dedicated Daylight Porcelain (`#f7f7f5`) Light Mode + System theme listener, zero theme-flash inline script, quiet architectural backdrop without gridline slop, single Hero personal photograph (`emad-github-avatar.jpg`).
- **P0 — Simplified Project Presentation:** `/` `#ch-systems` and `/projects` display project names and direct links only (`Case Study`, `Live Demo`, `GitHub`); `/projects/:slug` retains full case studies.
- **P0 — Gaming Artwork:** Official artwork loaded cleanly for *Marvel's Spider-Man 2*, *Pragmata*, *God of War*, and *Resident Evil*.
- **P0 — 3D PC Configurator (`/hardware`):** PBR scene with licensed CC-BY-4.0 GLB assets + clearly labeled dimension approximations, spinning 120mm RGB fans, braided cables, 3.5" SATA HDD, camera presets, Open/Close Glass, Explode/Assemble, RGB Studio, fullscreen, soft radial shadow, 11-slot compatibility engine, 7 workloads, `AM5/DDR5` upgrade toggle, Save/Compare/Share/Export, clean icon thumbnails.
- **P0 — Egyptian Hardware Market (`/services`):** 10 verified laptop models with exact model numbers, manufacturer links, upgradeability/warranty notes, 7 Egyptian retailers (`Amazon.eg`, `2B`, `B.TECH`, `Sigma`, `El Badr`, `Maximum`, `Compumarts`), multi-retailer lowest-price comparison engine, KV caching (300s), exponential-backoff retry, `Internals Cutaway` 3D schematic (no chassis clipping), service request pre-fill, Recently Viewed strip.
- **P0 — OWASP API Security Hardening:** Strict CORS allowlist, CSP/CORP/HSTS headers, `Cache-Control: no-store` on `/admin/*` & `/assistant/*`, 64 KB/16 MB body limits, rate limits across public endpoints, per-account brute-force lockout, `timingSafeEqual` CSRF, RBAC role allowlist, `escapeHtml` email escaping, magic-byte file upload validation, Egyptian retailer SSRF URL allowlist, security regression tests.
- **P1 — Performance, UX, SEO & Safe PWA:** Lazy-loaded `SceneContainer`, `EcoAssistant`, `TerminalModal`, `CommandPalette`; 3-tier 3D quality (`Performance`/`Balanced`/`Ultra`), tab-hidden pause & `webglcontextlost` fallback; `Ctrl+K` / `Cmd+K` palette; offline banner; custom 404 (preserving `/preview/*` → `/` redirect); live EN↔AR `SplitHeading`; dynamic route SEO metadata + `hreflang` + `WebSite`/`Person` JSON-LD; static-only `sw.js` + `offline.html` + `manifest.webmanifest`.
- **P1 — CI/CD & Documentation:** Least-privilege GitHub Actions (`ci.yml`, `codeql.yml`, `deploy-preview.yml`), `dependabot.yml`, complete docs suite, GitHub profile redesign preview (`docs/github-profile/`), and repo improvement report (`docs/GITHUB_REPO_IMPROVEMENTS.md`).
- **P1 — V4 Gemini Live & Hardware Tools:** Server-side Gemini Live ephemeral token proxy (`geminiLive.ts`), multi-provider voice status & Admin `Test Gemini Live` button, light-mode adaptive E.C.O drawer, `highlight_3d_part` & `compareLaptopsQuery` E.C.O tools, Arabic 3D laptop hotspot labels, laptop search/save/compare UI, and Est. Monthly Energy estimate.
- **P1 — V5 Real Hardware Intelligence & Reactive Control:**
  - Honest 4-tab Visual Mode Bar on `/services` (`Product Gallery` default with zoom & fullscreen lightbox, `3D Preview (Approx.)`, `Internals Cutaway`, `Video Reviews`).
  - Real Egyptian (`EG · EGP`, 7 retailers) & European (`EU · EUR`, 5 retailers: Amazon.de, Mindfactory, Alternate, Caseking, LDLC) market switcher with KV-cached reference-only FX conversion (`GET /api/v1/market/fx`).
  - GPU & CPU Explorer with verified manufacturer architectural specs (`architecture`, `memoryType`, `memoryBusBit`, `memoryBandwidthGbps`, `boostClockMhz`, `pcieInterface`, `threads`, `l3CacheMb`, `integratedGraphics`) + fuzzy EN/AR search (`GET /api/v1/hardware/search`).
  - Owned-Parts support (`I Already Own This` / per-slot `Owned` pill) excluding owned price while keeping compatibility & wattage validation active, plus PC Builder Undo/Redo history.
  - Click-to-load `HardwareReviewsPanel` backed by optional official YouTube Data API v3 (`GET /api/v1/hardware/videos`) and curated reviewer search links (`Gamers Nexus`, `Hardware Unboxed`, `Jarrod'sTech`, `ArabHardware`, `Sankara`) with zero fabricated video IDs.
  - Unified reactive E.C.O website control (`set_pc_component`, `toggle_owned_component`, `update_3d_view`, `set_market`, `open_review_videos`).
- **P1 — About Section Redesign:** Natural first-person storytelling bio (EN/AR), interactive 7-stage scroll-linked journey timeline (zero invented dates), original `SiliconIdentityGraphic` SVG, 10-domain verified Technical Skills ledger with inline brand `<TechLogo />` marks (zero percentage bars), dynamic optional `computeVerifiedAge()`, honest social links + CV availability check, `focus_about_section` E.C.O tool, `0006_about_cms.sql` migration, full About CMS CRUD in `/admin`, and automatic E.C.O public knowledge sync.
- **P1 — Hardware Viewer, Product Detail Pages & Intel Arc:** Upgraded `/services` laptop viewer (SKU header, single `Internals Cutaway` control, persistent `Approximate 3D` label, zoom/reset/keyboard controls, verified-hotspot filtering, honest `photography_only` disabling for MacBook Air M3 & Zenbook 14 OLED, multi-facet CPU/GPU/RAM filters), self-hosted Draco decoder (`public/draco/`) + isolated `<Suspense>` around `<Environment>` & GLB meshes, `/hardware/:id` `HardwareDetailPage` with `Product` JSON-LD, Intel Arc B580/A770 GPUs + brand filter, 7-topic click-to-load Hardware Video Library, `control_laptop_viewer` / `open_hardware_detail` E.C.O tools, and `docs/HARDWARE_ASSET_MATRIX.md`.
- **P0 — Graphify Codebase Map & Defensive Security Remediation:**
  - Mapped codebase locally with Graphify (`graphifyy==0.9.134`, tree-sitter AST, zero LLM/secrets, output kept outside git in scratch dir).
  - Upgraded `zod` to `^4.6.7`, `vitest` to `^5.1.2`, and `jsdom` to `^31.3.0` (`npm audit` and `npm audit --omit=dev` both report `0 vulnerabilities`); made `ci.yml` production audit check blocking.
  - Enforced actual-byte 64 KB body limit (chunked bypass fix), strict `https://` URL / hex color / setting-key / inbox-status Zod validation, server-side `age` calculation omitting raw `birth_date` from `GET /api/v1/profile`, locked public `/assistant/speak` to owner-configured voice/model, added SSE security headers via `c.newResponse`, added global daily Gemini Live session cap & `assistant_enabled` check on `/assistant/realtime-session`, moved Gemini chat key to `x-goog-api-key` header, added `AbortSignal.timeout(8000)` + `redirect: 'error'` on outbound provider calls, added Cloudflare Pages `_headers`, and added 8 regression tests (`26/26` total passing).

### Task Dependency Map (Graphify-Traced)
- `packages/shared` (`pcCompatibility.ts`, `schemas.ts`, `eco.ts`, `seedData.ts`) → prerequisite for ALL builds, tests, `apps/api`, and `apps/web` (`validatePCCompatibility` impacts 21 nodes across all 3 packages).
- `apps/api/src/routes/public.ts` & `admin.ts` → depend on `packages/shared` schemas, `apps/api/src/security.ts`, and outbound services (`assistant.ts`, `elevenlabs.ts`, `geminiLive.ts`, `amazonPricing.ts`, `providers.ts`).
- `apps/web/src/store/useAppStore.ts` (`85` connections, primary frontend hub) → feeds `HardwarePage.tsx`, `ServicesPage.tsx`, `EcoAssistant.tsx`, `ecoTools.ts`, and 3D scenes (`HardwareShowroomScene.tsx`, `LaptopDiagnosticScene.tsx`).
- `apps/web/public/draco/*` & `apps/web/public/_headers` → required by production build (`deploy-gh-pages.yml` / `deploy-preview.yml`) for offline Draco decoding and hosting CSP.
- **Release Gate:** Zero open Critical/High code or dependency vulnerabilities before production cutover; infrastructure prerequisites below block custom-domain production launch.

### In Progress
- GitHub Pages preview verification of the final upgrade batch (`redesign/v3-visual-overhaul`).

### Planned
- **P1:** Expand unit/integration test coverage and add automated Playwright E2E checks in CI.
- **P2:** Compress larger GLB assets (`spider-hero.glb` 13.5 MB, `laptop-pro.glb` 4.58 MB, `motherboard-strix.glb` 3.07 MB) via Meshopt/Draco + KTX2 textures when authoring pipeline is set up.
- **P2:** Convert heavy raster imagery (e.g. `pragmata-hero.jpg` 1.59 MB) to responsive WebP/AVIF `<picture>` sets.
- **P2:** Optional price-drop notification subscriptions (requires transactional email provider + double opt-in).

### Blocked (External Prerequisites)
- **Live Amazon Egypt Pricing Sync:** Awaits authorized PA-API credentials (`AMAZON_EG_ACCESS_KEY`, `AMAZON_EG_SECRET_KEY`, `AMAZON_EG_PARTNER_TAG`) or licensed feed adapter (`AMAZON_EG_PROVIDER`, `AMAZON_EG_API_KEY`). No scraping or CAPTCHA bypassing is performed.
- **Live Local Egypt Store Feeds (2B, B.TECH, Sigma, El Badr, Maximum, Compumarts):** No public unauthenticated APIs available; relies on authorized feeds or Admin-verified snapshots.
- **ElevenLabs Live Voice:** Remote Cloudflare Worker secret status cannot be inspected without `CLOUDFLARE_API_TOKEN`; previously pasted key in chat must be rotated and set via `npx wrangler secret put ELEVENLABS_API_KEY`.
- **Hero Download CV Button:** Awaits owner-supplied CV PDF file.

### Requires Owner Approval
- Merging `redesign/v3-visual-overhaul` into `main` (currently untouched at `5200ea4`).
- Publishing `docs/github-profile/README.md` and `banner.svg` to `emadcode/emadcode`.
- Selecting a repository license (`MIT` vs proprietary/all-rights-reserved) for `LICENSE`.
- Updating public repository descriptions/topics on GitHub and connecting custom domain `emadcoder.com`.
- Enabling Cloudflare Access (Zero Trust MFA) in front of `/admin`.
