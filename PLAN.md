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

### Phase 6 — Code-Managed Public Project List & English Docs *(Completed — On Preview)*
- **Priority:** P1
- **Dependencies:** `apps/web/src/data/projects.ts`, `HomePage.tsx`, `ProjectsPage.tsx`, `README.md`, `ARCHITECTURE.md`, `PLAN.md`, `DEPLOYMENT.md`
- **Scope:** Single documented file `apps/web/src/data/projects.ts` driving `/#ch-systems` and `/projects` (showing only project name and direct demo link); full English docs covering verified tech stack, setup/build commands, project & social management guides, Mermaid diagrams, env vars, and rollback.
- **Acceptance Criteria:**
  - `apps/web/src/data/projects.test.ts` passes add, hide, remove, and reorder assertions.
  - Home and `/projects` render directly from `PUBLIC_PROJECTS` without mutating GitHub repos or historical case-study data.

### Phase 7 — Functional PC Builder Controls & Model-Specific Laptop Explorer *(Completed — Wave D)*
- **Priority:** P0
- **Dependencies:** `HardwarePage.tsx`, `Hardware3DShowroom.tsx`, `HardwareShowroomScene.tsx`, `ServicesPage.tsx`, `Laptop3DShowroom.tsx`, `LaptopDiagnosticScene.tsx`, `HardwareDetailPage.tsx`, `SceneContainer.tsx`, `pcCompatibility.ts`, `seedData.ts`
- **Scope:**
  - **PC Builder Core Controls:** Fixed `Load in 3D` (scrolls viewer into view, shows active build name immediately, loading indicator guarded against rapid switches, Retry 3D recovery), added `Edit build` (opens editable copy preserving the original preset, Undo/Redo synced across parts list/compatibility/power/3D), upgraded `Compare` to multi-build side-by-side table with add/remove controls, added `Isolate` part mode, RGB Off button, native React projected hotspots (zero `drei` `<Html>` portals), `powerBreakdown` formula (`CPU + GPU + System + HDD + Fans = draw vs recommended PSU`), GPU slot-thickness warnings, and `Category illustration` labels on preset cover photos.
  - **Laptop Explorer & Dell Latitude 5440 Accuracy:** Verified Dell Latitude 5440 (`dell.com/support/manuals`) — removed unverified `"Standard enterprise Egypt configuration"` label, marked `i5-1335U` / `i7-1355U` as **`Series option`** (`configStatus: 'series_option'`) with unknown SKU fields marked **`Not verified without SKU`**, added structured Left/Right `verifiedPorts` + `wifiModuleDetailEn/Ar`, fixed Internals camera zoom (`selectedPart` now overrides default overview camera!), added interactive **Remove / Replace Bottom Cover** toggle, inspectable **Motherboard** and **Wi-Fi** parts alongside RAM/SSD/Battery/Cooling, and Desktop Add-In Card vs Mobile GPU badge + honest benchmark notice on `/hardware/:id`.
- **Acceptance Criteria:**
  - `1440p Gaming PC` → `Load in 3D` → `Edit build` (swap GPU) → `Compare` with `4K Gaming PC` → Share URL all work from one unified selection state with `0` `removeChild` errors.
  - Dell Latitude 5440 opens on `Product Gallery`, switches `i5 → i7 → i5`, switches `Ports` `Left ↔ Right` with selectable connectors, toggles bottom cover in `Internals`, and zooms directly to `RAM`/`SSD`/`Wi-Fi`/`Battery`/`Cooling`.

---

### Phase 8 — Laptop Explorer Visualization, Upgradeability Center & Honest Benchmarks *(Completed — Wave E)*
- **Priority:** P0
- **Dependencies:** `packages/shared/src/pcCompatibility.ts`, `seedData.ts`, `LaptopDiagnosticScene.tsx`, `Laptop3DShowroom.tsx`, `ServicesPage.tsx`
- **Scope:** Extended Laptop 3D inspection (`Overview`, `Display`, `Keyboard`, `Ports` Left/Right, `Cooling`, `Motherboard`, `RAM`, `SSD`, `Battery`, `Wi-Fi`, `Speakers`); added `Open/Close Lid`, `Show/Hide Chassis`, `Explode/Assemble`, `Isolate/Show All`, `Studio/Warm/Tech Lighting`, `Fullscreen`, `Pan`, model-matched fans (`0`/`1`/`2`), mounting screws, and stereo speakers; redesigned `ServicesPage.tsx` with 8-item Primary Specs + expandable Advanced Specs, dedicated **Upgradeability Center** (with `M.2 2230`/`M.2 2242`/`Soldered` warnings & OEM service manual links), honest 8-workload **Performance & Benchmarks** panel (zero fabricated scores), and persisted `selectedLaptopId` across EN↔AR and theme switches.
- **Acceptance Criteria:**
  - Latitude 5440 renders 1-fan cutaway & `M.2 2230` warning; ThinkPad `21JK` renders 1-fan & `M.2 2242` warning; LOQ `83DV` renders 2-fan & `M.2 2280`; MacBook Air M3 renders `Internal view unavailable` & soldered warning.
  - Switching EN ↔ AR keeps the selected laptop active.

---

## Completed (Wave F & Wave G)
- **Wave F — Hardware Explorer Photorealistic 3D Reconstruction *(Completed — `2aaa3e1`)*:** Paired PBR textures (`hardwarePbrTextures.ts`), `ExtrudeGeometry` chassis/PCB/fan shroud, `InstancedMesh` SMD/choke/blade/fin stacks, 8-step guided disassembly + continuous Explode Slider, collision-free SVG leader pins (`hotspotLayout.ts`), 2D Technical Diagram (`LaptopTechnicalDiagram.tsx`), reusable `HardwareComponentShowroom`, and `laptop-pro.glb` meshopt compression (`4,469.5 KB` → `2,286.1 KB`, draw calls `61` → `35`).
- **Wave J — Safe Branch Merge, 39 Laptops + 42 PC Components, Visual QA & Lighthouse Optimization *(Completed — Ready for Preview Deploy)*:** Safely merged `fix/portfolio-improvements` (`441a846`) with `redesign/v3-visual-overhaul` (`f841314`) without force-push (`main` untouched at `5200ea4`). Preserved OCCT STEP CAD Workbench, `HardwareEvidencePanel`, 3 extra laptops (**39 total**), open-license photos, and all unit tests. Upgraded all 39 laptop GLBs (`7.62 MB` total, `1024×448` quantized keyboards), generated 42 desktop PC component GLBs (`1.30 MB` total), added spherical camera orbit + rear studio lighting + `invalidate()` reduced-motion fix, split `@emadcoder/shared/core` vs `hardware` (`index-*.js`: `825.9 kB` → `372.5 kB`), optimized 20 public JPEGs (`79% saved`), visually verified all 195 laptop frames (7 contact sheets) + 8 desktop component 3D frames + Light/Dark/AR RTL/CAD/Mobile 390px (`0px` overflow, `0` errors), and verified real Lighthouse Mobile gains (`/services` Perf `48 → 72`, `A11y 100`, `BP 100`, `CLS 0`; `/hardware` Perf `67 → 81`, `A11y 100`, `BP 100`; `/` `A11y 100`, `BP 100`, `FCP 0.8s`, `LCP 0.8s`).
- **Wave I — Per-Model Laptop GLB Library & No Generic Fallback *(Completed)*:** Deleted legacy generic `laptop-gaming.glb` & `laptop-pro.glb`; generated dedicated `.glb` files with typed manifest, complete blueprints, Tri-Fan `fanCount: 3` on ROG Strix G16 & ProArt P16, fanless `0` on MacBook Air M3 & M4, strict no-generic-fallback gate in `Laptop3DShowroom.tsx`, and anti-duplication binary tests.
- **Wave H — Final Hardware Expansion, Complete E.C.O Removal & CMS *(Completed)*:** Permanently removed E.C.O / Gemini Live / ElevenLabs (9 files deleted, 8 routes regression-tested `404`, CSP scrubbed); expanded catalog across 11 brands & product families + 7 new PC components (10 verified workloads); added model-specific 3D chassis scaling/finishes + **Teardown Ref** drawer; added Family/Size/Budget filters + shareable `?compare=` URLs + skeleton loading; upgraded `/admin` Laptop CMS with JSON export/import, completeness audit, and preview links.
- **Wave G — Hardware Platform Realism, 11-Brand Catalog *(Completed — `a701cbf`)*:** 15 laptops across 11 brands, zero cross-brand photo reuse (`LaptopStudioCard` + 12-angle `ProductGalleryViewer`), model-specific `internalLayout` 3D internals (MSI Cyborg 1-fan, ASUS TUF 4-vent 5-pipe 90Wh, LOQ opposing dual-fan, Latitude 8-screw), Thermal Inspection Mode, Expand Workspace, PNG screenshot capture, Grid/List catalog with autocomplete/sorting/pagination, 4-laptop comparison matrix, and D1 migration `0007_laptop_catalog_cms.sql`. *(E.C.O assistant restored in Wave G was permanently removed in Wave H per owner decision.)*

---

## Planned
- **P1:** Expand automated Playwright E2E coverage inside CI for EN/AR RTL, theme switching, and 3D shelf interactions.
- **P2:** Compress `spider-hero.glb` (13.5 MB) with Meshopt/Draco + KTX2 textures when KTX-Software is available.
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
