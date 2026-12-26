# AGENTS.md — Coding Agent Instructions

Guidelines for AI coding agents working on `EmadCoderPortfolio`.

## Core Identity & Non-Negotiables
- Brand: **EMAD CODER — I Fix. I Build. I Code.**
- Keep **only one personal photograph** of Emad (`emad-github-avatar.jpg` in Hero only).
- Display projects using **names and direct links only** on `/` `#ch-systems` and `/projects`. Keep full case studies at `/projects/:slug`.
- **Never fabricate** live prices, stock availability, warranties, ASINs, benchmarks, testimonials, achievements, or Lighthouse scores.
- **Never bypass** CAPTCHAs, anti-bot gates, or scrape restricted retailer sites.
- **Never touch `main`** without explicit owner approval; work on feature/preview branches only.
- **Never commit or echo secrets** (API keys, tokens, `.env`, `.dev.vars`, `smart-cash-gateway-sandbox-keys.txt`).

## Design Principles & Prohibited AI Patterns
- Maintain both **Dark Carbon** and **Daylight Porcelain (`#f7f7f5`) Light Mode** plus **System** preference and **Arabic RTL**.
- Avoid generic AI-generated design patterns: repetitive neon glow borders, 44px blueprint grid backgrounds, excessive glassmorphism, gradient text, eyebrow kickers above headings, mismatched white-background product cutouts, and monospace used as costume.
- Keep editorial typography, generous whitespace, hairline dividers, and consistent WCAG 2.2 AA contrast.

## Skills Referenced (Local Only — Do Not Redistribute Third-Party Files)
- `impeccable` (`craft-floor.md`) — design restraint, spacing, surface craft, verification.
- `threejs-react-three-fiber` / `threejs-performance` / `threejs-fundamentals` — lazy 3D, disposal, adaptive DPR, fallbacks.
- `gsap-scrolltrigger` / `gsap-core` / `gsap-performance` — compositor-only motion & `prefers-reduced-motion`.
- `ui-ux-pro-max` — WCAG accessibility, explicit form labels, RTL bidi safety, responsive checks.

## Engineering & Verification Rules
1. Always run `npm run build --workspace=packages/shared` before `typecheck` when touching `packages/shared`.
2. Verify `SceneContainer` stays strictly lazy-loaded (`StaticImport = False` on entry/page chunks).
3. Run `npm run typecheck`, `npm run test`, and `npm run build` before committing.
4. Keep security controls intact: CORS allowlist, CSP/HSTS/CORP/no-store headers, `escapeHtml`, `timingSafeEqual`, RBAC, magic-byte upload checks, and `validateRetailerUrl`.
5. Visually verify changes in the **connected local Chrome browser** (no cloud browser).
