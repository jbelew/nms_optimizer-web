import fs from "node:fs";
import path from "node:path";

import type { PreRenderedAsset, PreRenderedChunk } from "rolldown";
import type { PreviewServer, UserConfig, ViteDevServer } from "vite";
import babel from "@rolldown/plugin-babel";
import { sentryVitePlugin } from "@sentry/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import browserslist from "browserslist";
import { browserslistToTargets } from "lightningcss";
import { visualizer } from "rollup-plugin-visualizer";
import { defineConfig, loadEnv } from "vite";
import { VitePWA } from "vite-plugin-pwa";
import { splashScreen } from "vite-plugin-splash-screen";

import packageJson from "./package.json" with { type: "json" };
import { resolveModeEnv } from "./scripts/resolve-mode-env.mjs";
import { markdownBundlePlugin } from "./scripts/vite-plugin-markdown-bundle.mjs";
import { purgeRadixCss } from "./scripts/vite-plugin-purge-radix-css.mjs";

const dirname = import.meta.dirname;

const DEFAULT_SHORTCUT_ICONS = [
	{
		sizes: "192x192",
		src: "/assets/img/favicons/pwa-192x192.png",
		type: "image/png",
	},
];

/**
 * Registers a post-hook middleware that prevents Vite's `htmlFallbackMiddleware`
 * from serving `/index.html` (`200 OK`) for missing `/.well-known/*` or static
 * file requests with extensions (such as `/.well-known/ai-catalog.json` probed
 * by Lighthouse 13.5+).
 *
 * @remarks
 * Because the returned function runs as a Vite post-hook, it executes after
 * static/public asset serving (`sirv` / `serveStaticMiddleware`) and
 * `htmlFallbackMiddleware`, but immediately before `indexHtmlMiddleware`.
 * Restoring `req.url` to `req.originalUrl` causes `indexHtmlMiddleware` to skip
 * the request and delegate to Vite's `notFoundMiddleware` (`404 Not Found`),
 * matching production Cloudflare Pages routing in `functions/[[path]].js`.
 *
 * @param {PreviewServer | ViteDevServer} server - The Vite dev or preview server instance.
 * @returns {() => void} A post-hook callback that attaches the 404 guard middleware.
 */
function attachStaticAsset404Guard(server: PreviewServer | ViteDevServer): () => void {
	return () => {
		server.middlewares.use((req, _res, next) => {
			const originalUrl = req.originalUrl ?? req.url ?? "";
			const pathname = originalUrl.split("?")[0];
			const lastSegment = pathname.split("/").filter(Boolean).pop() ?? "";
			const isNonHtmlFileRequest =
				lastSegment.includes(".") && !lastSegment.endsWith(".html");

			if (
				req.url === "/index.html"
				&& (pathname.startsWith("/.well-known/") || isNonHtmlFileRequest)
			) {
				req.url = originalUrl;
			}

			next();
		});
	};
}

/**
 * Vite 8 / Rolldown Configuration
 *
 * Major Architecture Decisions:
 * 1. Unified Bundler: Uses Rolldown (Rust-based) for both dev and prod, ensuring consistency.
 * 2. Native Transpilation: Oxc is used for JS/TS transforms and minification for peak performance.
 * 3. Declarative Chunking: Replaced imperative `manualChunks` with `codeSplitting.groups` for
 *    stable, efficient vendor splitting.
 * 4. Target Strategy: 'baseline-widely-available' ensures modern features with safe fallbacks
 *    for a public web application.
 * 5. CSS Optimization: LightningCSS handles transforms and minification, synced with .browserslistrc.
 */
export default defineConfig(async ({ command: _command, mode }): Promise<UserConfig> => {
	// Sanitize process.env against Bun's .env.development auto-load and empty CI secrets,
	// then load the mode-specific env map via Vite's loadEnv.
	resolveModeEnv(mode, process.cwd());
	const env = loadEnv(mode, process.cwd(), "");

	// Load browserslist for LightningCSS targets to ensure CSS polyfilling matches JS support.
	const browserslistTargets = browserslist();

	// Use an environment variable for the app version, falling back to package.json
	let appVersion = process.env.VITE_APP_VERSION || env.VITE_APP_VERSION || packageJson.version;

	// Standardize: ensure the version always starts with 'v' to match tags and avoid analytics duplicates
	if (appVersion && !appVersion.startsWith("v")) {
		appVersion = `v${appVersion}`;
	}

	const buildDate = new Date().toISOString();

	const sentryEnabled = env.VITE_SENTRY_ENABLED === "true";
	const sentryDsn = process.env.VITE_SENTRY_DSN || env.VITE_SENTRY_DSN || "";
	const sentryEnv = process.env.VITE_SENTRY_ENV || env.VITE_SENTRY_ENV || "production";
	const sentryAuthToken = process.env.SENTRY_AUTH_TOKEN || env.SENTRY_AUTH_TOKEN;
	const isProductionSentryTarget =
		mode === "production" && sentryEnabled && sentryEnv === "production";
	const sentryUploadEnabled = isProductionSentryTarget && Boolean(sentryAuthToken);

	// Warn if Sentry token is missing in production to avoid silent missing sourcemaps
	if (isProductionSentryTarget && !sentryAuthToken && !process.env.CI) {
		console.warn("⚠️  SENTRY_AUTH_TOKEN is missing. Source maps will not be uploaded.");
	}

	return {
		build: {
			chunkSizeWarningLimit: 600,
			cssCodeSplit: true,
			cssMinify: "lightningcss",
			manifest: "build-manifest.json",
			modulePreload: {
				resolveDependencies: (filename: string, deps: string[]) => {
					// Restore aggressive preloading for all critical-path dependencies.
					// We only exclude truly heavy, asynchronous chunks like charts and markdown.
					// We also exclude CSS files to prevent double-loading issues when Vite
					// injects them separately into the HTML.
					return deps.filter(
						(dep: string) =>
							!dep.endsWith(".css")
							&& !dep.includes("vendor-telemetry")
							&& !dep.includes("vendor-charts")
							&& !dep.includes("vendor-markdown")
							&& !dep.includes("vendor-markdown-lib")
							&& !dep.includes("vendor-html-to-image"),
					);
				},
			},
			rolldownOptions: {
				onLog(level, log, defaultHandler) {
					if (log.code === "INEFFECTIVE_DYNAMIC_IMPORT") {
						defaultHandler("error", log);
					} else {
						defaultHandler(level, log);
					}
				},
				output: {
					assetFileNames: (assetInfo: PreRenderedAsset) =>
						assetInfo.name?.endsWith(".css") ?
							"build/[name]-[hash].css"
						:	"build/[name]-[hash].[ext]",
					chunkFileNames: (chunkInfo: PreRenderedChunk) => {
						// Preserve manual chunk names starting with 'vendor-', or containing 'index'/'entry'
						// for better preloading/debugging. Use generic 'chunk-' for all others
						// to avoid triggering ad-blockers (e.g. 'analytics' in filename).
						if (
							chunkInfo.name
							&& (chunkInfo.name.startsWith("vendor-")
								|| chunkInfo.name.includes("index")
								|| chunkInfo.name.includes("entry"))
						) {
							return "build/[name]-[hash].js";
						}

						return "build/chunk-[hash].js";
					},
					// Declarative code splitting via groups is the native Rolldown/Vite 8 way
					// to manage manual chunks with high performance.
					codeSplitting: {
						groups: [
							{
								// Dedicated chunk for html-to-image to keep it out of the entry path.
								name: "vendor-html-to-image",
								priority: 105,
								test: /[\\/]node_modules[\\/]html-to-image[\\/]/,
							},
							{
								// Dedicated chunk for virtual markdown bundle to keep it out of the entry path.
								name: "vendor-markdown",
								priority: 120,
								test: /virtual:markdown-bundle/,
							},
							{
								// Markdown rendering libraries
								name: "vendor-markdown-lib",
								priority: 115,
								test: /[\\/]node_modules[\\/](react-markdown|remark-gfm|rehype-raw|micromark|vfile|unified|unist|mdast|hast|decode-named-character-reference|character-entities|property-information|space-separated-tokens|comma-separated-tokens|web-namespaces|zwitch|html-void-elements)[\\/]/,
							},
							// Group all Sentry code into a single lazy chunk when enabled.
							// Name intentionally omits 'vendor-' so chunkFileNames emits a generic
							// 'build/chunk-[hash].js' filename that cannot be blocked by ad-blockers
							// or iOS content filters.
							...(sentryEnabled ?
								[
									{
										name: "error-boundary-lib",
										priority: 110,
										test: /[\\/]node_modules[\\/]@sentry[\\/]/,
									},
								]
							:	[]),
							{
								// Group lazy Core Web Vitals attribution package into a neutrally named chunk.
								// Anchored to node_modules with minSize: 0 so app-level analytics modules
								// are NOT captured here and the chunk is never merged into the eager entry bundle.
								// Name avoids 'analytics' or 'events' to reduce automatic blocking by privacy filters.
								minSize: 0,
								name: "vendor-telemetry",
								priority: 100,
								test: /[\\/]node_modules[\\/]web-vitals[\\/]/,
							},
							{
								// Core framework runtime — MUST be highest priority.
								name: "vendor-core",
								priority: 130,
								test: /[\\/]node_modules[\\/](react|react-dom|scheduler|react-is|use-sync-external-store)[\\/]/,
							},
							{
								// Routing logic
								name: "vendor-router",
								priority: 92,
								test: /[\\/]node_modules[\\/](react-router|react-router-dom|@remix-run\/router)[\\/]/,
							},
							{
								// State management and core utilities
								name: "vendor-state",
								priority: 90,
								test: /[\\/]node_modules[\\/](zustand|immer|clsx|tailwind-merge|tiny-invariant)[\\/]/,
							},
							{
								// Consolidate all application and component stylesheets (index.css + component .scss)
								// into a single `index` CSS bundle alongside `vendor-ui-themes-[hash].css`.
								// `minSize: 0` is required because Vite's css-post transform replaces CSS modules
								// with empty JS stubs (`code: ""`) during Rolldown chunking.
								minSize: 0,
								name: "index",
								priority: 85,
								test: /[\\/]src[\\/](?!assets[\\/]css[\\/]radix-colors[\\/]).*\.(?:css|scss)(?:\?.*)?$/,
							},
							{
								// Eager Radix Themes core & critical-path components + Radix color CSS.
								// Dialog-only Radix components are excluded so they split into lazy dialog chunks.
								name: "vendor-ui-themes",
								priority: 80,
								test: /[\\/]node_modules[\\/]@radix-ui\/themes[\\/](?!dist[\\/]esm[\\/]components[\\/](?:_internal[\\/]base-checkbox|badge|blockquote|card|checkbox|checkbox-group|data-list|kbd|segmented-control|text-area|text-field)(?:\.props)?\.js$)|[\\/]assets[\\/]css[\\/]radix-colors[\\/]/,
							},
							{
								name: "vendor-ui-utils",
								priority: 70,
								test: /[\\/]node_modules[\\/](@radix-ui\/(?!react-checkbox|react-toggle-group|react-roving-focus)|@floating-ui\/|aria-hidden|react-remove-scroll|focus-lock)/,
							},
							{
								name: "vendor-i18n",
								priority: 60,
								test: /[\\/]node_modules[\\/](i18next|react-i18next|@formatjs|intl-messageformat)/,
							},
							{
								// Stable name for charts to enable its exclusion from eager preloading via modulePreload.
								name: "vendor-charts",
								priority: 50,
								test: /[\\/]node_modules[\\/](recharts|d3-|d3$|victory-vendor|@reduxjs\/toolkit|react-redux)/,
							},
						],
						// Merge shared modules smaller than 12KB into their dependents to reduce
						// request overhead, while allowing larger shared pieces to remain split.
						minSize: 12000,
					},
					entryFileNames: "build/entry-[hash].js",
					minify: {
						compress: {
							dropConsole: true,
							dropDebugger: true,
						},
					},
				},
			},
			sourcemap: sentryUploadEnabled ? "hidden" : false,

			// 'baseline-widely-available' targeting (Chrome 111, Firefox 114, Safari 16.4)
			// ensures optimal performance for a public tool without excessive polyfilling.
			target: "baseline-widely-available",
		},

		css: {
			lightningcss: {
				targets: browserslistToTargets(browserslistTargets),
			},
			transformer: "lightningcss",
		},
		define: {
			__APP_VERSION__: JSON.stringify(appVersion),
			__BUILD_DATE__: JSON.stringify(buildDate),
			__SENTRY_DEBUG__: false,
			__SENTRY_TRACING__: false,
			"import.meta.env.VITE_SENTRY_DSN": JSON.stringify(sentryDsn),
			"import.meta.env.VITE_SENTRY_ENABLED": JSON.stringify(env.VITE_SENTRY_ENABLED),
			"import.meta.env.VITE_SENTRY_ENV": JSON.stringify(sentryEnv),
		},
		optimizeDeps: {
			include: ["react", "react-dom"],
		},
		oxc: {
			jsx: {
				importSource: "react",
				runtime: "automatic",
			},
		},
		plugins: [
			{
				configurePreviewServer: attachStaticAsset404Guard,
				configureServer: attachStaticAsset404Guard,
				name: "static-asset-404-guard",
			},
			markdownBundlePlugin(),
			...(!process.env.STORYBOOK_BUILD ?
				[
					{
						name: "generate-version-json",
						writeBundle() {
							const versionInfo = {
								buildDate: buildDate,
								version: appVersion,
							};
							fs.writeFileSync(
								path.resolve(dirname, "dist/version.json"),
								JSON.stringify(versionInfo, null, 2),
							);
						},
					},
				]
			:	[]),
			react(),
			// React Compiler support via Babel (Rolldown native plugin)
			babel({
				exclude: /node_modules/,
				include: /\.[jt]sx?$/,
				presets: [reactCompilerPreset()],
			}),
			tailwindcss(),
			// Sentry is positioned after transforms to ensure it captures all generated sourcemaps.
			...(!process.env.STORYBOOK_BUILD && sentryUploadEnabled ?
				[
					sentryVitePlugin({
						authToken: sentryAuthToken,
						org: process.env.SENTRY_ORG || env.SENTRY_ORG || "personal-4gm",
						project:
							process.env.SENTRY_PROJECT || env.SENTRY_PROJECT || "nms-optimizer-web",
						release: {
							name: appVersion,
						},
						sourcemaps: {
							filesToDeleteAfterUpload: ["./dist/**/*.map"],
						},
						telemetry: false,
					}),
				]
			:	[]),
			splashScreen({
				loaderBg: "#00A2C7",
				loaderType: "dots",
				logoSrc: "assets/svg/loader.svg",
				splashBg: "#000000",
			}),
			// Purge unused Radix Themes component CSS to reduce TBT from style recalculation.
			// Must run in production builds only (the plugin uses generateBundle hook).
			purgeRadixCss(),
			...((
				!process.env.STORYBOOK_BUILD
				&& (process.env.ANALYZE === "true" || process.env.VITE_ANALYZE === "true")
			) ?
				[
					visualizer({
						brotliSize: true,
						filename: "bundle/stats.html",
						gzipSize: true,
						open: false,
					}),
					visualizer({
						brotliSize: true,
						filename: "bundle/stats.json",
						gzipSize: true,
						open: false,
						template: "raw-data",
					}),
				]
			:	[]),
			...(!process.env.STORYBOOK_BUILD ?
				[
					VitePWA({
						includeAssets: ["robots.txt"],
						includeManifestIcons: false,
						integration: {
							closeBundleOrder: "pre",
						},
						manifest: {
							background_color: "#274860",
							categories: ["utilities", "games", "entertainment"],
							description:
								"Find the best No Man's Sky technology layouts for your Starship, Corvette, Multitool, Exosuit, and Exocraft. Optimize adjacency bonuses and supercharged slots for peak performance.",
							dir: "ltr",
							display: "standalone",
							display_override: [
								"window-controls-overlay",
								"standalone",
								"minimal-ui",
							],
							file_handlers: [
								{
									accept: {
										"application/x-nms": [".nms"],
									},
									action: "/",
								},
							],
							icons: [
								{
									sizes: "192x192",
									src: "/assets/img/favicons/pwa-192x192.png",
									type: "image/png",
								},
								{
									sizes: "512x512",
									src: "/assets/img/favicons/pwa-512x512.png",
									type: "image/png",
								},
								{
									purpose: "maskable",
									sizes: "512x512",
									src: "/assets/img/favicons/pwa-maskable-512x512.png",
									type: "image/png",
								},
							],
							id: "/",
							lang: "en",
							name: "No Man's Sky Technology Layout Optimizer",
							orientation: "any",
							prefer_related_applications: false,
							scope: "/",
							screenshots: [
								{
									form_factor: "wide",
									label: "Main application view showing the technology grid on desktop.",
									sizes: "1280x880",
									src: "/assets/img/screenshots/screenshot_desktop.webp",
									type: "image/webp",
								},
								{
									form_factor: "narrow",
									label: "Main application view on tablet.",
									sizes: "800x1280",
									src: "/assets/img/screenshots/screenshot_tablet.webp",
									type: "image/webp",
								},
								{
									form_factor: "narrow",
									label: "Main application view on mobile.",
									sizes: "375x600",
									src: "/assets/img/screenshots/screenshot_mobile.webp",
									type: "image/webp",
								},
							],
							short_name: "NMS Optimizer",
							shortcuts: [
								{
									description:
										"Learn how to use the grid, manage supercharged slots, and understand module ranking",
									icons: DEFAULT_SHORTCUT_ICONS,
									name: "How to Optimize Your Tech Layout",
									short_name: "Instructions",
									url: "/instructions/",
								},
								{
									description:
										"Stay updated with the latest NMS Optimizer features and updates",
									icons: DEFAULT_SHORTCUT_ICONS,
									name: "Latest Features and Updates",
									short_name: "Changelog",
									url: "/changelog/",
								},
								{
									description:
										"Explore the current No Man's Sky build meta and community stats",
									icons: DEFAULT_SHORTCUT_ICONS,
									name: "Community Meta & Tech Stats",
									short_name: "Stats",
									url: "/userstats/",
								},
								{
									description:
										"Discover how NMS Optimizer calculates the absolute best module placements",
									icons: DEFAULT_SHORTCUT_ICONS,
									name: "About the Optimization Algorithms",
									short_name: "About",
									url: "/about/",
								},
							],
							start_url: "/",
							theme_color: "#003848",
						},
						manifestFilename: "manifest.json",
						registerType: "prompt",
						workbox: {
							cleanupOutdatedCaches: true,
							clientsClaim: true,
							dontCacheBustURLsMatching: /\/build\/.*\.(js|css|woff2?)$/,
							globIgnores: [
								"build/**",
								"**/*.js",
								"**/*.css",
								"maintenance.html",
								"404.html",
								"500.html",
								"index.html",
								"assets/img/screenshots/**",
								"assets/img/manifest/**",
							],
							globPatterns: ["**/*.{ico,png,svg,woff2}"],
							maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
							navigateFallback: undefined,
							navigationPreload: true,
							runtimeCaching: [
								{
									handler: "NetworkOnly",
									options: {
										fetchOptions: { cache: "reload" },
									},
									// TTFB optimization: match navigation requests immediately
									// with NetworkOnly so Workbox skips evaluating all other
									// rules. Combined with navigationPreload, the browser starts
									// the network fetch in parallel with SW boot, eliminating
									// the SW startup penalty from TTFB entirely.
									//
									// `cache: "reload"` forces the underlying fetch to bypass the
									// browser HTTP cache. Without this, a stale `/performance/` (or
									// any SPA-fallback shell) cached during a prior `no-cache`-only
									// header era can be served via 304 revalidation and ship users
									// HTML that references chunks that no longer exist.
									urlPattern: ({ request }) => request.mode === "navigate",
								},
								{
									handler: "NetworkOnly",
									urlPattern: /\/version\.json$/,
								},
								{
									handler: "CacheFirst",
									options: {
										cacheableResponse: {
											statuses: [0, 200],
										},
										cacheName: "images-cache",
										expiration: {
											maxAgeSeconds: 31536000,
											maxEntries: 1000,
										},
										plugins: [
											{
												cacheKeyWillBeUsed: async ({ request }) => {
													const url = new URL(request.url);
													url.search = "";

													return new Request(url.toString(), {
														method: request.method,
													});
												},
											},
										],
									},
									urlPattern: ({ request }) => request.destination === "image",
								},
								{
									handler: "CacheFirst",
									options: {
										cacheName: "fonts-cache",
										expiration: {
											maxAgeSeconds: 31536000,
											maxEntries: 30,
										},
										plugins: [
											{
												cacheKeyWillBeUsed: async ({ request }) => {
													const url = new URL(request.url);
													url.search = "";

													return new Request(url.toString(), {
														method: request.method,
													});
												},
											},
										],
									},
									urlPattern: ({ request }) => request.destination === "font",
								},
								{
									handler: "StaleWhileRevalidate",
									options: {
										cacheName: "translations-cache",
										expiration: {
											maxAgeSeconds: 86400,
											maxEntries: 20,
										},
									},
									urlPattern: /\/assets\/locales\/.*\/translation\.json$/,
								},
								{
									handler: "StaleWhileRevalidate",
									method: "GET",
									options: {
										cacheableResponse: {
											statuses: [0, 200],
										},
										cacheName: "api-catalog-cache",
										expiration: {
											maxAgeSeconds: 60 * 60 * 24, // 1 day
											maxEntries: 50,
										},
									},
									urlPattern:
										/^https:\/\/api\.nms-optimizer\.app\/(?:platforms(?:[/?#].*)?|tech_tree\/.*)$/,
								},
								{
									handler: "NetworkFirst",
									method: "GET",
									options: {
										cacheableResponse: {
											statuses: [0, 200],
										},
										cacheName: "api-cache",
										expiration: {
											maxAgeSeconds: 60 * 60 * 24, // 1 day
											maxEntries: 50,
										},
										networkTimeoutSeconds: 3,
									},
									urlPattern: /^https:\/\/api\.nms-optimizer\.app\/.*$/,
								},
								{
									handler: "NetworkOnly",
									method: "POST",
									options: {
										plugins: [
											{
												handlerDidError: async () =>
													new Response(null, {
														status: 204,
														statusText: "No Content",
													}),
											},
										],
									},
									urlPattern: /^https:\/\/api\.nms-optimizer\.app\/api\/events$/,
								},
								{
									handler: "NetworkFirst",
									options: {
										cacheName: "google-analytics-cache",
										expiration: {
											maxAgeSeconds: 86400,
											maxEntries: 50,
										},
										networkTimeoutSeconds: 3,
										plugins: [
											{
												handlerDidError: async () =>
													new Response(null, {
														status: 204,
														statusText: "No Content",
													}),
											},
										],
									},
									urlPattern: /^https:\/\/www\.googletagmanager\.com\//,
								},
								{
									handler: "NetworkOnly",
									options: {
										plugins: [
											{
												handlerDidError: async () =>
													new Response(null, {
														status: 204,
														statusText: "No Content",
													}),
											},
										],
									},
									urlPattern: /^https:\/\/www\.google-analytics\.com\//,
								},
							],
							skipWaiting: false,
						},
					}),
					{
						closeBundle: {
							handler() {
								const swPath = path.resolve(dirname, "dist/sw.js");

								try {
									const fd = fs.openSync(
										swPath,
										fs.constants.O_WRONLY | fs.constants.O_APPEND,
									);

									try {
										fs.writeFileSync(
											fd,
											`\n// Release: ${appVersion} (${buildDate})\n`,
											"utf8",
										);
									} finally {
										fs.closeSync(fd);
									}
								} catch (error) {
									if (
										!(error instanceof Error)
										|| !("code" in error)
										|| error.code !== "ENOENT"
									) {
										throw error;
									}
								}
							},
							order: "post",
							sequential: true,
						},
						name: "stamp-sw-release",
					},
				]
			:	[]),
		],
		preview: { host: "0.0.0.0", port: 4173 },
		resolve: {
			alias: {
				"@": path.resolve(dirname, "./src"),
				"@shared": path.resolve(dirname, "./shared"),
				react: path.resolve(dirname, "node_modules/react"),
				"react-dom": path.resolve(dirname, "node_modules/react-dom"),
				...(!sentryEnabled ?
					{
						"@sentry/react": path.resolve(dirname, "src/utils/system/sentryMock.ts"),
					}
				:	{}),
			},
			dedupe: ["react", "react-dom"],
			tsconfigPaths: true,
		},
		server: {
			forwardConsole: true,
			headers: {
				"Document-Policy": "js-profiling",
			},

			host: true,
		},
	};
});
