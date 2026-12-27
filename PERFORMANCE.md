# Performance & 3D Optimization Report

## Implemented Optimizations
- **Route-based Code Splitting:** All pages (`HomePage`, `AboutPage`, `ProjectsPage`, `HardwarePage`, `ServicesPage`, `GamingPage`, `EmadOSPage`, `ContactPage`, `AdminPage`, `NotFoundPage`) are lazy-loaded via `React.lazy`.
- **Vendor Chunk Splitting (`vite.config.ts`):** `react`, `query` (`@tanstack/react-query`), and `motion` (`gsap`) are isolated; `three.js` stays strictly isolated inside lazy `SceneContainer`.
- **Zero-Eager Heavy Features:** `EcoAssistant` (including `VERIFIED_PC_COMPONENTS`, `ecoTools`, and `zod`), `TerminalModal`, and `CommandPalette` are lazy-loaded ONLY on first user interaction (`click`, `Ctrl+K`, or `` Ctrl+` ``).
- **3-Tier Adaptive 3D Rendering:**
  - `Performance`: DPR `[1, 1]`, shadows off, antialias off, `low-power` WebGL preference.
  - `Balanced`: DPR `[1, 1.5]`, standard shadows, antialias on.
  - `Ultra`: DPR `[1, 2]`, percentage shadows, antialias on.
- **GPU & Battery Safety:** `IntersectionObserver` pauses offscreen scenes, `visibilitychange` pauses rendering when the tab is hidden, `webglcontextlost` falls back cleanly to static imagery, radial `CanvasTexture` shadows are disposed on unmount, and weak mobile devices automatically display static reference photos.
- **Safe PWA Caching:** `sw.js` caches only hashed `/assets/` + `offline.html`, bypassing `/api/`, `/admin`, non-GET, and cross-origin requests.
- **Zero Theme Flash:** Synchronous inline `<script>` in `index.html` applies persisted/system theme before first paint.

## Performance Acceptance Targets
| Metric | Target | Notes |
|---|---|---|
| Lighthouse Performance | 95+ | Measure against deployed HTTPS preview/production with CDN Brotli |
| Lighthouse Accessibility | 95+ | WCAG 2.2 AA contrast, focus rings, explicit `id`/`name`/`htmlFor` |
| Lighthouse Best Practices | 95+ | Zero JS exceptions, CSP/HSTS/nosniff on API |
| Lighthouse SEO | 95+ | Dynamic route title/description/OG/`hreflang`/JSON-LD/sitemap |
| LCP | ≤ 2.5s | Heavy 3D & E.C.O deferred off initial critical path |
| INP | ≤ 200ms | Lightweight main thread; animations use transform/opacity |
| CLS | ≤ 0.1 | Explicit heights on hero/3D containers and aspect ratios on images |

> **Honesty note:** Actual Lighthouse scores depend on deployment CDN compression and network conditions. Do not report estimated Lighthouse numbers as measured scores; record verified output here after running Lighthouse against the live preview or production URL.

## Measured Hardware GLB Asset Optimization (Wave F — 2026-12-27)
- **`laptop-pro.glb`:** Compressed via `gltfpack -cc -noq` (Meshopt) from **`4,469.5 KB` → `2,286.1 KB` (`48.9%` smaller)**; draw calls reduced **`61` → `35` (`42.6%` fewer)**; vertices **`121,649` → `91,658`**, preserving all `16` WebP textures.
- **`motherboard-strix.glb`:** Retained existing meshopt + quantized build (`3,001.5 KB` vs `6,549.1 KB` unquantized repack).
- **KTX2 / `sharp` status:** Native `ktx` CLI (KTX-Software 4.4+) and `sharp` `win32-x64` binary for Node 26 are not installed in this environment, so WebP + Meshopt compression was used rather than fabricating KTX2 files.
- **Procedural PBR Memory Management:** `hardwarePbrTextures.ts` generates paired 1024×1024/512×512 canvas maps and disposes every texture & geometry on unmount; SMD resistors/capacitors (`48`), VRM chokes (`14`), blower impeller blades (`24/fan`), and heatsink fins (`24/stack`) use `InstancedMesh` to keep draw calls low.

## Remaining Asset Optimization Opportunities
- `spider-hero.glb` (13.5 MB) can be compressed via Meshopt/Draco + KTX2 textures when KTX-Software is available.
- `pragmata-hero.jpg` (1.59 MB) can be converted to responsive WebP/AVIF `<picture>` sets.
