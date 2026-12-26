# EMAD CODER — Interactive 3D Hardware & Software Portfolio

> **I Fix. I Build. I Code.** — *From Hardware to Digital Worlds.*

Bilingual (English LTR / Arabic RTL) portfolio and hardware platform for **Emad Abdelhalim Ahmed**, combining 10 years of hands-on PC/laptop hardware experience with 3 years of web development, Telegram bots, and AI-assisted software engineering.

- **Live Preview (GitHub Pages):** https://emadcode.github.io/EmadCoderPortfolio/preview/
- **Production Branch (`main`, preserved pending approval):** https://emadcode.github.io/EmadCoderPortfolio/
- **GitHub Profile:** https://github.com/emadcode
- **Previous Portfolio (preserved):** https://emadcode.github.io/portfolio/
- **Planned Custom Domain:** `https://emadcoder.com`

---

## Verified Tech Stack

All versions below are verified against the workspace `package.json` manifests:

| Layer | Technology & Version |
|---|---|
| Frontend | React `^19.0.0`, TypeScript `^5.7.3`, Vite (built via `vite build`), React Router `^7.4.0`, Tailwind CSS `^4.0.15` (`@tailwindcss/vite`), Zustand `^5.0.3`, TanStack Query `^5.69.0`, `lucide-react` `^0.483.0` |
| 3D & Motion | Three.js `^0.174.0`, React Three Fiber `^9.1.2`, Drei `^10.0.7`, GSAP `^3.12.7` |
| Backend API | Cloudflare Workers (`wrangler` `^4.14.0`), Hono `^4.7.5`, Cloudflare D1 (SQLite), Cloudflare KV, optional R2 |
| Shared Package | `@emadcoder/shared` — Zod `^4.6.7` schemas, PC compatibility engine, Egyptian/EU hardware catalogs, 5-platform social reach aggregator |
| Testing | Vitest `^5.1.2`, `jsdom` `^31.3.0` |
| Runtime Requirement | Node.js `>=20.0.0` (CI runs Node `22`) |

*(Note: Previous E.C.O chatbot, Gemini Live, and ElevenLabs voice integrations were completely removed while preserving historical D1 migrations `0001`–`0006`.)*

---

## Repository Layout

```text
├── packages/shared   # Zod schemas, PC compatibility engine, hardware catalogs, 5-platform social reach math
├── apps/api          # Cloudflare Workers REST API (Hono), D1 migrations, KV caching, cron price sync
├── apps/web          # React 19 + Vite SPA, code-managed project list, lazy-loaded 3D scenes, PWA shell
├── docs/             # Asset matrix, GitHub profile README preview, repository improvement notes
└── .github/workflows # CI/security verification, CodeQL, GitHub Pages preview, optional Cloudflare deploy
```

---

## Local Setup, Build & Test Commands

```bash
# 1. Install workspace dependencies
npm install

# 2. Build shared package first (required by apps/api and apps/web)
npm run build --workspace=packages/shared

# 3. Start local development servers
npm run dev          # Frontend (Vite, http://localhost:5173)
npm run dev:api      # API Worker (Wrangler local, http://localhost:8787)

# 4. Run full verification suite
npm run typecheck    # TypeScript checks across shared, api, and web
npm run lint         # TypeScript lint checks across web and api
npm run test         # Vitest suites across shared, api, and web
npm run build        # Full production build (shared + api + web)
```

---

## Managing Public Projects from Code

Public project listings on both the homepage (`/#ch-systems`) and `/projects` are rendered directly from one file:

**Exact file path:** [`apps/web/src/data/projects.ts`](apps/web/src/data/projects.ts)

Each published entry displays **only its project name and direct demo link**. Updating this file changes only the portfolio listing — underlying GitHub repositories and historical records remain untouched.

### Complete Example Entry

```ts
export const PUBLIC_PROJECTS: ManagedProjectEntry[] = [
  {
    id: 'my-new-project',
    name: 'My New Project',
    nameAr: 'مشروعي الجديد', // optional; falls back to `name`
    demoUrl: 'https://my-new-project.pages.dev/',
    order: 5,
    visibility: 'published', // 'published' | 'hidden'
  },
];
```

### Step-by-Step Operations

1. **Add a project:** Append a new object with a unique kebab-case `id`, `name`, `demoUrl`, numeric `order`, and `visibility: 'published'`.
2. **Temporarily hide a project:** Change `visibility` from `'published'` to `'hidden'`. It disappears from the live site without deleting any code or repository.
3. **Reorder projects:** Update the numeric `order` field (lower numbers appear first; ties break alphabetically by `id`).
4. **Remove a project:** Delete the object from `PUBLIC_PROJECTS`.
5. **Verify:** Run `npm run test --workspace=apps/web` and `npm run build --workspace=apps/web`.

---

## Managing Five-Platform Social Reach

The homepage replaces the GitHub-only follower counter with **“Total followers across platforms” / “إجمالي المتابعين عبر المنصات”**, summing **Instagram**, **Facebook Page**, **YouTube** (`subscribers`), **GitHub**, and **LinkedIn** (`followers`).

- **Shared config & pure math:** [`packages/shared/src/socialReach.ts`](packages/shared/src/socialReach.ts)
- **Server-side aggregator (KV-cached 1h):** [`apps/api/src/services/socialReach.ts`](apps/api/src/services/socialReach.ts) (`GET /api/v1/social-reach`)
- **Frontend display:** [`apps/web/src/components/GitHubSignals.tsx`](apps/web/src/components/GitHubSignals.tsx)

### How to Update Verified URLs or Manual Counts

1. **Static Preview / Repo Config:** Update `profileUrl`, `handle`, `manualCount`, `manualPrecision` (`'exact'` or `'rounded'`), and `manualVerifiedAt` (`'YYYY-MM-DD'`) in `SOCIAL_REACH_PROFILES` inside [`packages/shared/src/socialReach.ts`](packages/shared/src/socialReach.ts). Only add verified URLs and counts.
2. **Cloudflare Worker Live APIs (server-side secrets only):** Configure `YOUTUBE_API_KEY`, `YOUTUBE_CHANNEL_ID`, `YOUTUBE_CHANNEL_URL`, `INSTAGRAM_ACCESS_TOKEN`, `INSTAGRAM_USER_ID`, `FACEBOOK_ACCESS_TOKEN`, `FACEBOOK_PAGE_ID`, `FACEBOOK_PAGE_URL`, `LINKEDIN_ACCESS_TOKEN`, `LINKEDIN_PERSON_URN`, or `SOCIAL_REACH_MANUAL_JSON` (see [DEPLOYMENT.md](DEPLOYMENT.md)).
3. **Missing or rounded counts:** Unconfigured platforms are excluded cleanly and flagged as unavailable with a **Partial total** badge. Rounded provider values (such as YouTube counts `>= 1,000`) display with a `~` prefix. During temporary provider errors, the last verified value is preserved with its original date.
4. **Cross-platform note:** This metric is a sum across platforms — a person following multiple accounts is counted on each platform.

---

## Documentation

- [ARCHITECTURE.md](ARCHITECTURE.md) — Languages, frameworks, runtime architecture, data flows & Mermaid diagrams
- [PLAN.md](PLAN.md) — Phases, priorities, dependencies, acceptance criteria & status matrix
- [DEPLOYMENT.md](DEPLOYMENT.md) — GitHub Pages preview, Cloudflare deployment, env vars, verification & rollback
- [SECURITY.md](SECURITY.md) — OWASP Top 10 hardening & disclosure policy
- [PERFORMANCE.md](PERFORMANCE.md) — Lazy 3D isolation, quality tiers & CWV targets
- [TESTING.md](TESTING.md) — Automated tests & local Chrome QA matrix
- [CHANGELOG.md](CHANGELOG.md) — Release history
- [CONTRIBUTING.md](CONTRIBUTING.md) — Local workflow & PR guidelines
- [AGENTS.md](AGENTS.md) — Engineering conventions for coding agents
- [docs/HARDWARE_ASSET_MATRIX.md](docs/HARDWARE_ASSET_MATRIX.md) — 3D hardware asset & photo fidelity matrix

---

## License

License selection is pending owner confirmation before adding a `LICENSE` file. All third-party CC-BY-4.0 3D models retain their required attribution in the UI.
