# Roadmap — EmadCoderPortfolio

Release versioning follows [Semantic Versioning](https://semver.org/) (`MAJOR.MINOR.PATCH`).

## v1.0.0 — Preview Foundation *(Completed on preview branch)*
- Bilingual EN/AR RTL portfolio, architectural Dark & Daylight Light modes, single Hero portrait, minimal project index, official Gaming artwork.
- Interactive PBR 3D PC Configurator, 11-slot compatibility engine, 7 workloads, Share/Save/Compare/Export.
- Egyptian laptop market catalog (10 real models), 7-retailer links & lowest-price comparison engine, cutaway 3D laptop inspection.
- Cloudflare Workers API + D1 + KV + OWASP security hardening + Admin Dashboard + ElevenLabs server-side streaming proxy.
- Lazy-loaded E.C.O / Terminal / 3D, 3-tier WebGL quality, `Ctrl+K` palette, custom 404, dynamic SEO, safe static-only PWA.

## v1.1.0 — Security & Media Polish *(Planned)*
- Major upgrade of `zod` to `>=4.6.7` and `vitest` test tooling refresh to clear `npm audit` advisories.
- Draco/Meshopt compression for `spider-hero.glb`, `laptop-pro.glb`, and `motherboard-strix.glb`.
- AVIF/WebP responsive `<picture>` optimization for `pragmata-hero.jpg` and hardware photography.
- Wire owner's CV PDF into Hero `Download CV`.

## v1.2.0 — Live Authorized Market Pricing *(Blocked on API credentials)*
- Enable scheduled 6-hour live Amazon Egypt PA-API / licensed feed sync.
- Connect any authorized feeds from Egyptian PC hardware retailers.
- Price-history sparklines inside component picker and optional verified price-drop alerts.

## v2.0.0 — Custom Domain & Production Launch *(Requires Approval)*
- Merge preview branch to `main` and deploy custom domain `https://emadcoder.com`.
- Enable Cloudflare Access (MFA) on `/admin` and full Turnstile bot protection on public forms.
- Add Playwright E2E regression tests & Lighthouse CI budgets.
