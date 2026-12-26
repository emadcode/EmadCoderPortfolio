# Changelog

All notable changes are documented in this file following [Keep a Changelog](https://keepachangelog.com/) and [Semantic Versioning](https://semver.org/).

## [1.4.0-hardware-viewer-upgrade] — 2026-12-26 (Branch `redesign/v3-visual-overhaul`)

### Changed & Added
- **Honest Laptop Viewer Upgrade (`/services`):** Prominent Model + SKU + Visual Asset Class header above the viewer, single `Internals Cutaway` control (removed duplicate inner toggle), persistent `Approximate 3D` / `Approximate 3D Schematic` badge, accessible zoom (`+`/`−`), reset (`0`), and verified-hotspot filtering.
- **Photography-Only Honest Disabling:** `Apple MacBook Air 13" M3` and `ASUS Zenbook 14 OLED (UX3405MA)` now honestly classify as `photography_only` (`hasVerifiedInternals: false`) and disable 3D preview & internals cutaway instead of showing inaccurate generic chassis.
- **Stale Media Clearing & Photo Recovery:** Switching laptops resets image loading state with skeleton placeholder + broken-image retry button and keys gallery, 3D viewer, and click-to-load video reviews by `activeLaptop.id`.
- **Non-Blocking 3D Pipeline:** Disabled external Draco CDN lookup (`useDraco=false` in `hardwareLoader.tsx`), isolated `<Environment>` inside its own `<Suspense fallback={null}>` across PC & laptop scenes, and replaced `<ContactShadows>` in `LaptopDiagnosticScene.tsx` with seamless radial soft shadows.
- **Product Detail Pages (`/hardware/:id`):** Added `HardwareDetailPage.tsx` supporting both PC components and laptops with verified specs, pros/cons, AI/video editing suitability, market-aware EG/EU retailer links, click-to-load reviews, related hardware, `Product` JSON-LD, and `Add to PC Build` / `Own It` / `Open in Interactive Viewer` actions.
- **Intel Arc GPUs & 7-Topic Hardware Video Library (`/hardware`):** Added verified `Intel Arc B580 12GB` and `Intel Arc A770 16GB` (Intel Ark specs), NVIDIA/AMD/Intel manufacturer filter pills, GPU capabilities summary (`targetResolution`, `recommendedPsuWatts`), multi-facet laptop filters (`CPU`/`GPU`/`RAM`), and 7-topic click-to-load Hardware Video Library.
- **E.C.O Laptop Viewer & Detail Control:** Added Zod-validated `control_laptop_viewer` and `open_hardware_detail` tools with EN/Egyptian AR intents, plus `docs/HARDWARE_ASSET_MATRIX.md`.

## [1.3.0-about-redesign] — 2026-12-26 (Branch `redesign/v3-visual-overhaul`)

### Changed & Added
- **First-Person Editorial About Redesign (`/about`):** Rewrote biography in natural first-person voice (EN/AR), paired with an original interactive processor-die/PCB SVG schematic (`SiliconIdentityGraphic`) synced to journey progression — keeping the single personal photo rule intact (portrait stays in Hero only).
- **Interactive 7-Stage Career Journey (`InteractiveJourneyTimeline`):** Replaced static stack panel with a scroll-linked rail, clickable progression arc (`Hardware → PC Building → OS → Info Systems → Web → Bots → AI`), and expandable verified stages with zero invented dates.
- **10-Domain Technical Skills with Brand Logos (`TechLogo`):** Organized verified skills only across Hardware, Operating Systems, Programming Languages, Frontend, Backend, Databases, Cloud, Automation, AI, and Development Tools — with domain filter pills, brand SVG logos, and zero fabricated percentage bars.
- **Honest Social Presence, Age & CV Handling:** Added brand-icon social links (GitHub, LinkedIn, X, Instagram, WhatsApp), optional `computeVerifiedAge()` (dynamic only when `birth_date` is set), and `Download CV` button shown only when an approved `cv_url` exists.
- **About CMS Admin CRUD & E.C.O Sync (`0006_about_cms.sql`):** Added `GET /api/v1/admin/profile`, full CRUD routes for skills, timeline milestones, education, and HTTPS-validated social links, automatic public-only `ai_knowledge_base` sync, and `focus_about_section` E.C.O navigation tool.

## [1.2.0-v5-preview] — 2026-12-26 (Branch `redesign/v3-visual-overhaul`)

### Added
- **Honest Product-First Laptop Gallery (`/services`):** Replaced always-on approximate 3D laptop preview with a 4-tab Visual Mode Bar (`Product Gallery` default with click-zoom & fullscreen lightbox, `3D Preview (Approx.)`, `Internals Cutaway`, `Video Reviews`).
- **Egyptian & European Market Switcher (`EG · EGP` ↔ `EU · EUR`):** Added 5 European hardware retailers (`Amazon.de`, `Mindfactory`, `Alternate`, `Caseking`, `LDLC`), persisted `market`/`currency` state, regional warranty notes, and KV-cached reference FX conversion via `GET /api/v1/market/fx` (`open.er-api.com`, labeled reference-only).
- **GPU & CPU Explorer + Fuzzy EN/AR Search Engine:** Added verified architectural specs across all CPUs & GPUs, `searchHardwareCatalog()` supporting compact/fuzzy queries (`rtx4070`, `7800x3d`) and Arabic aliases (`كرت شاشة`, `معالج`, `لابتوب`, `رام`, `باور`, `تبريد`), and rate-limited `GET /api/v1/hardware/search`.
- **Owned-Parts Support & Undo/Redo History:** Added per-slot `Owned` toggle pills and Explorer `Own It` button (excludes cost from purchase total while keeping full compatibility & wattage validation active), plus Undo/Redo history stack in PC Builder.
- **Click-to-Load Hardware Review Videos:** Added `HardwareReviewsPanel` + `GET /api/v1/hardware/videos` with optional official YouTube Data API v3 (`YOUTUBE_API_KEY`, 24h KV cache) and curated EN/AR reviewer search links (`Gamers Nexus`, `Hardware Unboxed`, `Jarrod'sTech`, `ArabHardware`, `Sankara`) — zero fabricated video IDs and zero auto-loading iframes.
- **Unified E.C.O Live Website Control:** Added Zod-validated tools `set_pc_component`, `toggle_owned_component`, `update_3d_view`, `set_market`, and `open_review_videos` with natural EN & Egyptian Arabic intents wired to the live 3D PC viewer, builder slots, market switcher, and review panel.

## [1.1.0-v4-preview] — 2026-12-26 (Branch `redesign/v3-visual-overhaul`)

### Added
- **Google Gemini Live API Ephemeral Token Proxy (`5042e50`):** Server-side `POST /api/v1/assistant/gemini-live-session` minting short-lived single-use ephemeral tokens via `v1beta/auth_tokens` (`GEMINI_API_KEY` never exposed to browser), multi-provider `assistant/config` (`gemini_live`, `elevenlabs`, `browser_fallback`), and admin-protected `POST /api/v1/admin/eco/test-gemini` inside E.C.O Voice Studio.
- **V4 Hardware & E.C.O UX Upgrades:** Light-mode adaptive E.C.O trigger & drawer, `highlight_3d_part` tool focusing any PC part in 3D from chat, `compareLaptopsQuery` for laptop vs laptop comparisons, Arabic 3D laptop hotspot labels, Laptop Search + Save/Bookmark (`Saved` tab) + side-by-side Compare Laptops table on `/services`, and transparent Est. Monthly Energy readout (`kWh/mo`) on `/hardware`.

## [1.0.0-preview] — 2026-12-26 (Branch `redesign/v3-visual-overhaul`)

### Added
- **Egyptian Hardware Market (`050b63b`, `d946970`):** 10 verified laptop models with exact model numbers, manufacturer links, upgradeability/warranty notes, 7 Egyptian retailers (`Amazon.eg`, `2B`, `B.TECH`, `Sigma Computer`, `El Badr Group`, `Maximum Hardware`, `Compumarts`), multi-retailer lowest-price engine, exponential-backoff retries, KV-cached `GET /api/v1/market/laptops`.
- **Interactive 3D PC & Laptop Showrooms (`72e7bea`, `1c24b4b`, `bcb1b30`):** Spinning RGB fans, braided PSU cables, 3.5" SATA HDD, Open/Close Glass, Explode/Assemble, RGB Studio, fullscreen, soft radial floor shadows, 3D laptop `Internals Cutaway` schematic, dynamic CC-BY-4.0 fidelity labels, clean icon thumbnails.
- **OWASP Security Hardening (`3e42bf6`):** Strict CORS allowlist, CSP/CORP/HSTS/no-store headers, 64 KB/16 MB body limits, rate limiting across all public endpoints, per-account login lockout, `timingSafeEqual` CSRF, RBAC role allowlist, `escapeHtml` email escaping, magic-byte file upload checks, Egyptian retailer SSRF URL allowlist, security regression tests, and `docs/SECURITY_AND_HOSTING.md`.
- **Performance, UX, SEO & PWA:** Lazy-loaded `EcoAssistant`, `TerminalModal`, and `CommandPalette`; 3-tier 3D quality (`Performance`/`Balanced`/`Ultra`); tab-hidden pause & `webglcontextlost` fallback; `Ctrl+K` / `Cmd+K` command palette; offline banner; custom 404 (keeping `/preview/*` → `/`); Recently Viewed laptops; dynamic route SEO + `hreflang` + `WebSite` JSON-LD; safe static-only PWA (`manifest.webmanifest`, `offline.html`, `sw.js`).
- **Daylight Light Mode & Editorial Polish (`046a0de`, `473bfae`):** Porcelain `#f7f7f5` light palette, inline zero-theme-flash script, 3-way Dark/Light/System toggle, removed generic 44px AI gridlines & neon fog, minimal project lists (names & direct links only), Arabic RTL bidi safety & live EN↔AR `SplitHeading`.
- **Docs & GitHub Automation:** Complete documentation suite, Mermaid architecture maps, hardened CI + CodeQL + Dependabot, GitHub profile redesign preview, and repository audit report.
