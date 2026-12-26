# Contributing

Thank you for contributing to `EmadCoderPortfolio`.

## Local Setup
```bash
npm install
npm run build --workspace=packages/shared
npm run dev       # http://localhost:5173
npm run dev:api   # http://localhost:8787 (optional local Worker)
```

## Workflow Rules
1. Create a feature branch from the active development branch — **never push directly to `main`**.
2. Keep changes focused and preserve bilingual EN/AR RTL, Dark & Daylight Light modes, and `prefers-reduced-motion`.
3. Never commit secrets, `.env`, `.dev.vars`, or fabricated prices/benchmarks/reviews.
4. Before opening a PR, run:
   ```bash
   npm run build --workspace=packages/shared
   npm run typecheck
   npm run test
   npm run build
   ```
5. Verify visual updates in a real browser across desktop (`1440×900`) and mobile (`390×844` & `320×568`).
