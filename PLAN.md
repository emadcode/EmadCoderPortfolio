# Development Plan — EmadCoderPortfolio

This document tracks **actual verified implementation status**, phases, dependencies, priorities, and testable acceptance criteria. Nothing is marked completed without build, test, or browser verification.

---

## Current Snapshot

- **Active Development Branch:** `fix/portfolio-improvements`
- **Deployed Preview Branch:** `redesign/v3-visual-overhaul` → `https://emadcode.github.io/EmadCoderPortfolio/preview/`
- **Production Branch:** `main` (strictly untouched at `5200ea4`; awaits owner approval)
- **Status Summary:** Deployed preview functionality is live and separated from planned/blocked work below.

---

## Implementation Phases, Dependencies & Acceptance Criteria

### Phase 1 — Core Identity, Themes & Bilingual System *(Completed — On Preview)*
- **Priority:** P0
- **Dependencies:** `@emadcoder/shared`, `apps/web/src/index.css`, `apps/web/src/lib/i18n.ts`
- **Scope:** EN LTR & AR RTL (`<bdi dir="ltr">` bidi isolation), warm off-white Light Mode (`#f7f5f0`) & Dark Mode with System listener, single Hero portrait, neutral `--studio-bg*` 3D backdrop.
- **Acceptance Criteria:**
  - Zero horizontal overflow at `390px` and `1440px` in EN and AR RTL.
  - WCAG-readable charcoal text (`#14171f`) and accessible blue (`#1d4ed8`) in Light Mode.
  - Zero theme flash on load.

### Phase 2 — Hardware Platform & Honest Product Details *(Completed — On Preview)*
- **Priority:** P0
- **Dependencies:** `packages/shared/src/pcCompatibility.ts`, `seedData.ts`, `ProductGalleryViewer.tsx`, `SceneContainer.tsx`
- **Scope:** 3D PC Configurator (`/hardware`) with clearances & connectors readout; 10 verified Egyptian-market laptops (`/services` & `/hardware/:id`) with separated **Configuration-Specific** vs **Chassis-Level** specs (`Machine Type 21JK` PSREF verified: 2× M.2 2242, ~1.53 kg, anodized aluminum A/D covers); honest `Illustrative diagram` / `Internal view unavailable` states; catalog thumbnails with `Family photo` / `Category ref` badges, inline variant dropdown, `Save`/`Saved` toggle, single `View laptop` CTA, and `sessionStorage` state restore; native React projected hotspot buttons replacing `drei` `<Html>` portals.
- **Acceptance Criteria:**
  - Switching laptops clears stale selection/media and updates specs, ports, and gallery together.
  - Switching to MacBook Air M3 or toggling Classic 2D produces `0` `removeChild` console errors.
  - `SceneContainer-` and Three.js stay strictly lazy-loaded (`STATIC_IMPORT=False`, `THREE_IN_INDEX=False`).

### Phase 3 — Grounded 3D Game Shelf & Daylight Showcase *(Completed — Wave C)*
- **Priority:** P0
- **Dependencies:** `apps/web/src/components/three/GameCase3D.tsx`, `GamingShowcase.tsx`, `GamingPage.tsx`
- **Scope:** Single native-aspect artwork showcase (*Pragmata* `16:9` key art, verified **Released · Apr 17, 2026**; `2:3` portrait covers for the other 3 titles), full-size lightbox, AR RTL chrome with LTR titles; grounded 3D shelf anchored strictly at `SHELF_TOP_Y` with zero vertical lift, flush bottom stand bar for *Pragmata*'s slim display frame, tight contact shadows moving in lockstep on forward Z slide, width-based spacing, camera-only `Reset View`, and synced `2D Gallery`.
- **Acceptance Criteria:**
  - Both *Pragmata* and portrait cases sit flush on the shelf surface with tight shadows directly underneath and zero neighbor overlap.
  - Clicking `Reset View` resets camera while keeping the active game selected.
  - Clicking `2D Gallery` opens the artwork for that same game; mobile keeps the active cover centered above Prev/Next controls.

### Phase 4 — Complete E.C.O Removal & Security Hardening *(Completed — On Preview)*
- **Priority:** P0
- **Dependencies:** `apps/api/src/security.ts`, `apps/api/src/routes/*`, `apps/web/public/_headers`
- **Scope:** Deleted all 9 E.C.O / Gemini Live / ElevenLabs files, removed routes/bindings/CSP hosts (13 removed routes verified `404`), preserved SQL migrations `0001`–`0006`; OWASP hardening (CORS allowlist, rate limits, CSRF `timingSafeEqual`, RBAC, magic-byte upload checks, SSRF retailer allowlist).
- **Acceptance Criteria:**
  - Zero requests to `/api/v1/assistant/*`, `generativelanguage.googleapis.com`, or `api.elevenlabs.io`.
  - `npm audit --omit=dev --audit-level=high`, CodeQL, and secret scan all pass in CI.

### Phase 5 — Five-Platform Social Reach *(Completed — Wave C)*
- **Priority:** P1
- **Dependencies:** `packages/shared/src/socialReach.ts`, `apps/api/src/services/socialReach.ts`, `apps/web/src/components/GitHubSignals.tsx`
- **Scope:** Replaced GitHub-only follower counter with **“Total followers across platforms” / “إجمالي المتابعين عبر المنصات”** summing Instagram, Facebook Page, YouTube (`subscribers`), GitHub, and LinkedIn (`followers`); KV-cached (1h) Worker aggregator (`GET /api/v1/social-reach`), manual verified count + date support, rounded precision (`~`), partial total & unavailable platform listing, last-verified fallback during temporary failures, and sum-across-platforms disclaimer.
- **Acceptance Criteria:**
  - Unit tests (`packages/shared/src/socialReach.test.ts`) verify exact totals, partial totals, rounded formatting, manual fallback, and temporary outage preservation.
  - API test verifies `GET /api/v1/social-reach` returns structured 5-platform payload and caches in KV.
  - Homepage shows breakdown with clickable verified links, accurate `subscribers`/`followers` units, and last-updated dates.

### Phase 6 — Code-Managed Public Project List & English Docs *(Completed — Wave C)*
- **Priority:** P1
- **Dependencies:** `apps/web/src/data/projects.ts`, `HomePage.tsx`, `ProjectsPage.tsx`, `README.md`, `ARCHITECTURE.md`, `PLAN.md`, `DEPLOYMENT.md`
- **Scope:** Single documented file `apps/web/src/data/projects.ts` driving `/#ch-systems` and `/projects` (showing only project name and direct demo link); full English docs covering verified tech stack, setup/build commands, project & social management guides, Mermaid diagrams, env vars, and rollback.
- **Acceptance Criteria:**
  - `apps/web/src/data/projects.test.ts` passes add, hide, remove, and reorder assertions.
  - Home and `/projects` render directly from `PUBLIC_PROJECTS` without mutating GitHub repos or historical case-study data.

---

## In Progress
- Deploying and visually verifying the Wave C batch on the GitHub Pages preview (`redesign/v3-visual-overhaul`).

---

## Planned
- **P1:** Expand automated Playwright E2E coverage inside CI for EN/AR RTL, theme switching, and 3D shelf interactions.
- **P2:** Compress larger GLB assets (`spider-hero.glb`, `laptop-pro.glb`, `motherboard-strix.glb`) with Meshopt/Draco + KTX2 textures.
- **P2:** Convert heavy raster art (e.g. `pragmata-hero.jpg`) into responsive WebP/AVIF `<picture>` sources.
- **P2:** Optional price-drop notifications once a transactional email provider is approved.

---

## Blocked (External Prerequisites)
- **Verified Facebook Page & YouTube Channel URLs / API Tokens:** Needed to populate Facebook & YouTube metrics in `SOCIAL_REACH_PROFILES` or Worker secrets (never fabricated).
- **Instagram / LinkedIn Official API Tokens (or Manual Verified Counts):** Needed to move Instagram & LinkedIn from `unavailable` into the live/manual total.
- **Authorized Amazon Egypt & Local Retailer Feeds:** Awaits PA-API credentials (`AMAZON_EG_*`) or licensed feed adapters; zero scraping or CAPTCHA bypassing.
- **Hero Download CV Button:** Awaits owner-supplied CV PDF file.

---

## Requires Owner Approval
- Merging `redesign/v3-visual-overhaul` into `main` (currently untouched at `5200ea4`) for production release.
- Connecting custom domain `emadcoder.com` and enabling Cloudflare Access (Zero Trust MFA) in front of `/admin`.
- Choosing a repository license (`MIT` vs proprietary/all-rights-reserved).
