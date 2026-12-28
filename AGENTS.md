# Matrix

Green-on-black React component/dashboard showcase with synthetic data (SPA + Cloudflare health/asset Worker).
Docs: [README](README.md) · [Design & Release](docs/01-design-contract.md) · [Quality Gates](docs/02-quality-gates.md) · [Retrospective](Retrospective.md)

## Commands & Pitfalls

- Local dev: `https://matrix.dev.hexly.ai` (`localhost:7013`); no accounts or env vars needed. Cloudflare CLI (`cf@1.0.0`) commands: `bun run dev` / `cf dev` (local dev via `@cloudflare/vite-plugin`), `bun run cf:typegen` (`cf workers types` -> `.cloudflare/types/index.d.ts`), `bun run build` (`cf build` -> `.cloudflare/output`), `bun run deploy:check` (`cf deploy --prebuilt --dry-run`), `bun run deploy` (`cf deploy --prebuilt`).
- Bun 1.5 native checks (`bunfig.toml`): `bun run typecheck` (`cf workers types && bun check --no-script -b`), `bun run format` (`bun fmt --check --no-script`), `bun run lint` (`bun lint --no-script --max-warnings=0`), `bun run check` (format + lint + typecheck), `bun run test` / `bun run test:coverage` (`bun test src/test`).
- Unit tests: mock animated text/rain (`ScrambleText`, `DecodingText`, `TypewriterText`, `MatrixRain`); `bun run test:e2e` targets `.cloudflare/output` via `vite preview`.
- Hooks (`.githooks/`, enable with `git config core.hooksPath .githooks`): `pre-commit` runs staged `bun fmt`/`bun lint`, `gitleaks git --staged`, and snapshot `scripts/l1-index-gate.sh` (`L1_PRECOMMIT_TIMEOUT_SEC`, default `30`s); `pre-push` runs `set -euo pipefail` before `build`, `test:coverage`, `format`, `lint`, and `osv-scanner`. `bun run gate:l1-self-test` probes pre-commit isolation.

## Invariants

- Synthetic mock-data only: login, finance, health, and task pages never authenticate or touch real accounts; never add real account fixtures.
- Preserve MVVM: keep `src/models/` and `src/viewmodels/` DOM-free; share UI/helpers in `src/components/ui/` and `src/lib/`.
- Dark-only green-on-black UI: no grayscale hints or cross-color dialogs; keep rects/radios/spinners/thumbs square (`rounded-full` for circles).
- Use `MatrixSelect` (no `<select>`); preserve portals, `MatrixButton` `forwardRef`, and `default/header/small` sizes ([design](docs/01-design-contract.md)).
- Tailwind v4 uses `@tailwindcss/vite` and `@theme` in `src/index.css` (no `tailwind.config.ts`); preserve Matrix tokens and sidebar treatment.
- Root `package.json` is the sole displayed version via `__APP_VERSION__` (`vite.config.ts`).
- For `/live.json` and monitoring setup, use `system1-live`. Static `live.json` is emitted to `.cloudflare/output/v1/workers/default/assets/live.json` and served directly by Cloudflare Static Assets (0 Worker invocations, no Worker entrypoint, `Cache-Control: no-store`, `X-Robots-Tag: noindex`); legacy `/api/live` returns `301 -> /live.json` via `public/_redirects` with SPA fallback ([cloudflare.config.ts](cloudflare.config.ts)).
- `main` push deploys `theme-matrix` ([pipeline.yml](.github/workflows/pipeline.yml), `matrix.hexly.ai`); authorized releases sync changelog and tag `vX.Y.Z`.

## Quality Exceptions

Follows `system1-quality` ([quality-slots.yml](.github/workflows/quality-slots.yml), `quality / Z1: Gate` required on `main`).

- `L2 Runtime`: `N/A` (static asset Worker); `L3 Integration`: `planned` (no Worker HTTP E2E yet).
- `L1 Unit`: aggregate `>= 90%` lines and `>= 90%` functions via `bun-test` (`lcov_gate.ts`) with unimported-file check on `src/lib/**`, `src/models/**` (excl. types/fixtures), and `matrix-utils.ts`; UI excluded. Bun 1.5 LCOV omits `BRF/BRH` branch records and ignores `/* v8 ignore */`.
- `S2 Lint` gaps vs Biome: `bun lint` has no `css/*`, `html/*`, or `performance/noDelete` rules; `security/noSecrets` is enforced by `G1` (`gitleaks`).
- `tsconfig.app.json` excludes `src/test` and `**/*.test.{ts,tsx}` so `@types/bun` globals (`tsconfig.test.json`) do not leak into browser app code.
