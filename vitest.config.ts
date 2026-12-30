import path from "node:path";

import { storybookTest } from "@storybook/addon-vitest/vitest-plugin";
import react from "@vitejs/plugin-react";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";

const dirname = import.meta.dirname;

const sharedAlias = {
	"@": path.resolve(dirname, "./src"),
	"@shared": path.resolve(dirname, "./shared"),
	"virtual:markdown-bundle": path.resolve(dirname, "./vitest-mocks/virtual-markdown-bundle.ts"),
	"virtual:pwa-register": path.resolve(dirname, "./vitest-mocks/virtual-pwa-register.ts"),
};

export default defineConfig({
	resolve: { alias: sharedAlias },
	test: {
		coverage: {
			exclude: ["node_modules", "src/**/*.stories.{ts,tsx}", "src/**/*.test.{ts,tsx}"],
			include: ["src/**/*.{ts,tsx}"],
			provider: "v8",
			reporter: ["text", "json", "html"],
		},
		projects: [
			{
				plugins: [react()],
				resolve: { alias: sharedAlias },
				test: {
					environment: "happy-dom",
					exclude: ["node_modules", "dist", ".storybook"],
					globals: true,
					include: ["src/**/*.test.{ts,tsx}"],
					name: "unit",
					setupFiles: ["./vitest.setup.ts"],
					silent: true,
				},
			},
			{
				optimizeDeps: {
					include: [
						"aria-query",
						"lz-string",
						"pretty-format",
						"react-markdown",
						"recharts",
						"rehype-raw",
						"remark-gfm",
					],
				},
				plugins: [
					react(),
					storybookTest({ configDir: path.resolve(dirname, ".storybook") }),
				],
				resolve: { alias: sharedAlias },
				test: {
					browser: {
						enabled: true,
						headless: true,
						instances: [{ browser: "chromium" }],
						name: "chromium",
						provider: playwright(),
					},
					globals: true,
					name: "storybook",
					setupFiles: [path.resolve(dirname, ".storybook/vitest.setup.ts")],
				},
			},
		],
		reporters:
			process.env.CI || !process.stdout.isTTY || process.env.TERM === "dumb" ?
				["dot"]
			:	["default"],
		testTimeout: 60000,
	},
});
