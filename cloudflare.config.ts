import { defineConfig } from "cf/config";

export default defineConfig({
	worker: {
		name: "theme-matrix",
		compatibilityDate: "2026-03-08",
		workersDev: false,
		previewUrls: false,
		assets: {
			notFoundHandling: "single-page-application",
		},
		domains: ["matrix.hexly.ai"],
	},
});
