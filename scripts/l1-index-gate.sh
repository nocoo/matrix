#!/usr/bin/env bash
# Index-snapshot L1 checks (typecheck, format, lint, unit coverage). Invoked from .githooks/pre-commit
# after checkout-index; cwd must be the snapshot directory.
set -euo pipefail

if [ "${MATRIX_L1_GATE_TIMEOUT_PROBE:-}" = "1" ]; then
	sleep 120
fi

bun run cf:typegen
bun check --no-script -b
bun fmt --check --no-script
bun lint --no-script --max-warnings=0
rm -rf coverage
bun run test:coverage

if [ ! -f coverage/lcov.info ] || [ ! -s coverage/lcov.info ]; then
	echo "l1-index-gate: coverage report missing (expected coverage/lcov.info)" >&2
	exit 1
fi

L1_MIN_LINES="${L1_MIN_LINES:-90}" L1_MIN_FUNCTIONS="${L1_MIN_FUNCTIONS:-90}" bun -e '
import { readFileSync } from "node:fs";
const text = readFileSync("coverage/lcov.info", "utf8");
let lf = 0, lh = 0, fnf = 0, fnh = 0;
for (const line of text.split(/\r?\n/)) {
	if (line.startsWith("LF:")) lf += Number(line.slice(3)) || 0;
	else if (line.startsWith("LH:")) lh += Number(line.slice(3)) || 0;
	else if (line.startsWith("FNF:")) fnf += Number(line.slice(4)) || 0;
	else if (line.startsWith("FNH:")) fnh += Number(line.slice(4)) || 0;
}
const minL = Number(process.env.L1_MIN_LINES ?? "90");
const minF = Number(process.env.L1_MIN_FUNCTIONS ?? "90");
const lp = lf === 0 ? 0 : (lh / lf) * 100;
const fp = fnf === 0 ? 0 : (fnh / fnf) * 100;
if (lf === 0 || lp < minL) {
	console.error(`l1-index-gate: line coverage ${lp.toFixed(2)}% (${lh}/${lf}) < ${minL}%`);
	process.exit(1);
}
if (fnf === 0 || fp < minF) {
	console.error(`l1-index-gate: function coverage ${fp.toFixed(2)}% (${fnh}/${fnf}) < ${minF}%`);
	process.exit(1);
}
'
