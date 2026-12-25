# EMAD CODER — SYSTEM ONLINE
## Production Architecture, API Reference, Security & Operations Guide

### 1. Monorepo Layout
- `packages/shared`: Zod validation schemas, PC compatibility rules, and verified seed data.
- `apps/api`: Cloudflare Workers + Hono REST API (`/api/v1/*`), D1 SQLite migrations, R2 media upload, KV rate-limiting, GitHub sync, and AI Assistant.
- `apps/web`: React + Vite + TypeScript + Tailwind CSS + React Three Fiber + Three.js + GSAP frontend, EMAD OS, Terminal, and Admin Dashboard (`/admin`).

### 2. API v1 Endpoints
#### Public
- `GET /api/v1/health`
- `GET /api/v1/profile`
- `GET /api/v1/skills`
- `GET /api/v1/projects` & `GET /api/v1/projects/:slug`
- `GET /api/v1/services`
- `GET /api/v1/timeline`
- `GET /api/v1/education`
- `GET /api/v1/achievements`
- `GET /api/v1/gaming`
- `GET /api/v1/pc-components`
- `GET /api/v1/github`
- `GET /api/v1/settings/public`
- `POST /api/v1/contact`
- `POST /api/v1/service-requests`
- `POST /api/v1/pc-configurations` & `GET /api/v1/pc-configurations/:shareCode`
- `POST /api/v1/assistant/chat`
- `POST /api/v1/analytics/event`

#### Protected Admin (`/api/v1/admin/*`)
Requires HttpOnly `emad_admin_session` cookie and `X-CSRF-Token` header on mutations.
- `POST /api/v1/admin/login`, `POST /api/v1/admin/logout`, `GET /api/v1/admin/me`
- `GET /api/v1/admin/overview`
- `PUT /api/v1/admin/profile`
- `GET/POST /api/v1/admin/projects`, `DELETE /api/v1/admin/projects/:slug`
- `GET /api/v1/admin/messages`, `PATCH /api/v1/admin/messages/:type/:id`
- `POST /api/v1/admin/github/sync`
- `PUT /api/v1/admin/settings`
- `POST /api/v1/admin/media/upload`
- `GET /api/v1/admin/audit-logs`
- `GET /api/v1/admin/backup/export`

### 3. Security Controls
- PBKDF2-SHA256 (100,000 iterations) password hashing via Web Crypto API.
- HttpOnly + SameSite=Lax + Secure session cookies + per-session CSRF token.
- Parameterized D1 SQL queries (SQL injection prevention).
- Rate limiting on contact, service requests, login, and AI chat.
- Prompt injection detection and knowledge-base grounding on AI Assistant.
- Strict isolation from `SmartServicesBot` and `SmartCashGateway` production databases.

### 4. Asset Licensing
- All 3D scenes (`HeroRigScene`, `LaptopDiagnosticScene`, `PCBuilderScene`, `AvatarPlaceholderScene`, `GamingRoomScene`, `GitHubMatrixScene`) are 100% original procedural Three.js/React Three Fiber geometry authored for this project. Zero ripped or unlicensed third-party models are used.

### 5. Backup & Recovery
- Export full JSON snapshot anytime from `/admin` -> **System & Backup** -> **Export JSON Backup** (`GET /api/v1/admin/backup/export`).
- For Cloudflare D1 snapshots, use `wrangler d1 export emadcoder_db --remote --output=backup.sql`.
