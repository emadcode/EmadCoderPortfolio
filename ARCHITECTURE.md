# Architecture — EmadCoderPortfolio

Technical documentation of the **actual implemented system**, verified directly against workspace manifests, source files, and GitHub Actions workflows. *(Note: `graphify-out/` was not present locally on this branch, so every module, route, and dependency below was cross-checked directly against the source tree.)*

---

## 1. Languages, Frameworks & Runtimes (Where Used & Why)

| Language / Technology | Version / Runtime | Where Used | Why It Is Used |
|---|---|---|---|
| **TypeScript** | `^5.7.3` | Across `packages/shared`, `apps/api`, and `apps/web` | Shared strict types across API contracts, PC compatibility rules, hardware catalogs, and React UI |
| **React / TSX** | `^19.0.0` | `apps/web/src/pages/*`, `apps/web/src/components/*` | Component-based SPA rendering with lazy route splitting and Suspense |
| **Vite** | `vite build` | `apps/web/vite.config.ts` | Fast local dev server, dynamic chunk splitting, and configurable `VITE_BASE_PATH` for GitHub Pages vs custom domain |
| **Tailwind CSS** | `^4.0.15` (`@tailwindcss/vite`) | `apps/web/src/index.css` & components | Utility styling layered on shared Light/Dark CSS custom-property tokens |
| **Zustand** | `^5.0.3` | `apps/web/src/store/useAppStore.ts` | Lightweight persisted state for theme, language, classic 2D mode, PC Builder parts/undo-redo, market, and saved laptops |
| **TanStack Query** | `^5.69.0` | `apps/web/src/pages/*`, `apps/web/src/lib/api.ts` | Caching and graceful static fallbacks for profile, gaming, and hardware data |
| **React Router DOM** | `^7.4.0` | `apps/web/src/App.tsx` | Client-side routing including `/preview/*` redirect and custom 404 |
| **Three.js / R3F / Drei** | `three ^0.174.0`, `@react-three/fiber ^9.1.2`, `@react-three/drei ^10.0.7` | `apps/web/src/components/three/*` | Lazy-loaded interactive 3D PC Configurator, laptop cutaway schematic, hero scene, and grounded game-case shelf |
| **GSAP** | `^3.12.7` | `apps/web/src/lib/motion.ts`, `HomePage.tsx`, `AboutPage.tsx` | ScrollTrigger motion and SplitHeading reveals respecting `prefers-reduced-motion` |
| **Zod** | `^4.6.7` | `packages/shared/src/schemas.ts`, `apps/api/src/services/socialReach.ts` | Runtime input validation shared across forms, API endpoints, and manual social override JSON |
| **Hono** | `^4.7.5` | `apps/api/src/index.ts`, `apps/api/src/routes/*` | Fast, minimal HTTP router designed for Cloudflare Workers |
| **Cloudflare Workers / D1 / KV / R2** | `wrangler ^4.14.0`, `nodejs_compat` | `apps/api/wrangler.toml`, `apps/api/migrations/*.sql` | Serverless edge API, SQLite relational storage, response caching/rate limiting, and optional media storage |
| **SQL (SQLite)** | D1 migrations `0001`–`0007` | `apps/api/migrations/` | Schema definitions, preserved historical records, and `0007_laptop_catalog_cms.sql` laptop overrides/per-angle media |
| **HTML & Service Worker JS** | ES Modules | `apps/web/index.html`, `apps/web/public/sw.js`, `offline.html` | Zero-flash inline theme boot script, static-only asset caching, and offline fallback |
| **YAML & TOML** | GitHub Actions / Wrangler | `.github/workflows/*.yml`, `apps/api/wrangler.toml` | CI, CodeQL security scanning, preview/production deployments, and Worker configuration |
| **Vitest + jsdom** | `vitest ^5.1.2`, `jsdom ^31.3.0` | `packages/shared`, `apps/api`, `apps/web` | Fast unit and integration tests for compatibility math, social reach, project management, SEO, and API routes |
| **Node.js** | `>=20.0.0` (CI: `22`) | Local tooling & GitHub Actions | Monorepo workspaces (`npm`), TypeScript builds, and test execution |

*(Merged preview permanently removed all E.C.O / Gemini Live / ElevenLabs code, routes, secrets bindings, and CSP voice origins — regression-tested `404` in `apps/api/src/index.test.ts`. Historical SQL migrations `0001`–`0007` remain preserved.)*

### Package Split (`@emadcoder/shared`)
To keep the initial mobile entry bundle lean (`index-*.js`: `825.88 kB` → `372.50 kB` / `123.15 kB` gzipped), `@emadcoder/shared` exposes 3 subpath exports in `packages/shared/package.json`:
- **`@emadcoder/shared/core`**: lightweight portfolio profile, skills, projects, timeline, education, gaming library, and social-reach math (`coreData.ts`, `socialReach.ts`) — **zero `zod` and zero hardware catalog**.
- **`@emadcoder/shared/hardware`**: verified 39-laptop & 42-component catalogs, compatibility engine, blueprints, and workloads — lazy-loaded only by `/services`, `/hardware`, `/hardware/:id`, `/admin`, and `CommandPalette`.
- **`@emadcoder/shared`**: full barrel including Zod `schemas.ts` (used by `apps/api` and lazy `/admin`).

---

## 2. Site Map (Mermaid)

```mermaid
flowchart TB
  Root["AppShell (apps/web/src/App.tsx)"]
  Root --> Nav["Navbar (5 links, Dark/Light/System, AR/EN, Classic 2D, CLI)"]
  Root --> Foot["Footer (public links only)"]
  Root -.->|"Ctrl+K"| Cmd["CommandPalette (lazy)"]
  Root -.->|"Ctrl+`"| Term["TerminalModal (lazy)"]

  Root --> Home["/ — HomePage (Hero, Single Portrait, Selected Projects, Social Reach, Gaming Showcase)"]
  Root --> About["/about — AboutPage (Story, Journey, Silicon SVG, 10-Domain Skills)"]
  Root --> Projects["/projects — ProjectsPage (Code-managed name + direct demo link)"]
  Root --> ProjDetail["/projects/:slug — ProjectDetailPage (Preserved case studies)"]
  Root --> Hardware["/hardware — HardwarePage (3D PC Configurator & Clearances)"]
  Root --> HWDetail["/hardware/:id — HardwareDetailPage (Shared Gallery & SKU specs)"]
  Root --> Services["/services — ServicesPage (Egypt Laptop Catalog, Variant Selector, Internals & 3D)"]
  Root --> Gaming["/gaming — GamingPage (Daylight Showcase & Grounded 3D Shelf)"]
  Root --> OS["/os — EmadOSPage (Virtual Desktop)"]
  Root --> Contact["/contact — ContactPage"]
  Root --> Admin["/admin — AdminPage (Protected RBAC + CSRF)"]
  Root --> Preview["/preview/* -> Redirect /"]
  Root --> NotFound["* -> NotFoundPage (404)"]
```

---

## 3. Core Subsystems & Source Paths

### Routing, Code-Managed Projects & State
- **Router & shell:** [`apps/web/src/App.tsx`](apps/web/src/App.tsx) lazily loads routes and isolates heavy 3D/modal bundles.
- **Code-managed public projects:** [`apps/web/src/data/projects.ts`](apps/web/src/data/projects.ts) is the single source of truth for both `/#ch-systems` ([`HomePage.tsx`](apps/web/src/pages/HomePage.tsx)) and `/projects` ([`ProjectsPage.tsx`](apps/web/src/pages/ProjectsPage.tsx)), showing only the project name and direct demo link.
- **Global state:** [`apps/web/src/store/useAppStore.ts`](apps/web/src/store/useAppStore.ts) manages language, theme (`dark` / `light` / `system`), classic 2D mode, PC Builder selections with undo/redo, market (`eg` / `eu`), and saved laptops.

### Bilingual Arabic RTL / English LTR & Themes
- **Design tokens:** [`apps/web/src/index.css`](apps/web/src/index.css) defines semantic tokens for warm off-white Light Mode (`#f7f5f0` ground, `#14171f` charcoal ink, `#377dff` / `#1d4ed8` brand blue), Dark Mode, `--status-*` colors, `--focus-ring`, and neutral `--studio-bg*` 3D studio gradients.
- **Translations & RTL bidi safety:** [`apps/web/src/lib/i18n.ts`](apps/web/src/lib/i18n.ts) sets `dir="rtl"` / `lang="ar"` when Arabic is active; mixed Latin identifiers (`21JK`, `83DV`, `FA507NU`) are isolated with `<bdi dir="ltr">`.
- **SEO & canonical routing:** [`apps/web/src/lib/seo.ts`](apps/web/src/lib/seo.ts) keeps preview builds `noindex`, emits route-specific titles/descriptions, and handles `hreflang` and `WebSite`/`Person`/`Product` JSON-LD.

### Hardware Catalog, PC Builder & 3D Viewers
- **Shared catalogs & compatibility:** [`packages/shared/src/pcCompatibility.ts`](packages/shared/src/pcCompatibility.ts) and [`packages/shared/src/seedData.ts`](packages/shared/src/seedData.ts) hold verified PC components, 10 laptops with `identifierLabelEn/Ar`, **Configuration-Specific** vs **Chassis-Level** specs (`chassisSpecs`), and **Internals** breakdown (`internalDetails`, including Lenovo PSREF ThinkPad E14 Gen 5 `21JK` 2× M.2 2242 slots).
- **Shared Product Gallery:** [`apps/web/src/components/ProductGalleryViewer.tsx`](apps/web/src/components/ProductGalleryViewer.tsx) powers both `/services` and `/hardware/:id`.
- **Lazy 3D Isolation:** [`apps/web/src/components/three/SceneContainer.tsx`](apps/web/src/components/three/SceneContainer.tsx) is dynamically imported so `three` never enters the main `index-*.js` bundle. It provides 3 quality tiers (`performance` / `balanced` / `ultra`), neutral 3-point studio lighting, tab-hidden pausing, and `webglcontextlost` fallback.
- **3D Scenes & Build-State Flow:**
  - **PC Builder Flow (`HardwarePage.tsx`):** Presets (`PC_BUILD_CATEGORIES`) → `Load in 3D` (`mode: 'preview'`, scrolls to `viewerSectionRef`) or `Edit build` (`mode: 'edit'`, editable copy preserving original preset + undo/redo stack) → shared `selection` state feeds `validatePCCompatibility()` (`powerBreakdown` + clearance/slot-thickness checks), multi-build `Compare` (`compareIds`), shareable `?build=...` URL, and `Hardware3DShowroom` (`activeBuildName`, `isEditedCopy`, `isLoadingBuild`, `isolatedPart`, `resetKey`, native React projected pins — zero `drei` `<Html>` portals).
  - **Laptop Explorer Flow (`ServicesPage.tsx`):** Catalog row → persisted `selectedLaptopId` (`sessionStorage`) → `Real Photography` default / `3D Preview` / `3D Disassembly` / `Technical Diagram` (`LaptopTechnicalDiagram.tsx`) / `Video Reviews` → `Laptop3DShowroom` (Component Tree, 8-step Guided Disassembly with ESD notice, continuous Explode Slider, Airflow streamlines, Lighting Presets, Contextual Component Inspector) + procedural PBR texture engine (`hardwarePbrTextures.ts`) & collision-free SVG leader-line hotspot solver (`hotspotLayout.ts`).
  - **Reusable Component Inspector (`HardwareDetailPage.tsx` → `HardwareComponentShowroom.tsx` → `HardwareComponentScene.tsx`):** Supports `gpu`, `motherboard`, `cpu`, `ram`, `storage`, `hdd`, `psu`, `cooling`, and `case` with explicit CC-BY-4.0 / Approximate 3D fidelity badges and collision-free pins.
  - [`GameCase3D.tsx`](apps/web/src/components/three/GameCase3D.tsx) — grounded 3D game-case shelf anchored flush on `SHELF_TOP_Y` with tight sliding contact shadows, native 2:3 portrait cases, and a slim display frame for *Pragmata*'s 16:9 key art.

### Asset Coverage Matrix (PC & Laptops)
| Asset Scope | Classification | Notes |
|---|---|---|
| PC Core Parts (Case, Mobo, CPU, RAM, SSD, GPU FE/Trio, AIO, Air, PSU) | `exact_licensed` / `dimension_approximation` | CC-BY-4.0 GLBs scaled to mm; part-level fidelity badge shown in viewer header on selection |
| PC Preset Cover Photos (9 builds) | Category illustration | Labeled `Category illustration` on every card; exact parts listed inside the editor |
| ThinkPad E14 Gen 5 (`21JK`), Latitude 5440, LOQ (`83DV`), TUF, Cyborg | `approximate_3d` (illustrative schematic) | Generic chassis labeled `Illustrative diagram`; verified specs & Left/Right ports sourced from OEM manuals |
| MacBook Air 13" M3 (`MRXN3`), Zenbook 14 OLED (`UX3405MA`), Book4 Pro 14, Surface Laptop 7 | `reference_based_model` (per-model GLB) | Dedicated GLB in `apps/web/public/models/laptops/` with exact fan counts (0 fanless MacBook Air M3), dimensions, and ports; explicitly labeled **Reference-Based Model (Not OEM CAD)** |
| All 39 Verified Laptops (`EGYPTIAN_MARKET_LAPTOPS`) | `reference_based_model` (zero generic fallback) | Independent GLB per model (`7.62 MB` total, 128-color quantized `1024×448` QWERTY keyboard PBR) loaded lazily via `assetManifestClient.ts` (`models/laptops/manifest.json`); legacy shared `laptop-gaming.glb` / `laptop-pro.glb` deleted |
| All 42 Inspectable Desktop PC Components | `reference_based_model` | Independent GLB per component (`1.30 MB` total) loaded lazily via `assetManifestClient.ts` (`models/components/manifest.json`) on `/hardware/:id` |
| Framework Laptop 13 / 12 STEP CAD (`CadWorkbench.tsx`) | `oem_cad_verified` (local browser worker) | Official Framework Computer Inc. CC BY 4.0 STEP assemblies parsed client-side via `occt-import-js` (LGPL-2.1) WASM worker |

### Integrations
- **GitHub Public Activity:** Client fetch (15m `localStorage` cache) in [`GitHubSignals.tsx`](apps/web/src/components/GitHubSignals.tsx) + server KV/D1 cache in [`apps/api/src/services/github.ts`](apps/api/src/services/github.ts).
- **Five-Platform Social Reach:** Pure math in [`packages/shared/src/socialReach.ts`](packages/shared/src/socialReach.ts), KV-cached (1h) aggregator in [`apps/api/src/services/socialReach.ts`](apps/api/src/services/socialReach.ts) (`GET /api/v1/social-reach`), and static preview fallback in [`apps/web/src/lib/api.ts`](apps/web/src/lib/api.ts).
- **Hardware Review Videos & FX:** Optional YouTube Data API v3 and reference EUR→EGP FX rate in [`apps/api/src/services/providers.ts`](apps/api/src/services/providers.ts).
- **Retailer Price Sync (Cron `0 */6 * * *`):** [`apps/api/src/services/amazonPricing.ts`](apps/api/src/services/amazonPricing.ts) with strict SSRF host allowlist; displays honest unavailable states until authorized retailer API keys are provisioned.

---

## 4. Data Flows (Mermaid)

```mermaid
flowchart LR
  CodeProjects["apps/web/src/data/projects.ts"] --> HomeProj["/#ch-systems & /projects (name + demo link)"]
  SharedSeed["packages/shared/src/seedData.ts"] --> HardwareUI["/hardware, /services, /hardware/:id, /gaming"]
  SharedSocial["packages/shared/src/socialReach.ts"] --> ClientFallback["Static Preview Fallback (localStorage last-verified)"]
  SharedSocial --> ApiSocial["Worker GET /api/v1/social-reach (KV 1h cache)"]
  ApiSocial --> Providers["GitHub, YouTube, Instagram, Facebook, LinkedIn APIs / Manual Overrides"]
  ClientFallback --> SignalsUI["GitHubSignals.tsx (Total across 5 platforms)"]
  ApiSocial --> SignalsUI
  GH["api.github.com/users/emadcode"] --> SignalsUI
  HardwareUI --> Gallery["ProductGalleryViewer"]
  HardwareUI -.->|"Lazy import"| ThreeD["SceneContainer (3D Viewers)"]
```

---

## 5. Hosting & Preview Deployment Pipeline (Mermaid)

```mermaid
flowchart TB
  Dev["Branch: fix/portfolio-improvements"] -->|"PR / fast-forward"| PreviewBranch["Branch: redesign/v3-visual-overhaul"]
  PreviewBranch --> CI["ci.yml (typecheck, lint, test, build, lazy 3D check, npm audit, secret scan)"]
  PreviewBranch --> CodeQL["codeql.yml (SAST)"]
  PreviewBranch --> GHDeploy["deploy-gh-pages.yml"]
  MainBranch["Branch: main (preserved at 5200ea4)"] --> GHDeploy
  GHDeploy --> Site["_site/ -> main at /, preview at /preview/ + smart 404.html"]
  Site --> GHPages["GitHub Pages (emadcode.github.io/EmadCoderPortfolio/preview/)"]
  MainBranch -.->|"Gated: CLOUDFLARE_DEPLOY_ENABLED=true"| CFDeploy["deploy-preview.yml -> D1 migrations + Worker + Pages"]
```

---

## 6. Security Notes

- Public endpoints enforce rate limiting via `CACHE_KV` (`apps/api/src/security.ts`).
- Admin endpoints require session auth, RBAC role checks, and `timingSafeEqual` CSRF tokens, with `Cache-Control: no-store`.
- Contact and service forms escape HTML (`escapeHtml`) and validate strictly with Zod.
- CSP in [`apps/web/public/_headers`](apps/web/public/_headers) allows only required origins; all legacy Gemini/ElevenLabs endpoints and microphone permissions have been removed.
- See [SECURITY.md](SECURITY.md) for the disclosure policy and full checklist.
