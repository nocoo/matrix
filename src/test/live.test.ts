import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

const repoRoot = path.resolve(import.meta.dirname, "../..");

describe("static /live.json health contract and /api/live 301 retirement", () => {
	test("public/_headers configures required headers for /live.json", () => {
		const headers = readFileSync(path.join(repoRoot, "public/_headers"), "utf-8");
		const liveBlock = headers.match(/^\/live\.json\n((?:[ \t]+.+\n?)*)/m);
		expect(liveBlock).not.toBeNull();
		const block = liveBlock?.[1] ?? "";
		expect(block).toContain("Content-Type: application/json; charset=utf-8");
		expect(block).toContain("Cache-Control: no-store");
		expect(block).toContain("X-Robots-Tag: noindex");
	});

	test("public/_redirects permanently redirects /api/live to /live.json", () => {
		const redirects = readFileSync(path.join(repoRoot, "public/_redirects"), "utf-8");
		expect(redirects).toMatch(/^\/api\/live\s+\/live\.json\s+301$/m);
	});

	test("cloudflare.config.ts serves pure static assets with no Worker shim", async () => {
		const mod = (await import(path.join(repoRoot, "cloudflare.config.ts"))) as {
			default: {
				worker: {
					entrypoint?: string;
					assets?: {
						notFoundHandling?: string;
						runWorkerFirst?: boolean | string[];
					};
				};
			};
		};
		expect(mod.default.worker.entrypoint).toBeUndefined();
		expect(mod.default.worker.assets?.notFoundHandling).toBe("single-page-application");
		expect(mod.default.worker.assets?.runWorkerFirst).toBeUndefined();
		expect(existsSync(path.join(repoRoot, "worker.ts"))).toBe(false);
	});
});
