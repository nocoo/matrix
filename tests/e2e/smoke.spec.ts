import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { expect, type Page, test } from "@playwright/test";

const repoRoot = path.resolve(import.meta.dirname, "../..");
const pkg = JSON.parse(readFileSync(path.join(repoRoot, "package.json"), "utf-8")) as {
	version: string;
};

function trackErrors(page: Page): string[] {
	const errors: string[] = [];
	page.on("pageerror", (err) => {
		errors.push(`pageerror: ${err.message}`);
	});
	page.on("console", (msg) => {
		if (msg.type() === "error") {
			errors.push(`console.error: ${msg.text()}`);
		}
	});
	return errors;
}

test.describe("Matrix smoke", () => {
	test("emits static /live.json, _headers, and /api/live 301 _redirects without legacy /api/live asset", () => {
		const assetsDir = path.join(repoRoot, ".cloudflare/output/v1/workers/default/assets");
		const rawLive = readFileSync(path.join(assetsDir, "live.json"), "utf-8");
		expect(Buffer.byteLength(rawLive, "utf-8")).toBeLessThanOrEqual(4096);
		expect(rawLive).toBe(JSON.stringify({ status: "ok", version: pkg.version }));
		expect(pkg.version).toMatch(/^\d+\.\d+\.\d+$/);
		expect(existsSync(path.join(assetsDir, "api/live"))).toBe(false);
		expect(existsSync(path.join(assetsDir, "api/live.json"))).toBe(false);

		const headers = readFileSync(path.join(assetsDir, "_headers"), "utf-8");
		const liveBlock = headers.match(/^\/live\.json\n((?:[ \t]+.+\n?)*)/m);
		expect(liveBlock).not.toBeNull();
		const block = liveBlock?.[1] ?? "";
		expect(block).toContain("Content-Type: application/json; charset=utf-8");
		expect(block).toContain("Cache-Control: no-store");
		expect(block).toContain("X-Robots-Tag: noindex");

		const redirects = readFileSync(path.join(assetsDir, "_redirects"), "utf-8");
		expect(redirects).toMatch(/^\/api\/live\s+\/live\.json\s+301$/m);
	});

	test("renders dashboard and serves health endpoint without errors", async ({ page, request }) => {
		const errors = trackErrors(page);

		await page.goto("/");

		await expect(page.getByText("[MATRIX]").first()).toBeVisible();
		await expect(page.getByRole("heading", { level: 1 })).toHaveText(/dashboard/i);
		await expect(page.getByText("SYSTEM STATUS")).toBeVisible();
		await expect(page.getByText("CHRONOMETER")).toBeVisible();
		await expect(page.getByText("SIGNAL MONITOR")).toBeVisible();

		const staticLiveRes = await request.get("/live.json", { maxRedirects: 0 });
		expect(staticLiveRes.status()).toBe(200);
		expect(staticLiveRes.headers()["content-type"]).toBe("application/json; charset=utf-8");
		expect(staticLiveRes.headers()["cache-control"]).toContain("no-store");
		expect(staticLiveRes.headers()["x-robots-tag"]).toContain("noindex");
		const staticLiveJson = await staticLiveRes.json();
		expect(staticLiveJson).toEqual({ status: "ok", version: pkg.version });

		const legacyRes = await request.get("/api/live", { maxRedirects: 0 });
		expect(legacyRes.status()).toBe(301);
		expect(legacyRes.headers().location).toMatch(/\/live\.json$/);

		expect(errors).toEqual([]);
	});

	test("supports sidebar navigation, Cmd+K search dialog, and language toggle", async ({
		page,
	}) => {
		const errors = trackErrors(page);

		await page.goto("/");
		await expect(page.getByRole("heading", { level: 1 })).toHaveText(/dashboard/i);

		await page.locator("aside nav").getByRole("button", { name: "Palette" }).click();
		await expect(page).toHaveURL(/\/palette$/);
		await expect(page.getByRole("heading", { level: 1 })).toHaveText(/palette/i);
		await expect(page.getByText("MATRIX THEME COLORS")).toBeVisible();

		await page
			.locator("aside")
			.getByRole("button", { name: /search/i })
			.click();
		const searchInput = page.getByPlaceholder("search pages...");
		await expect(searchInput).toBeVisible();
		await searchInput.fill("Settings");
		await page.getByRole("button", { name: "Settings" }).last().click();

		await expect(page).toHaveURL(/\/settings$/);
		await expect(page.getByRole("heading", { level: 1 })).toHaveText(/settings/i);
		await expect(page.getByText("GENERAL")).toBeVisible();

		const langButton = page.getByRole("button", { name: "Switch to Chinese" });
		await langButton.click();
		await expect(page.getByRole("button", { name: "切换为英文" })).toBeVisible();
		await expect(page.getByRole("heading", { level: 1 })).toHaveText("设置");

		expect(errors).toEqual([]);
	});
});
