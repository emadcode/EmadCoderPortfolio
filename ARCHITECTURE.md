# Architecture — EmadCoderPortfolio

Documentation of the **actual implemented system**.

## 1. Overall System Architecture

```mermaid
flowchart TB
  Visitor["Visitor Browser (EN/AR, Dark/Light/System)"] --> Pages["Static Hosting (GitHub Pages Preview / Cloudflare Pages)"]
  Visitor --> SW["Service Worker (Static Assets & Offline Only)"]
  Pages --> SPA["React 19 + Vite 7 SPA"]
  SPA -->|"Lazy import"| ThreeD["Three.js / R3F SceneContainer (Neutral Studio, 3-Tier Quality)"]
  SPA -->|"Shared component"| Gallery["ProductGalleryViewer (Zoom, Lightbox, Honest Angles)"]
  SPA -->|"REST"| Worker["Cloudflare Workers API (Hono)"]
  Worker --> D1["Cloudflare D1 (SQLite)"]
  Worker --> KV["Cloudflare KV (Cache & Rate Limits)"]
  Worker --> R2["Cloudflare R2 (Optional Media Uploads)"]
  Worker -->|"Scheduled Cron (0 */6 * * *)"| Sync["Retailer Price Sync Service"]
  Sync --> Amz["Authorized Amazon.eg Feed (Optional)"]
  Worker --> GH["Public GitHub API (Cached)"]
```

## 2. Frontend Component Hierarchy & Navigation

```mermaid
flowchart LR
  App["AppShell"] --> Nav["Navbar (5 links + 3-way Theme + AR/EN + CLI)"]
  App --> Net["NetworkStatusBanner"]
  App --> Main["Suspense Routes"]
  App --> Foot["Footer"]
  App -.->|"Ctrl+K"| Cmd["CommandPalette (Lazy)"]
  App -.->|"Ctrl+`"| Term["TerminalModal (Lazy)"]

  Main --> Home["/ (Hero, Single Portrait, Minimal Projects, Gaming)"]
  Main --> About["/about"]
  Main --> Projects["/projects (Names & Links Only)"]
  Main --> Detail["/projects/:slug"]
  Main --> HW["/hardware (3D PC Configurator + Clearance Verification)"]
  Main --> HWDetail["/hardware/:id (Shared Gallery + SKU / Clearance Details)"]
  Main --> Svc["/services (Catalog, Variant Selector, Verified Internals & 3D Studio)"]
  Main --> Game["/gaming (Daylight Showcase + Slim Matte 3D Shelf)"]
  Main --> OS["/os"]
  Main --> Contact["/contact"]
  Main --> Admin["/admin (RBAC + CSRF Protected)"]
  Main --> Prev["/preview/* -> Redirect /"]
  Main --> NF["* -> NotFoundPage (404)"]
```

## 3. Database Relationships (D1 SQLite)

```mermaid
erDiagram
  profile ||--o{ social_links : has
  skill_categories ||--o{ skills : groups
  projects ||--o{ project_media : contains
  pc_components ||--o{ hardware_price_snapshots : tracks
  admin_users ||--o{ admin_sessions : owns
  admin_users ||--o{ audit_logs : generates

  pc_components {
    text id PK
    text category
    text name
    text brand
    text specs_json
    text status
  }
  hardware_price_snapshots {
    text id PK
    text component_id FK
    text retailer
    real price_egp
    text availability
    text product_url
    text fetched_at
  }
  admin_users {
    text id PK
    text email
    text password_hash
    text role
    integer is_active
  }
  admin_sessions {
    text id PK
    text user_id FK
    text token_hash
    text csrf_token
    text expires_at
  }
```

## 4. API Request Lifecycle & Security Boundaries

```mermaid
sequenceDiagram
  participant C as Client
  participant W as Worker Middleware
  participant R as Route Handler
  participant DB as D1 / KV

  C->>W: HTTP Request
  W->>W: Assign requestId + check body size (64KB / 16MB upload)
  W->>W: Strict CORS allowlist (no '*' with credentials)
  W->>R: Dispatch (/api/v1/*)
  R->>DB: Check KV rate limit (IP + account lockout on login)
  R->>R: Validate payload with Zod / CSRF / RBAC / SSRF URL allowlist
  R->>DB: Parameterized SQL queries
  R-->>W: JSON / SSE response
  W-->>C: Add CSP, HSTS, CORP, X-Frame-Options, nosniff, no-store (admin/assistant)
```

## 5. Multi-Retailer Sync & PC Compatibility Pipeline

```mermaid
flowchart LR
  Cron["Cron (0 */6 * * *) / Admin Trigger"] --> Check{"Authorized API Secret?"}
  Check -->|"No"| LogUn["Log 'unconfigured' (no scraping)"]
  Check -->|"Yes"| Fetch["fetchWithRetry (exponential backoff)"]
  Fetch --> Validate["validateRetailerUrl (HTTPS allowlist)"]
  Validate --> Snap["Insert hardware_price_snapshots"]
  Snap --> Enrich["getEnrichedHardwareCatalog (exact component_id)"]
  Enrich --> Lowest["Compute lowestVerifiedPriceEgp & delta (>48h = stale)"]
  Lowest --> Engine["validatePCCompatibility (11 slots)"]
```

## 6. 3D Asset Loading Pipeline

```mermaid
flowchart LR
  Mount["Route Mount"] --> Check["isWebGLAvailable && !isWeakDevice && !classicMode"]
  Check -->|"False"| Img["Static Reference Image Fallback"]
  Check -->|"True"| Lazy["Lazy-load SceneContainer (892 kB chunk)"]
  Lazy --> Tier["resolveQualityTier (Performance / Balanced / Ultra)"]
  Tier --> Vis["Pause when tab hidden or offscreen"]
  Vis --> Lost["webglcontextlost -> Static Image Fallback"]
  Vis --> GLB["Load CC-BY-4.0 GLB + Soft Radial Floor Shadow"]
```

## 7. E.C.O Multi-Provider Voice & Gemini Live Ephemeral Token Pipeline

```mermaid
sequenceDiagram
  participant U as Visitor
  participant UI as EcoAssistant (Lazy)
  participant API as Worker /api/v1/assistant/*
  participant GEM as Google Gemini Live API
  participant EL as ElevenLabs TTS API

  U->>UI: Click floating E.C.O button
  U->>UI: Speak / type message (+ activePcSelection)
  UI->>API: POST /assistant/stream (rate limited)
  API-->>UI: SSE chunks + allowlisted tool actions
  alt Gemini Live Configured (GEMINI_API_KEY)
    UI->>API: POST /assistant/gemini-live-session (rate limited)
    API->>GEM: POST /v1beta/auth_tokens (server-side key only)
    GEM-->>API: Short-lived ephemeral token (uses=1, 15m TTL)
    API-->>UI: token + wsUrl (never exposes GEMINI_API_KEY)
    UI->>GEM: BidiGenerateContentConstrained WebSocket (audio)
  else ElevenLabs Configured (ELEVENLABS_API_KEY)
    UI->>API: POST /assistant/speak
    API->>EL: Stream TTS (optimize_streaming_latency=3)
    EL-->>API: Audio stream
  else Unconfigured / Static Preview
    UI->>UI: Verified Local Tools + Browser Fallback TTS
  end
```

## 7b. E.C.O Allowlisted Tool Authorization

```mermaid
flowchart LR
  Out["Assistant Action Proposal"] --> Zod{"EcoToolActionSchema.safeParse"}
  Zod -->|"Invalid / Admin / Arbitrary"| Reject["REJECT (ACTION_REJECTED_BY_ALLOWLIST)"]
  Zod -->|"Valid Safe Action"| Switch{"Allowed Action Type"}
  Switch --> Nav["navigate_to / open_project"]
  Switch --> Theme["set_theme / set_language / toggle_music"]
  Switch --> HW["suggest_pc_build / set_pc_component / toggle_owned_component / update_3d_view / highlight_3d_part / open_review_videos"]
  Switch --> Mkt["set_market (EG·EGP / EU·EUR)"]
  Switch --> Deny["NO admin routes · NO DB mutations · NO secrets"]
```

## 7c. V5 Hardware Intelligence, Multi-Market & Click-to-Load Reviews

```mermaid
flowchart LR
  UI["/services & /hardware"] --> Search["searchHardwareCatalog (Fuzzy EN/AR)"]
  UI --> Gallery["4-Tab Visual Mode (Product Gallery Default / 3D Approx / Internals / Videos)"]
  UI --> Market["Market Switcher (Egypt EGP / Europe EUR)"]
  Market --> FX["GET /api/v1/market/fx (open.er-api.com, 6h KV cache, Reference Only)"]
  UI --> Owned["Owned-Parts Toggle (Excludes Cost, Keeps Compatibility & Wattage Checks)"]
  UI --> Rev["HardwareReviewsPanel (Click-to-Load Only)"]
  Rev -->|"YOUTUBE_API_KEY set"| YT["GET /api/v1/hardware/videos (YouTube Data API v3, 24h KV cache)"]
  Rev -->|"Unconfigured"| Curated["Curated Reviewer Search Links (Zero Fake IDs)"]
```

## 7d. GPU Selection → Build State → Compatibility → Pricing → 3D Viewer (Graphify-Verified)

Source files:
- [`apps/web/src/pages/HardwarePage.tsx`](apps/web/src/pages/HardwarePage.tsx) (`applySelectionWithHistory`, `toSelectedObjects`, `formatPriceLabel`)
- [`packages/shared/src/pcCompatibility.ts`](packages/shared/src/pcCompatibility.ts) (`validatePCCompatibility`, `getEffectiveComponentPriceEgp`)
- [`apps/web/src/store/useAppStore.ts`](apps/web/src/store/useAppStore.ts) (`activePcSelection`, `ownedPcSlots`, `hardware3DCommand`)
- [`apps/web/src/components/three/Hardware3DShowroom.tsx`](apps/web/src/components/three/Hardware3DShowroom.tsx) → [`HardwareShowroomScene.tsx`](apps/web/src/components/three/HardwareShowroomScene.tsx) → [`hardwareLoader.tsx`](apps/web/src/components/three/hardwareLoader.tsx)

```mermaid
flowchart LR
  Pick["User picks GPU / E.C.O set_pc_component"] --> Hist["HardwarePage.tsx: applySelectionWithHistory()"]
  Hist --> Sel["selection.gpu & useAppStore.activePcSelection"]
  Sel --> Compat["pcCompatibility.ts: validatePCCompatibility() (11 slots + ownedPcSlots)"]
  Sel --> Price["getEffectiveComponentPriceEgp() -> formatPriceLabel()"]
  Compat --> Summary["Compatibility, TDP, Rec. PSU & EG/EU Total"]
  Price --> Summary
  Sel --> Variant["gpuVariant ('fe'|'trio'), gpuLengthMm, swapKey"]
  Variant --> Lazy["LazyHardware3DShowroom (Hardware3DShowroom.tsx)"]
  Lazy --> Scene["HardwareShowroomScene.tsx (PBR + Soft Shadow)"]
  Scene --> GLB["hardwareLoader.tsx (self-hosted public/draco/ + Meshopt)"]
```

## 7e. Public Request → Privileged Backend & Provider Security Boundaries (Graphify-Verified)

Source files:
- [`apps/api/src/index.ts`](apps/api/src/index.ts) (headers, CORS, actual-byte 64KB/16MB body limit, `no-store`)
- [`apps/api/src/routes/public.ts`](apps/api/src/routes/public.ts) (`GET /profile` DOB omitted, `PublicSpeakRequestSchema`, SSE via `c.newResponse`, daily Gemini Live cap)
- [`apps/api/src/routes/admin.ts`](apps/api/src/routes/admin.ts) (`requireAdmin`, case-insensitive login, Zod-validated CMS/settings/inbox/upload)
- [`apps/api/src/services/assistant.ts`](apps/api/src/services/assistant.ts), [`elevenlabs.ts`](apps/api/src/services/elevenlabs.ts), [`geminiLive.ts`](apps/api/src/services/geminiLive.ts), [`amazonPricing.ts`](apps/api/src/services/amazonPricing.ts)

```mermaid
flowchart TB
  Pub["Public Client Request"] --> MW["index.ts: Request ID + Actual-Byte Body Limit (64KB / 16MB Upload) + Strict CORS"]
  MW --> RouteSplit{"Route Prefix"}
  RouteSplit -->|"/api/v1/*"| PubR["public.ts: Rate Limits + Zod Schemas + Kill-Switch (assistant_enabled)"]
  RouteSplit -->|"/api/v1/admin/*"| Auth["admin.ts: requireAdmin (Session Cookie + Role Allowlist + timingSafeEqual CSRF)"]
  PubR --> Prov["Outbound Providers (8s Timeout, redirect: 'error', Header-Only Keys)"]
  PubR --> D1["D1 Parameterized SQL / KV Rate Limits"]
  Auth --> D1
  Auth --> R2["R2 Upload (Extension + Traversal + Actual Size + Magic Bytes)"]
  Auth --> Sync["amazonPricing.ts: validateRetailerUrl (HTTPS EG Allowlist)"]
  Cron["Scheduled Cron (0 */6 * * *)"] --> Sync
  MW --> Hdr["CSP, HSTS, CORP, X-Frame-Options, nosniff, no-store (admin/assistant)"]
```

## 7f. Preview & Production Deployment Workflows

- [`.github/workflows/ci.yml`](.github/workflows/ci.yml): `typecheck`, `lint`, `test`, `build`, `SceneContainer` lazy-load gate, blocking `npm audit --omit=dev --audit-level=high`, tracked secret scan.
- [`.github/workflows/codeql.yml`](.github/workflows/codeql.yml): JavaScript/TypeScript static analysis (`security-events: write`).
- [`.github/workflows/deploy-gh-pages.yml`](.github/workflows/deploy-gh-pages.yml): Preserves `main` at `/` and deploys `redesign/v3-visual-overhaul` at `/preview/`.
- [`.github/workflows/deploy-preview.yml`](.github/workflows/deploy-preview.yml): Cloudflare D1 migrations + Worker staging + Pages deploy (gated by `vars.CLOUDFLARE_DEPLOY_ENABLED == 'true'`).
- [`apps/web/public/_headers`](apps/web/public/_headers): Cloudflare Pages CSP (`'wasm-unsafe-eval'` for self-hosted Draco), HSTS/XFO/nosniff/Permissions-Policy.

```mermaid
flowchart LR
  Push["Push to fix/** or redesign/**"] --> CI["ci.yml (Typecheck, Test, Build, Audit Gate, Secret Scan)"]
  Push --> CQL["codeql.yml (CodeQL JS/TS)"]
  Push -->|"redesign/v3-visual-overhaul"| GHP["deploy-gh-pages.yml (main -> /, preview -> /preview/)"]
  Push -->|"main/develop + CLOUDFLARE_DEPLOY_ENABLED"| CF["deploy-preview.yml (D1 Migrate -> Worker -> Pages)"]
```

## 8. Key Single Points of Failure & Mitigations
- **Static GitHub Pages (no backend):** Public forms gracefully fall back to `mailto:`; E.C.O falls back to Verified Local Tools; `/admin` displays an honest static-host notice.
- **External API outages (GitHub / ElevenLabs / Pricing):** Cached GitHub snapshots in D1/KV, exponential-backoff retries, graceful local fallback with explicit status labels.
- **WebGL instability on low-end phones:** `webglcontextlost`, `WebGLErrorBoundary`, `isWeakDevice()`, and `Performance` quality tier keep every page usable without 3D.
- **D1 Database:** Mitigated via scheduled `wrangler d1 export` backups documented in [DEPLOYMENT.md](DEPLOYMENT.md).
