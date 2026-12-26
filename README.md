# EMAD CODER — Interactive 3D Hardware & Software Portfolio

> **I Fix. I Build. I Code.** — *From Hardware to Digital Worlds.*

Full-stack bilingual (English LTR / Arabic RTL) portfolio built for **Emad Abdelhalim Ahmed** — 10 years of practical PC/laptop hardware experience and 3 years of web development, Telegram bots, and AI-assisted software engineering.

- **Live Preview (GitHub Pages):** https://emadcode.github.io/EmadCoderPortfolio/preview/
- **GitHub Profile:** https://github.com/emadcode
- **Previous Portfolio (preserved):** https://emadcode.github.io/portfolio/
- **Planned Custom Domain:** `https://emadcoder.com`

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite 7, Tailwind CSS v4, Zustand, TanStack Query |
| 3D / Motion | Three.js, React Three Fiber, Drei, GSAP 3 (+ ScrollTrigger / SplitText) |
| Backend | Cloudflare Workers, Hono, Zod, D1 (SQLite), KV, optional R2 |
| Voice & AI | Optional ElevenLabs TTS/Agents (server-side secret proxy), Verified Local Tools fallback |
| Shared | `@emadcoder/shared` — schemas, PC compatibility engine, Egyptian hardware & laptop catalogs |

## Workspaces

```text
├── packages/shared   # Zod schemas, PC compatibility engine, verified seed data, Egypt market catalogs
├── apps/api          # Cloudflare Workers REST API, D1 migrations, cron price sync, OWASP security layer
├── apps/web          # React + Vite frontend, lazy-loaded 3D showrooms, PWA shell, admin dashboard
└── docs/             # Security/hosting runbook, GitHub profile redesign, repo improvement guide
```

## Quick Commands

```bash
npm install
npm run build --workspace=packages/shared
npm run dev          # Frontend (Vite, http://localhost:5173)
npm run dev:api      # API Worker (Wrangler, http://localhost:8787)
npm run typecheck    # Monorepo TypeScript verification
npm run test         # Vitest across shared, api, and web
npm run build        # Full production build
```

## Documentation

- [PLAN.md](PLAN.md) — Complete engineering plan & status matrix
- [ROADMAP.md](ROADMAP.md) — Versioned milestones
- [ARCHITECTURE.md](ARCHITECTURE.md) — System design & Mermaid diagrams
- [SECURITY.md](SECURITY.md) — OWASP Top 10 audit, disclosure policy & known risks
- [PERFORMANCE.md](PERFORMANCE.md) — Bundle isolation, 3D quality tiers & CWV targets
- [TESTING.md](TESTING.md) — Automated suites & connected Chrome QA matrix
- [DEPLOYMENT.md](DEPLOYMENT.md) — Cloudflare, GitHub Pages, backup, rollback & monitoring
- [CHANGELOG.md](CHANGELOG.md) — Release history
- [CONTRIBUTING.md](CONTRIBUTING.md) — Local workflow & PR rules
- [AGENTS.md](AGENTS.md) — Instructions & design principles for coding agents
- [docs/SECURITY_AND_HOSTING.md](docs/SECURITY_AND_HOSTING.md) — Detailed secrets & D1 operations runbook

## License

License selection is pending owner confirmation before adding a `LICENSE` file. All third-party CC-BY-4.0 3D models retain their required attribution in the UI.
