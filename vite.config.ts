import { readFileSync } from "node:fs";
import path from "node:path";

import { cloudflare } from "@cloudflare/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

const pkg = JSON.parse(readFileSync(path.resolve(__dirname, "package.json"), "utf-8"));

function liveEndpointPlugin(): Plugin {
	const readVersion = () => {
		const { version } = JSON.parse(readFileSync(path.resolve(__dirname, "package.json"), "utf-8"));
		return version as string;
	};
	const metadata = () => JSON.stringify({ status: "ok", name: "matrix", version: readVersion() });
	const staticLive = () => JSON.stringify({ status: "ok", version: readVersion() });

	return {
		name: "live-endpoint",
		configureServer(server) {
			server.middlewares.use("/live.json", (req, res) => {
				res.setHeader("Content-Type", "application/json; charset=utf-8");
				res.setHeader("Cache-Control", "no-store");
				res.setHeader("X-Robots-Tag", "noindex");
				res.end(req.method === "HEAD" ? undefined : staticLive());
			});
			server.middlewares.use("/api/live", (_req, res) => {
				res.setHeader("Content-Type", "application/json; charset=utf-8");
				res.setHeader("Cache-Control", "no-store");
				res.end(metadata());
			});
		},
		generateBundle() {
			if (this.environment?.name && this.environment.name !== "client") {
				return;
			}
			this.emitFile({
				type: "asset",
				fileName: "live.json",
				source: staticLive(),
			});
			this.emitFile({
				type: "asset",
				fileName: "api/live",
				source: `${metadata()}\n`,
			});
		},
	};
}

export default defineConfig(() => ({
	define: {
		__APP_VERSION__: JSON.stringify(pkg.version),
	},
	server: {
		host: "::",
		port: 7013,
		allowedHosts: ["matrix.dev.hexly.ai"],
		hmr: {
			overlay: false,
		},
	},
	plugins: [tailwindcss(), react(), liveEndpointPlugin(), cloudflare()],
	resolve: {
		alias: {
			"@": path.resolve(__dirname, "./src"),
		},
	},
}));
