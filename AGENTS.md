# Matrix

Green-on-black React component/dashboard showcase with synthetic data (SPA + Cloudflare health/asset Worker).
Docs: [README](README.md) · [Design & Release](docs/01-design-contract.md) · [Quality Gates](docs/02-quality-gates.md) · [Retrospective](Retrospective.md)

## Commands & Pitfalls

- Local dev: `https://matrix.dev.hexly.ai` (`localhost:7013`); no accounts or env vars needed.
- Unit tests: mock animated text/rain (`ScrambleText`, `DecodingText`, `TypewriterText`, `MatrixRain`); `bun run test:e2e` targets `dist/`.
- Hooks (`bun run prepare`): `bun run gate:l1-self-test` probes pre-commit isolation (`L1_PRECOMMIT_TIMEOUT_SEC`, default `30`s).
- Pre-push pitfall: `.husky/pre-push` omits `set -e`, so `osv-scanner` can mask prior failures ([quality gates](docs/02-quality-gates.md)).

## Invariants

- Synthetic mock-data only: login, finance, health, and task pages never authenticate or touch real accounts; never add real account fixtures.
- Preserve MVVM: keep `src/models/` and `src/viewmodels/` DOM-free; share UI/helpers in `src/components/ui/` and `src/lib/`.
- Dark-only green-on-black UI: no grayscale hints or cross-color dialogs; keep rects/radios/spinners/thumbs square (`rounded-full` for circles).
- Use `MatrixSelect` (no `<select>`); preserve portals, `MatrixButton` `forwardRef`, and `default/header/small` sizes ([design](docs/01-design-contract.md)).
- Tailwind v4 uses `@tailwindcss/vite` and `@theme` in `src/index.css` (no `tailwind.config.ts`); preserve Matrix tokens and sidebar treatment.
- Root `package.json` is the sole displayed version via `__APP_VERSION__` (`vite.config.ts`, mirrored in `vitest.config.ts`).
- `/api/live` is served by Vite in dev, emitted to `dist/api/live`, and returned as `no-store` JSON by `worker.ts` with SPA fallback (`wrangler.toml`).
- `main` push deploys `theme-matrix` ([pipeline.yml](.github/workflows/pipeline.yml), `matrix.hexly.ai`); authorized releases sync changelog and tag `vX.Y.Z`.

## Quality Exceptions

Follows `system1-quality` ([quality-slots.yml](.github/workflows/quality-slots.yml), `quality / Z1: Gate` required on `main`).

- `L2 Runtime`: `N/A` (static asset Worker); `L3 Integration`: `planned` (no Worker HTTP E2E yet).
- `L1 Unit`: 90/85/90/90 (st/br/fn/ln) in `vitest.config.ts` on `src/lib/**`, `src/models/**` (excl. types/fixtures), and `matrix-utils.ts`; UI excluded.
