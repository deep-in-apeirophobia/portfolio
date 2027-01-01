import { pathToFileURL } from "node:url";
import { defineConfig } from "@playwright/test";

const PORT = 3111;
const baseURL = `http://localhost:${PORT}`;

// The browser smoke test: `pnpm test:smoke`. It builds the site and runs the standalone
// server laid out as the Dockerfile does, both cut off from the network by e2e/offline.mjs.
export default defineConfig({
	testDir: "e2e",
	forbidOnly: !!process.env.CI,
	reporter: "list",
	// The loading screen gives up waiting after 5 seconds by itself. Leave room for that on a slow runner.
	expect: { timeout: 15_000 },
	timeout: 60_000,
	use: {
		baseURL,
		browserName: "chromium",
		// Big enough for the projects section to use its pinned layout.
		viewport: { width: 1440, height: 900 },
	},
	webServer: {
		command: [
			"next build",
			"cp -r .next/static .next/standalone/.next/",
			"cp -r public .next/standalone/",
			"node .next/standalone/server.js",
		].join(" && "),
		url: `${baseURL}/about`,
		timeout: 5 * 60_000,
		stdout: "pipe",
		env: {
			NODE_ENV: "production",
			PORT: String(PORT),
			HOSTNAME: "localhost",
			NODE_OPTIONS: `--import=${pathToFileURL("e2e/offline.mjs")}`,
			NEXT_TELEMETRY_DISABLED: "1",
			// Empty rather than absent, so a local .env file can't fill them in.
			NEXT_PUBLIC_POSTHOG_KEY: "",
			SENTRY_AUTH_TOKEN: "",
		},
	},
});
