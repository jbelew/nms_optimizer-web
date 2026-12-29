import { describe, expect, it } from "bun:test";

import {
	assertLoopbackBindAvailable,
	createCleanLighthouseEnv,
	extractLighthouseMetrics,
	formatComparisonMarkdown,
	hasPerfRelevantChanges,
	isBaselineFresh,
	isPerfRelevantPath,
	summarizeBundle,
} from "./performance-check.mjs";

describe("performance-check.mjs", () => {
	describe("createCleanLighthouseEnv", () => {
		it("strips Windows LOCALAPPDATA and APPDATA and forces /tmp paths", () => {
			const dirtyEnv = {
				APPDATA: "C:\\Users\\John Belew\\AppData\\Roaming",
				LOCALAPPDATA: "C:\\Users\\John Belew\\AppData\\Local",
				PATH: "/usr/bin",
			};

			const cleaned = createCleanLighthouseEnv(dirtyEnv);

			expect(cleaned.LOCALAPPDATA).toBeUndefined();
			expect(cleaned.APPDATA).toBeUndefined();
			expect(cleaned.TMPDIR).toBe("/tmp");
			expect(cleaned.TEMP).toBe("/tmp");
			expect(cleaned.TMP).toBe("/tmp");
			expect(cleaned.CHROME_PATH).toBe("/usr/bin/google-chrome");
		});
	});

	describe("summarizeBundle", () => {
		it("aggregates critical JS, lazy JS, and stylesheet sizes accurately", () => {
			const summary = summarizeBundle([
				{ isCritical: true, name: "vendor-core-abc.js", size: 216.0, type: "JS" },
				{ isCritical: true, name: "entry-xyz.js", size: 132.3, type: "JS" },
				{ isCritical: false, name: "vendor-charts-123.js", size: 1024.0, type: "JS" },
				{ isCritical: true, name: "index-css.css", size: 51.1, type: "CSS" },
				{ isCritical: false, name: "vendor-ui-themes-css.css", size: 231.4, type: "CSS" },
			]);

			expect(summary.criticalTotalKb).toBeCloseTo(348.3, 1);
			expect(summary.entryKb).toBeCloseTo(132.3, 1);
			expect(summary.vendorCoreKb).toBeCloseTo(216.0, 1);
			expect(summary.lazyTotalKb).toBeCloseTo(1024.0, 1);
			expect(summary.totalJsKb).toBeCloseTo(1372.3, 1);
			expect(summary.indexCssKb).toBeCloseTo(51.1, 1);
			expect(summary.vendorUiThemesCssKb).toBeCloseTo(231.4, 1);
		});
	});

	describe("extractLighthouseMetrics", () => {
		it("normalizes non-breaking spaces and extracts core web vitals", () => {
			const metrics = extractLighthouseMetrics({
				audits: {
					"cumulative-layout-shift": { displayValue: "0", numericValue: 0 },
					"first-contentful-paint": { displayValue: "0.7\u00a0s", numericValue: 700 },
					"largest-contentful-paint": { displayValue: "1.0\u00a0s", numericValue: 1000 },
					"speed-index": { displayValue: "1.1\u00a0s", numericValue: 1100 },
					"total-blocking-time": { displayValue: "40\u00a0ms", numericValue: 40 },
					"total-byte-weight": {
						displayValue: "Total size was 535\u00a0KiB",
						numericValue: 535 * 1024,
					},
				},
				categories: {
					performance: { score: 0.98 },
				},
			});

			expect(metrics).toEqual({
				clsDisplay: "0",
				clsValue: 0,
				fcpDisplay: "0.7 s",
				fcpMs: 700,
				lcpDisplay: "1.0 s",
				lcpMs: 1000,
				score: 98,
				siDisplay: "1.1 s",
				siMs: 1100,
				tbtDisplay: "40 ms",
				tbtMs: 40,
				totalBytes: 547840,
				totalBytesDisplay: "535 KiB",
			});
		});
	});

	describe("formatComparisonMarkdown", () => {
		it("renders Before vs. After bundle and Lighthouse tables with deltas", () => {
			const before = {
				bundle: {
					criticalTotalKb: 349.9,
					entryKb: 133.9,
					indexCssKb: 51.2,
					lazyTotalKb: 1638.4,
					totalJsKb: 1988.3,
					vendorCoreKb: 216.0,
					vendorUiThemesCssKb: 231.4,
				},
				commitSha: "523833a2",
				lighthouse: {
					desktop: {
						clsDisplay: "0",
						clsValue: 0,
						fcpDisplay: "0.7 s",
						fcpMs: 700,
						lcpDisplay: "1.0 s",
						lcpMs: 1000,
						score: 98,
						siDisplay: "1.0 s",
						siMs: 1000,
						tbtDisplay: "40 ms",
						tbtMs: 40,
						totalBytes: 535 * 1024,
						totalBytesDisplay: "535 KiB",
					},
				},
			};

			const after = {
				bundle: {
					criticalTotalKb: 348.3,
					entryKb: 132.3,
					indexCssKb: 51.1,
					lazyTotalKb: 1638.4,
					totalJsKb: 1986.7,
					vendorCoreKb: 216.0,
					vendorUiThemesCssKb: 231.4,
				},
				commitSha: "e164c82b",
				lighthouse: {
					desktop: {
						clsDisplay: "0",
						clsValue: 0,
						fcpDisplay: "0.7 s",
						fcpMs: 700,
						lcpDisplay: "1.0 s",
						lcpMs: 1000,
						score: 98,
						siDisplay: "1.0 s",
						siMs: 1000,
						tbtDisplay: "40 ms",
						tbtMs: 40,
						totalBytes: 534 * 1024,
						totalBytesDisplay: "534 KiB",
					},
				},
			};

			const md = formatComparisonMarkdown(before, after);

			expect(md).toContain(
				"| Metric / Chunk | Before (`523833a2`) | After (`e164c82b`) | Delta |",
			);
			expect(md).toContain(
				"| **Critical Path Total** | `349.9 KB` | `348.3 KB` | **-1.6 KB (-0.46%)** |",
			);
			expect(md).toContain(
				"| `entry-*.js` | `133.9 KB` | `132.3 KB` | **-1.6 KB (-1.19%)** |",
			);
			expect(md).toContain("#### Desktop (`--preset=desktop`)");
			expect(md).toContain(
				"| **Total Transfer Size** | `535 KiB` | `534 KiB` | **-1 KiB** |",
			);
		});
	});

	describe("isPerfRelevantPath & hasPerfRelevantChanges", () => {
		it("marks client runtime, shared config, public assets, and SSG build scripts as perf-relevant", () => {
			expect(isPerfRelevantPath("src/components/GridTable/GridTable.tsx")).toBe(true);
			expect(isPerfRelevantPath("shared/page-metadata.js")).toBe(true);
			expect(isPerfRelevantPath("public/assets/locales/en/about.md")).toBe(true);
			expect(isPerfRelevantPath("index.html")).toBe(true);
			expect(isPerfRelevantPath("vite.config.ts")).toBe(true);
			expect(isPerfRelevantPath("package.json")).toBe(true);
			expect(isPerfRelevantPath("scripts/generate-ssg.mjs")).toBe(true);
		});

		it("skips ops scripts, test files, docs, agent steering, and CI workflows", () => {
			expect(isPerfRelevantPath("scripts/provision-cloudflare-zone.mjs")).toBe(false);
			expect(isPerfRelevantPath("scripts/verify-deployment.test.mjs")).toBe(false);
			expect(isPerfRelevantPath("src/store/grid/gridPersistence.test.ts")).toBe(false);
			expect(isPerfRelevantPath("src/components/Button/Button.stories.tsx")).toBe(false);
			expect(isPerfRelevantPath("docs/adr/0004-agent-markdown-content-negotiation.md")).toBe(
				false,
			);
			expect(isPerfRelevantPath(".agents/skills/pr/SKILL.md")).toBe(false);
			expect(isPerfRelevantPath("AGENTS.md")).toBe(false);

			expect(
				hasPerfRelevantChanges([
					"scripts/provision-cloudflare-zone.mjs",
					"scripts/verify-deployment.mjs",
					"docs/adr/0004-agent-markdown-content-negotiation.md",
				]),
			).toBe(false);

			expect(
				hasPerfRelevantChanges([
					"docs/agents/architecture.md",
					"src/store/grid/gridPersistence.ts",
				]),
			).toBe(true);

			expect(hasPerfRelevantChanges([])).toBe(false);
		});
	});

	describe("isBaselineFresh", () => {
		it("accepts baselines matching HEAD (uncommitted work) or HEAD~1 (single/amended commit)", () => {
			const mainContext = {
				currentBranch: "main",
				headSha: "9360b84f",
				mergeBaseSha: "f7f360de",
				parentSha: "f7f360de",
			};

			expect(isBaselineFresh("9360b84f", mainContext)).toBe(true);
			expect(isBaselineFresh("f7f360de", mainContext)).toBe(true);
		});

		it("rejects stale baselines from older sessions on main", () => {
			const mainContext = {
				currentBranch: "main",
				headSha: "9360b84f",
				mergeBaseSha: "f7f360de",
				parentSha: "f7f360de",
			};

			expect(isBaselineFresh("ddd87175", mainContext)).toBe(false);
			expect(isBaselineFresh(undefined, mainContext)).toBe(false);
		});

		it("accepts origin/main merge-base baselines on multi-commit feature branches", () => {
			const branchContext = {
				currentBranch: "feat/grid-refactor",
				headSha: "cccc3333",
				mergeBaseSha: "aaaa1111",
				parentSha: "bbbb2222",
			};

			expect(isBaselineFresh("aaaa1111", branchContext)).toBe(true);
			expect(isBaselineFresh("dddd0000", branchContext)).toBe(false);
			expect(isBaselineFresh("dddd0000", branchContext, { forceUse: true })).toBe(true);
			expect(isBaselineFresh(undefined, branchContext, { forceUse: true })).toBe(false);
		});
	});

	describe("assertLoopbackBindAvailable", () => {
		it("resolves when the temporary server listens, accepts a loopback connect, and closes cleanly", async () => {
			let closed = false;
			let destroyed = false;
			const createServer = () => ({
				address: () => ({ port: 54321 }),
				close: (cb) => {
					closed = true;
					cb();
				},
				listen: (_port, _host, cb) => {
					cb();
				},
				once: () => {},
			});
			const connect = () => ({
				destroy: () => {
					destroyed = true;
				},
				once: (event, handler) => {
					if (event === "connect") {
						handler();
					}
				},
			});

			await expect(
				assertLoopbackBindAvailable({ connect, createServer }),
			).resolves.toBeUndefined();
			expect(destroyed).toBe(true);
			expect(closed).toBe(true);
		});

		it("rejects with an actionable message when loopback binding fails", async () => {
			const createServer = () => {
				let errorHandler;

				return {
					address: () => null,
					close: (cb) => cb(),
					listen: () => {
						const err = new Error("listen EPERM");
						err.code = "EPERM";
						errorHandler?.(err);
					},
					once: (event, handler) => {
						if (event === "error") {
							errorHandler = handler;
						}
					},
				};
			};

			await expect(assertLoopbackBindAvailable({ createServer })).rejects.toThrow(
				"Loopback networking on 127.0.0.1 is unavailable (EPERM). Run outside the sandbox or pass --bundle-only.",
			);
		});

		it("rejects with an actionable message and closes the server when loopback connect fails", async () => {
			let closed = false;
			let destroyed = false;
			const createServer = () => ({
				address: () => ({ port: 54321 }),
				close: (cb) => {
					closed = true;
					cb();
				},
				listen: (_port, _host, cb) => {
					cb();
				},
				once: () => {},
			});
			const connect = () => ({
				destroy: () => {
					destroyed = true;
				},
				once: (event, handler) => {
					if (event === "error") {
						const err = new Error("connect ECONNREFUSED");
						err.code = "ECONNREFUSED";
						handler(err);
					}
				},
			});

			await expect(assertLoopbackBindAvailable({ connect, createServer })).rejects.toThrow(
				"Loopback networking on 127.0.0.1 is unavailable (ECONNREFUSED). Run outside the sandbox or pass --bundle-only.",
			);
			expect(destroyed).toBe(true);
			expect(closed).toBe(true);
		});
	});
});
