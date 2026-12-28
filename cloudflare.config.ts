import { bindings, defineConfig } from "cf/config";

export default defineConfig({
	worker: {
		name: "theme-matrix",
		compatibilityDate: "2026-03-08",
		entrypoint: "worker.ts",
		workersDev: false,
		previewUrls: false,
		assets: {
			notFoundHandling: "single-page-application",
			runWorkerFirst: ["/api/live"],
		},
		domains: ["matrix.hexly.ai"],
		env: {
			ASSETS: bindings.assets(),
		},
	},
});
