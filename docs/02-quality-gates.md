# 02 · Quality Gates & Local Hooks

Detailed local Git hook mechanics and self-test probe expectations for Matrix. High-level contract and CI slot references live in [AGENTS.md](../AGENTS.md) and `.github/workflows/quality-slots.yml`.

## L1 Pre-Commit Gate (Index Snapshot)

`.githooks/pre-commit` validates the staged Git index rather than the working tree so unstaged fixes cannot mask a broken commit:

1. Require `git`, `bun`, and `gitleaks` on `PATH`.
2. Run `bun fmt --staged --no-script` and `bun lint --staged --no-script --max-warnings=0` (`S2`).
3. Run `gitleaks git --staged --no-banner --redact` (`G1`).
4. Materialize the staged index into a temp snapshot via `git checkout-index --all --force --prefix="$snapshot/"` and verify staged `package.json` and `bun.lock` match the installed worktree copies.
5. Execute `scripts/l1-index-gate.sh` inside the snapshot under a timeout (`L1_PRECOMMIT_TIMEOUT_SEC`, default `30`s):
   - `bun run cf:typegen && bun check --no-script -b` (`S1`)
   - `bun fmt --check --no-script` and `bun lint --no-script --max-warnings=0` (`S2`)
   - `bun run test:coverage` (`L1`: Bun 1.5 test coverage on `src/test`; CI enforces aggregate `>= 90%` lines and functions + unimported-file gate via `base-ci` `bun-test` `lcov_gate.ts`)
   - Assert `coverage/lcov.info` exists, is non-empty, and meets aggregate `L1_MIN_LINES` / `L1_MIN_FUNCTIONS` (default `90%`).

## L1 Gate Self-Test (`bun run gate:l1-self-test`)

`scripts/l1-gate-self-test.sh` creates a detached temporary worktree, runs `.githooks/pre-commit` across each scenario, and cleans up on exit. Negative probes must exit non-zero; a healthy index must pass.

| Scenario                                                               | Expected |
| ---------------------------------------------------------------------- | -------- |
| Healthy index snapshot                                                 | accept   |
| Unit test failure                                                      | reject   |
| Coverage threshold miss (`L1_MIN_LINES` / `L1_MIN_FUNCTIONS`)          | reject   |
| Lint error                                                             | reject   |
| Lint warning only (`maxWarnings = 0`)                                  | reject   |
| Type error                                                             | reject   |
| `it.only` / `it.skip`                                                  | reject   |
| Staged bad / worktree good (index-only gate)                           | reject   |
| `L1_PRECOMMIT_TIMEOUT_SEC` exceeded (`MATRIX_L1_GATE_TIMEOUT_PROBE=1`) | reject   |
| Missing `bun` or `gitleaks`                                            | reject   |
| Tests pass but coverage artifact missing                               | reject   |

## Pre-Push Gate

`.githooks/pre-push` enables `set -euo pipefail` and runs working-tree `bun run build && bun run test:coverage && bun run format && bun run lint`, followed by `osv-scanner scan --lockfile=bun.lock --config=osv-scanner.toml` (`G2`).

- **Governance targets**: check-only unified L1 on the staged index `<30s`; stdin pushed-ref `B1`/`L3`/`G2` `<3min`.
- **Policy**: never bypass commit/push hooks or lower the aggregate 90%/90% coverage contract to silence a regression.
