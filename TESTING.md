# Testing & Device Compatibility Guide

## Automated Test Suites (`npm run test`)
- **`packages/shared` (9 tests):** PC compatibility rules (socket, RAM, clearance, PSU wattage/connectors, BIOS warnings), budget+workload pairing, hardware comparison, upgrade advisor.
- **`apps/api` (9 tests):** Health/public endpoints, compatibility validation, save/share build, contact/email honesty, prompt-injection defense, admin auth/CSRF/RBAC, multi-retailer lowest-price comparison, E.C.O config & ElevenLabs unconfigured honesty, OWASP security regressions (CORS, 413 payload limit, CSP, `no-store`, SSRF URL allowlist).
- **`apps/web` (4 tests):** EN/AR i18n parity, SEO indexability/canonical/route metadata, `isWeakDevice`, 3-tier `resolveQualityTier`.

## Connected Local Chrome QA Matrix
Verify visual & interactive behavior across:
- **Viewport widths:** `320px`, `360px`, `390px`, `430px`, `768px`, `1024px`, `1280px`, `1440px`, `1920px`, `2560px`
- **Themes:** Dark Carbon, Daylight Porcelain Light (`#f7f7f5`), System preference (zero theme flash)
- **Languages:** English LTR and Arabic RTL (zero flipped quotes/parentheses, live `SplitHeading` update)
- **Features:** `Ctrl+K` Command Palette, 3-tier 3D quality (`Performance`/`Balanced`/`Ultra`), 3D PC Configurator, 3D Laptop `Internals Cutaway`, Egyptian 7-retailer strip, Recently Viewed laptops, `E.C.O` lazy trigger & Arabic action buttons, `/preview/` redirect, custom 404 page, offline banner.
- **Browsers targeted:** Modern Chrome, Edge, Safari, Firefox, Samsung Internet.

## Honest Verification Rules
- Never report untested viewports or fabricated Lighthouse scores as passed.
- Always record real console/network errors (distinguishing expected static GitHub Pages `/api/v1/*` fallbacks from actual JS runtime exceptions).
