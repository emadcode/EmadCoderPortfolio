# Development Plan — EmadCoderPortfolio

This document tracks **actual implementation status** strictly by verified evidence. Unfinished items are never marked completed.

## Vision & Objectives
Present Emad Abdelhalim Ahmed authentically as a hardware specialist and software developer — uniting a fast editorial portfolio, realistic interactive 3D PC & laptop tools tailored to the Egyptian market, honest no-fake-price transparency, and a hardened Cloudflare full-stack backend. (The E.C.O chatbot, Gemini Live, and ElevenLabs voice integrations were completely removed in the Final Revision; historical DB migrations/tables remain untouched to preserve existing records.)

## Target Audience
- Clients in Egypt seeking PC builds, hardware diagnostics, laptop upgrades, websites, or Telegram bots.
- Technical recruiters and engineering peers reviewing Emad's architecture and projects.
- Emad (owner) managing catalog items, verified retailer snapshots, messages, and voice settings via `/admin`.

## Status Matrix

### Completed
- **P0 — Core Identity & Design System:** Bilingual EN/AR RTL, Dark Carbon + redesigned warm off-white Light Mode (`#f7f5f0` ground, `#14171f` charcoal ink, brand blue `#377dff` / accessible `#1d4ed8` text, full `--status-*` tokens, `--focus-ring`, neutral `--studio-bg*` 3D backdrop) + System theme listener, zero theme-flash inline script, theme-aware Gaming Showcase & Emad OS, single Hero personal photograph (`emad-github-avatar.jpg`).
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
- **P0 — Final Revision (Light Mode, Hardware Detail & Complete E.C.O Removal):**
  - Removed E.C.O chatbot, Gemini Live, and ElevenLabs across UI, store, API routes, Worker bindings, CSP headers, and tests (13 removed routes verified `404` by regression test); preserved SQL migrations `0001`–`0006` and existing DB records without destructive drops/deletions.
  - Redesigned Light Mode semantic tokens (`--bg-primary: #f7f5f0`, `--status-*`, `--focus-ring`, neutral `--studio-bg*`) and converted hardcoded dark slabs across `GamingShowcase`, `GamingPage`, `EmadOSPage`, `AudioMixerPopover`, `Hardware3DShowroom`, `HardwarePage`, `HomePage`, `AdminPage`, `HardwareDetailPage`, and `ServicesPage`.
  - Tuned neutral 3-point key/fill/rim studio lighting in `SceneContainer`, `LaptopDiagnosticScene`, and `HardwareShowroomScene` (removing blue wash) for crisp black and silver hardware clarity.
  - Added explicit `gpuTgp`, `panelDetails`, `upgradeSlots`, `specSourceName`, `verifiedDate`, `regionalConfigurations`, and honest `gallery` arrays across all 10 laptops; shared reusable `ProductGalleryViewer` across `/services` and `/hardware/:id`; added Desktop Dimensions, Connectors & Clearances readout to `/hardware` build summary.
- **P0 — Wave B Polish (Gaming Shelf, Daylight Showcase, ThinkPad `21JK` Internals & Catalog):**
  - Rebuilt `GameCase3D` with closer camera framing, slim matte neutral shelf (`#DCD8CE` / `#1E2430`), soft contact shadows, native 2:3 portrait & 16:9 landscape cases with subtle spines, non-overlapping spacing, keyboard arrow/`0` reset controls, and mobile single-cover fallback.
  - Rebuilt `GamingShowcase` in warm daylight studio style: single native-aspect artwork panel (*Pragmata* `16:9` key art, updated to verified **Released · Apr 17, 2026**), single concise summary sentence, single thumbnail strip, Arabic RTL localization with LTR official titles, full-size lightbox, and mobile order Title → Artwork → Selector → Actions.
  - Verified ThinkPad E14 Gen 5 **Machine Type `21JK`** against Lenovo PSREF (2× M.2 **2242**, anodized aluminum A/D covers, ~1.53 kg), separated **Configuration-Specific** vs **Chassis-Level** specs, added `identifierLabelEn/Ar` across all 10 laptops with RTL bidi-isolated `<bdi dir="ltr">`, consolidated `Internals` viewer badges to one label (`Illustrative diagram` / `Internal view unavailable`), and replaced `drei` `<Html>` portals with native React projected hotspot buttons (eliminating React 19 `removeChild` unmount errors).
  - Upgraded `/services` Laptop Catalog rows with enlarged consistent thumbnails, honest `Family photo` / `Category ref` badges, `ImageOff` missing-photo fallback, inline variant dropdown, labeled `Save`/`Saved` toggle, single `View laptop` primary action, and `sessionStorage` persistence for filters/search/variants/scroll.

### Task Dependency Map (Graphify-Traced)
- `packages/shared` (`pcCompatibility.ts`, `schemas.ts`, `seedData.ts`) → prerequisite for ALL builds, tests, `apps/api`, and `apps/web` (`validatePCCompatibility` impacts 21 nodes across all 3 packages).
- `apps/api/src/routes/public.ts` & `admin.ts` → depend on `packages/shared` schemas, `apps/api/src/security.ts`, and outbound services (`amazonPricing.ts`, `providers.ts`, `github.ts`).
- `apps/web/src/store/useAppStore.ts` → feeds `HardwarePage.tsx`, `ServicesPage.tsx`, `HardwareDetailPage.tsx`, and 3D scenes (`HardwareShowroomScene.tsx`, `LaptopDiagnosticScene.tsx`).
- `apps/web/src/components/ProductGalleryViewer.tsx` → shared across `ServicesPage.tsx` and `HardwareDetailPage.tsx`.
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
- **Hero Download CV Button:** Awaits owner-supplied CV PDF file.

### Requires Owner Approval
- Merging `redesign/v3-visual-overhaul` into `main` (currently untouched at `5200ea4`).
- Publishing `docs/github-profile/README.md` and `banner.svg` to `emadcode/emadcode`.
- Selecting a repository license (`MIT` vs proprietary/all-rights-reserved) for `LICENSE`.
- Updating public repository descriptions/topics on GitHub and connecting custom domain `emadcoder.com`.
- Enabling Cloudflare Access (Zero Trust MFA) in front of `/admin`.
