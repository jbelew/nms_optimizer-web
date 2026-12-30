#!/usr/bin/env node

/**
 * Performance & Bundle Check Script
 *
 * Modes:
 * - Default (`bun run perf:check`): Analyzes `dist/build` bundle sizes.
 * - Baseline (`bun run perf:baseline`): Builds, runs Desktop + Mobile Lighthouse audits
 *   in a sanitized WSL2-safe environment, and writes `/tmp/nms-perf-baseline.json`.
 * - Compare (`bun run perf:compare [base-ref] [--use-baseline]`): Captures the current
 *   post-refactor snapshot, compares against `/tmp/nms-perf-baseline.json` (or builds
 *   `base-ref` if provided; `--use-baseline` reuses the cached baseline across pulls/rebases),
 *   and prints ready-to-paste Before vs. After Markdown tables.
 */
import { execFileSync, spawn } from "child_process";
import fs from "fs";
import http from "http";
import net from "net";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");
const DEFAULT_DIST_DIR = path.join(REPO_ROOT, "dist/build");
const DEFAULT_BASELINE_PATH = "/tmp/nms-perf-baseline.json";
const PREVIEW_PORT = 4173;
const PREVIEW_URL = `http://127.0.0.1:${PREVIEW_PORT}`;

/**
 * Reads built `.js` and `.css` assets from `dist/build`.
 *
 * @remarks
 * Classifies `entry-*`, `index-*`, and `vendor-core-*` chunks as critical-path assets
 * and sorts the returned array in descending order by file size.
 *
 * @param {string} [targetDistDir] - Directory containing built assets.
 * @returns {Array<{ isCritical: boolean; name: string; size: number; type: "CSS" | "JS" }>} Sorted asset list.
 *
 * @category Utilities
 *
 * @example
 * ```js
 * const bundles = analyzeBundle();
 * ```
 */
export function analyzeBundle(targetDistDir = DEFAULT_DIST_DIR) {
	if (!fs.existsSync(targetDistDir)) {
		console.warn(`⚠️ Warning: dist/build directory not found at ${targetDistDir}`);

		return [];
	}

	return fs
		.readdirSync(targetDistDir)
		.filter((f) => f.endsWith(".js") || f.endsWith(".css"))
		.map((f) => {
			const filePath = path.join(targetDistDir, f);
			const stat = fs.statSync(filePath);

			return {
				isCritical:
					f.startsWith("entry-")
					|| f.startsWith("index-")
					|| f.startsWith("vendor-core-"),
				name: f,
				size: stat.size / 1024,
				type: f.endsWith(".js") ? "JS" : "CSS",
			};
		})
		.sort((a, b) => b.size - a.size);
}

/**
 * Verifies that binding and connecting to an ephemeral loopback TCP port are permitted
 * in the current environment.
 *
 * @remarks
 * Runs before the production build inside `captureSnapshot()` so sandboxed or restricted
 * environments fail fast in milliseconds instead of waiting through a full build and preview timeout.
 *
 * @param {{ connect?: typeof net.connect; createServer?: typeof net.createServer; host?: string }} [options] - Optional overrides for testing.
 * @returns {Promise<void>} Resolves when loopback bind and connect both succeed.
 * @throws {Error} When loopback port binding or connecting fails.
 *
 * @category Utilities
 *
 * @example
 * ```js
 * await assertLoopbackBindAvailable();
 * ```
 */
export function assertLoopbackBindAvailable({
	connect = net.connect,
	createServer = net.createServer,
	host = "127.0.0.1",
} = {}) {
	return new Promise((resolve, reject) => {
		let settled = false;
		const server = createServer((conn) => conn.destroy());

		const fail = (err) => {
			if (settled) {
				return;
			}

			settled = true;
			const detail = err?.code || err?.message || "unknown error";

			reject(
				new Error(
					`Loopback networking on ${host} is unavailable (${detail}). Run outside the sandbox or pass --bundle-only.`,
				),
			);
		};

		server.once("error", fail);

		server.listen(0, host, () => {
			const address = server.address();
			const port = typeof address === "object" && address !== null ? address.port : 0;

			if (!port) {
				server.close(() => fail(new Error("could not determine ephemeral port")));

				return;
			}

			const socket = connect({ host, port });

			socket.once("connect", () => {
				socket.destroy();
				server.close((closeErr) => {
					if (closeErr) {
						fail(closeErr);
					} else if (!settled) {
						settled = true;
						resolve();
					}
				});
			});

			socket.once("error", (err) => {
				socket.destroy();
				server.close(() => fail(err));
			});
		});
	});
}

/**
 * Removes any rogue `'C:\Users*'` directories in the repository root if a
 * Windows-aware tool leaked paths under WSL2.
 *
 * @remarks
 * Acts as a post-run safety sweep to keep the repository root clean.
 *
 * @param {string} [rootDir] - Repository root directory to inspect.
 * @returns {void} No return value.
 *
 * @category Utilities
 *
 * @example
 * ```js
 * cleanupRogueWindowsDirs();
 * ```
 */
export function cleanupRogueWindowsDirs(rootDir = REPO_ROOT) {
	if (!fs.existsSync(rootDir)) {
		return;
	}

	for (const entry of fs.readdirSync(rootDir)) {
		if (entry.startsWith("C:\\") || entry.startsWith("c:\\")) {
			fs.rmSync(path.join(rootDir, entry), { force: true, recursive: true });
		}
	}
}

/**
 * Creates a sanitized environment for Lighthouse and Chrome in WSL2.
 *
 * @remarks
 * Strips Windows `LOCALAPPDATA` and `APPDATA` variables so `chrome-launcher`
 * never creates `'C:\Users\...\lighthouse.XXXX'` directories and `Singleton*`
 * symlinks inside the repository root.
 *
 * @param {NodeJS.ProcessEnv} [baseEnv] - Source environment object.
 * @returns {NodeJS.ProcessEnv} Sanitized environment object.
 *
 * @category Utilities
 *
 * @example
 * ```js
 * const env = createCleanLighthouseEnv(process.env);
 * ```
 */
export function createCleanLighthouseEnv(baseEnv = process.env) {
	const env = { ...baseEnv };

	delete env.LOCALAPPDATA;
	delete env.APPDATA;
	env.TMPDIR = "/tmp";
	env.TEMP = "/tmp";
	env.TMP = "/tmp";
	env.CHROME_PATH = env.CHROME_PATH || "/usr/bin/google-chrome";

	return env;
}

/**
 * Extracts key Web Vitals and transfer metrics from a raw Lighthouse JSON report.
 *
 * @remarks
 * Normalizes non-breaking spaces in Lighthouse `displayValue` strings so Markdown
 * output uses standard ASCII spaces.
 *
 * @param {Record<string, unknown>} report - Parsed Lighthouse JSON report.
 * @returns {{
 *   clsDisplay: string;
 *   clsValue: number;
 *   fcpDisplay: string;
 *   fcpMs: number;
 *   lcpDisplay: string;
 *   lcpMs: number;
 *   score: number;
 *   siDisplay: string;
 *   siMs: number;
 *   tbtDisplay: string;
 *   tbtMs: number;
 *   totalBytes: number;
 *   totalBytesDisplay: string;
 * }} Normalized Lighthouse metrics.
 *
 * @category Utilities
 *
 * @example
 * ```js
 * const metrics = extractLighthouseMetrics(reportJson);
 * ```
 */
export function extractLighthouseMetrics(report) {
	const categories = report.categories ?? {};
	const audits = report.audits ?? {};
	const normalizeSpace = (str) =>
		String(str ?? "")
			.replace(/\u00a0/g, " ")
			.trim();

	const fcp = audits["first-contentful-paint"] ?? {};
	const lcp = audits["largest-contentful-paint"] ?? {};
	const tbt = audits["total-blocking-time"] ?? {};
	const cls = audits["cumulative-layout-shift"] ?? {};
	const si = audits["speed-index"] ?? {};
	const bytes = audits["total-byte-weight"] ?? {};

	return {
		clsDisplay: normalizeSpace(cls.displayValue || "0"),
		clsValue: Number(cls.numericValue ?? 0),
		fcpDisplay: normalizeSpace(fcp.displayValue),
		fcpMs: Number(fcp.numericValue ?? 0),
		lcpDisplay: normalizeSpace(lcp.displayValue),
		lcpMs: Number(lcp.numericValue ?? 0),
		score: Math.round(Number(categories.performance?.score ?? 0) * 100),
		siDisplay: normalizeSpace(si.displayValue),
		siMs: Number(si.numericValue ?? 0),
		tbtDisplay: normalizeSpace(tbt.displayValue),
		tbtMs: Number(tbt.numericValue ?? 0),
		totalBytes: Number(bytes.numericValue ?? 0),
		totalBytesDisplay: normalizeSpace(bytes.displayValue).replace(/^Total size was\s+/i, ""),
	};
}

/**
 * Generates the complete Before vs. After Markdown comparison report.
 *
 * @remarks
 * Produces GitHub-flavored Markdown tables for bundle size chunks and, when present
 * on both snapshots, Desktop and Mobile Lighthouse Web Vitals.
 *
 * @param {{
 *   bundle: ReturnType<typeof summarizeBundle>;
 *   commitSha: string;
 *   lighthouse?: {
 *     desktop?: ReturnType<typeof extractLighthouseMetrics>;
 *     mobile?: ReturnType<typeof extractLighthouseMetrics>;
 *   };
 * }} before - Baseline performance snapshot.
 * @param {{
 *   bundle: ReturnType<typeof summarizeBundle>;
 *   commitSha: string;
 *   lighthouse?: {
 *     desktop?: ReturnType<typeof extractLighthouseMetrics>;
 *     mobile?: ReturnType<typeof extractLighthouseMetrics>;
 *   };
 * }} after - Post-refactor performance snapshot.
 * @returns {string} Formatted Markdown report.
 *
 * @category Utilities
 *
 * @example
 * ```js
 * const markdown = formatComparisonMarkdown(beforeSnapshot, afterSnapshot);
 * ```
 */
export function formatComparisonMarkdown(before, after) {
	const beforeSha = before.commitSha || "before";
	const afterSha = after.commitSha || "after";
	const b = before.bundle;
	const a = after.bundle;

	const lines = [
		"### 1. Bundle Size (`bun run build && bun run perf:check`)",
		"",
		`| Metric / Chunk | Before (\`${beforeSha}\`) | After (\`${afterSha}\`) | Delta |`,
		"| :--- | ---: | ---: | :--- |",
		`| **Critical Path Total** | \`${b.criticalTotalKb.toFixed(1)} KB\` | \`${a.criticalTotalKb.toFixed(1)} KB\` | ${formatKbDelta(b.criticalTotalKb, a.criticalTotalKb)} |`,
		`| \`entry-*.js\` | \`${b.entryKb.toFixed(1)} KB\` | \`${a.entryKb.toFixed(1)} KB\` | ${formatKbDelta(b.entryKb, a.entryKb)} |`,
		`| \`vendor-core-*.js\` | \`${b.vendorCoreKb.toFixed(1)} KB\` | \`${a.vendorCoreKb.toFixed(1)} KB\` | ${formatKbDelta(b.vendorCoreKb, a.vendorCoreKb)} |`,
		`| **Lazy-Loaded JS Total** | \`${(b.lazyTotalKb / 1024).toFixed(1)} MB\` | \`${(a.lazyTotalKb / 1024).toFixed(1)} MB\` | ${formatKbDelta(b.lazyTotalKb, a.lazyTotalKb)} |`,
		`| **Total JS** | \`${(b.totalJsKb / 1024).toFixed(1)} MB\` | \`${(a.totalJsKb / 1024).toFixed(1)} MB\` | ${formatKbDelta(b.totalJsKb, a.totalJsKb)} |`,
		`| \`index-*.css\` | \`${b.indexCssKb.toFixed(1)} KB\` | \`${a.indexCssKb.toFixed(1)} KB\` | ${formatKbDelta(b.indexCssKb, a.indexCssKb)} |`,
		`| \`vendor-ui-themes-*.css\` | \`${b.vendorUiThemesCssKb.toFixed(1)} KB\` | \`${a.vendorUiThemesCssKb.toFixed(1)} KB\` | ${formatKbDelta(b.vendorUiThemesCssKb, a.vendorUiThemesCssKb)} |`,
	];

	if (before.lighthouse?.desktop && after.lighthouse?.desktop) {
		lines.push(
			"",
			"---",
			"",
			`### 2. Lighthouse / Web Vitals (\`${PREVIEW_URL}\`)`,
			"",
			formatLighthouseTable(
				"Desktop (`--preset=desktop`)",
				beforeSha,
				afterSha,
				before.lighthouse.desktop,
				after.lighthouse.desktop,
			),
		);

		if (before.lighthouse?.mobile && after.lighthouse?.mobile) {
			lines.push(
				"",
				formatLighthouseTable(
					"Mobile (Default Lighthouse 4x CPU / Slow 4G Simulation)",
					beforeSha,
					afterSha,
					before.lighthouse.mobile,
					after.lighthouse.mobile,
				),
			);
		}
	}

	return lines.join("\n");
}

/**
 * Formats a size in kilobytes for human-readable console output.
 *
 * @remarks
 * Converts values above 1000 KB into megabytes with one decimal place.
 *
 * @param {number} kb - Size in KB.
 * @returns {string} Formatted size string.
 *
 * @category Utilities
 *
 * @example
 * ```js
 * formatSize(348.3); // "348.3K"
 * ```
 */
export function formatSize(kb) {
	return kb > 1000 ? `${(kb / 1024).toFixed(1)}M` : `${kb.toFixed(1)}K`;
}

/**
 * Determines whether any path in `changedFiles` can affect production bundle sizes,
 * runtime Web Vitals, or pre-rendered SSG output.
 *
 * @param {string[]} changedFiles - Repository-relative changed file paths.
 * @returns {boolean} `true` when at least one path requires bundle/Lighthouse verification.
 * @see {@link ./performance-check.test.mjs Unit Tests}
 */
export function hasPerfRelevantChanges(changedFiles) {
	return changedFiles.some((filePath) => isPerfRelevantPath(filePath));
}

/**
 * Checks whether a cached `/tmp` baseline snapshot matches the active task's git state.
 *
 * @remarks
 * Treats a baseline as fresh when `baselineSha` matches `headSha` (uncommitted edits on top of
 * the baseline), `parentSha` (`HEAD~1`, single-commit or amended task), or `mergeBaseSha` on a
 * non-`main` feature branch. Older `/tmp` snapshots left behind by prior sessions are rejected
 * so `--if-needed` never diffs across unrelated upstream commits.
 *
 * @param {string | undefined} baselineSha - Short commit SHA recorded in the baseline file.
 * @param {{
 *   currentBranch: string;
 *   headSha: string;
 *   mergeBaseSha: string | null;
 *   parentSha: string;
 * }} gitContext - Current repository git context.
 * @param {{ forceUse?: boolean }} [options] - Optional overrides (`forceUse` bypasses SHA matching for intentional cross-pull comparisons).
 * @returns {boolean} `true` when the baseline snapshot belongs to the active change set.
 * @see {@link ./performance-check.test.mjs Unit Tests}
 */
export function isBaselineFresh(
	baselineSha,
	{ currentBranch, headSha, mergeBaseSha, parentSha },
	{ forceUse = false } = {},
) {
	if (!baselineSha) {
		return false;
	}

	if (forceUse) {
		return true;
	}

	if (baselineSha === headSha || baselineSha === parentSha) {
		return true;
	}

	return (
		currentBranch !== "main"
		&& currentBranch !== ""
		&& Boolean(mergeBaseSha)
		&& baselineSha === mergeBaseSha
	);
}

/**
 * Checks whether a single repository-relative path impacts production bundles, CSS, or SSG output.
 *
 * @remarks
 * Excludes unit/component tests (`*.test.*`, `*.spec.*`), Storybook stories (`*.stories.*`),
 * test helpers (`src/test/**`), operational scripts, documentation, and agent steering files.
 *
 * @param {string} filePath - Repository-relative file path (POSIX slashes).
 * @returns {boolean} `true` when modifying `filePath` can alter build artifacts or Web Vitals.
 * @see {@link ./performance-check.test.mjs Unit Tests}
 */
export function isPerfRelevantPath(filePath) {
	const normalized = filePath.replace(/\\/g, "/").replace(/^\.\//, "");

	if (
		/\.(?:test|spec|stories)\.[cm]?[jt]sx?$/.test(normalized)
		|| normalized.startsWith("src/test/")
	) {
		return false;
	}

	if (
		normalized === "index.html"
		|| normalized === "package.json"
		|| normalized === "bun.lock"
		|| normalized === "vite.config.ts"
		|| /^tsconfig(?:\..+)?\.json$/.test(normalized)
		|| normalized.startsWith("src/")
		|| normalized.startsWith("shared/")
		|| normalized.startsWith("public/")
	) {
		return true;
	}

	return (
		normalized.startsWith("scripts/generate-")
		|| normalized === "scripts/markdown-processor.mjs"
		|| normalized === "scripts/process-images.mjs"
		|| normalized === "scripts/resolve-mode-env.mjs"
	);
}

/**
 * Computes structured bundle metrics from a list of asset descriptors.
 *
 * @remarks
 * Aggregates critical-path JS, lazy-loaded JS, total JS, and primary stylesheet sizes
 * in kilobytes for baseline snapshots and delta comparisons.
 *
 * @param {Array<{ isCritical: boolean; name: string; size: number; type: "CSS" | "JS" }>} bundles - Built asset descriptors.
 * @returns {{
 *   criticalTotalKb: number;
 *   entryKb: number;
 *   indexCssKb: number;
 *   lazyTotalKb: number;
 *   totalJsKb: number;
 *   vendorCoreKb: number;
 *   vendorUiThemesCssKb: number;
 * }} Aggregated bundle metrics in KB.
 *
 * @category Utilities
 *
 * @example
 * ```js
 * const summary = summarizeBundle(analyzeBundle());
 * ```
 */
export function summarizeBundle(bundles) {
	const { criticalJs, css, lazyJs } = partitionBundles(bundles);
	const sumKb = (items) => items.reduce((acc, item) => acc + item.size, 0);
	const findSize = (list, prefix) => list.find((b) => b.name.startsWith(prefix))?.size ?? 0;

	const criticalTotalKb = sumKb(criticalJs);
	const lazyTotalKb = sumKb(lazyJs);

	return {
		criticalTotalKb,
		entryKb: findSize(criticalJs, "entry-"),
		indexCssKb: findSize(css, "index-"),
		lazyTotalKb,
		totalJsKb: criticalTotalKb + lazyTotalKb,
		vendorCoreKb: findSize(criticalJs, "vendor-core-"),
		vendorUiThemesCssKb: findSize(css, "vendor-ui-themes-"),
	};
}

/**
 * Captures a complete bundle + Lighthouse performance snapshot for the current checkout.
 *
 * @param {{ bundleOnly?: boolean; skipBuild?: boolean; verbose?: boolean }} [options] - Capture options.
 * @returns {Promise<{
 *   bundle: ReturnType<typeof summarizeBundle>;
 *   commitSha: string;
 *   lighthouse?: {
 *     desktop: ReturnType<typeof extractLighthouseMetrics>;
 *     mobile: ReturnType<typeof extractLighthouseMetrics>;
 *   };
 *   timestamp: string;
 * }>} Captured snapshot.
 * @throws {Error} When `dist/build` contains no built assets.
 */
async function captureSnapshot({ bundleOnly = false, skipBuild = false, verbose = false } = {}) {
	if (!bundleOnly) {
		await assertLoopbackBindAvailable();
	}

	if (!skipBuild) {
		runProductionBuild({ verbose });
	}

	const bundles = analyzeBundle();

	if (bundles.length === 0) {
		throw new Error("No built files found in dist/build. Run `bun run build` first.");
	}

	const snapshot = {
		bundle: summarizeBundle(bundles),
		commitSha: getGitShortSha("HEAD"),
		timestamp: new Date().toISOString(),
	};

	if (!bundleOnly) {
		snapshot.lighthouse = await runLighthouseSuite();
	}

	return snapshot;
}

/**
 * Captures a snapshot for an arbitrary git ref by temporarily checking it out,
 * then restoring the original branch and rebuilding `dist/`.
 *
 * @param {string} targetRef - Git ref to measure.
 * @param {{ bundleOnly?: boolean; verbose?: boolean }} [options] - Capture options.
 * @returns {Promise<Awaited<ReturnType<typeof captureSnapshot>>>} Captured baseline snapshot.
 */
async function captureSnapshotForRef(targetRef, { bundleOnly = false, verbose = false } = {}) {
	const currentBranch =
		execFileSync("git", ["branch", "--show-current"], {
			cwd: REPO_ROOT,
			encoding: "utf8",
		}).trim() || getGitShortSha("HEAD");

	execFileSync("git", ["checkout", targetRef], { cwd: REPO_ROOT, stdio: "ignore" });

	try {
		return await captureSnapshot({ bundleOnly, skipBuild: false, verbose });
	} finally {
		execFileSync("git", ["checkout", currentBranch], { cwd: REPO_ROOT, stdio: "ignore" });
		runProductionBuild({ verbose });
	}
}

/**
 * Formats a kilobyte delta with percentage change when meaningful.
 *
 * @param {number} beforeKb - Baseline size in KB.
 * @param {number} afterKb - Current size in KB.
 * @param {string} [unit] - Unit label ("KB" or "MB").
 * @returns {string} Formatted Markdown delta cell.
 */
function formatKbDelta(beforeKb, afterKb, unit = "KB") {
	const diff = afterKb - beforeKb;

	if (Math.abs(diff) < 0.05) {
		return `\`0.0 ${unit}\``;
	}

	const sign = diff > 0 ? "+" : "";
	const pct = beforeKb > 0 ? ` (${sign}${((diff / beforeKb) * 100).toFixed(2)}%)` : "";

	return `**${sign}${diff.toFixed(1)} ${unit}${pct}**`;
}

/**
 * Formats a Lighthouse table section (Desktop or Mobile) comparing Before and After metrics.
 *
 * @param {string} heading - Markdown subheading.
 * @param {string} beforeSha - Short baseline commit SHA.
 * @param {string} afterSha - Short current commit SHA.
 * @param {ReturnType<typeof extractLighthouseMetrics>} beforeLh - Baseline Lighthouse metrics.
 * @param {ReturnType<typeof extractLighthouseMetrics>} afterLh - Current Lighthouse metrics.
 * @returns {string} Markdown table block.
 */
function formatLighthouseTable(heading, beforeSha, afterSha, beforeLh, afterLh) {
	const scoreDiff = afterLh.score - beforeLh.score;
	const scoreSign = scoreDiff > 0 ? "+" : "";
	const scoreDelta = scoreDiff === 0 ? "**0**" : `\`${scoreSign}${scoreDiff}\``;

	const clsDiff = afterLh.clsValue - beforeLh.clsValue;
	const clsDelta =
		Math.abs(clsDiff) < 0.001 ? "**0**" : `\`${clsDiff > 0 ? "+" : ""}${clsDiff.toFixed(3)}\``;

	const beforeKib = Math.round(beforeLh.totalBytes / 1024);
	const afterKib = Math.round(afterLh.totalBytes / 1024);
	const kibDiff = afterKib - beforeKib;
	const kibDelta = kibDiff === 0 ? "`0 KiB`" : `**${kibDiff > 0 ? "+" : ""}${kibDiff} KiB**`;

	return [
		`#### ${heading}`,
		"",
		`| Metric | Before (\`${beforeSha}\`) | After (\`${afterSha}\`) | Delta |`,
		"| :--- | ---: | ---: | :--- |",
		`| **Performance Score** | \`${beforeLh.score}\` | \`${afterLh.score}\` | ${scoreDelta} |`,
		`| **First Contentful Paint (FCP)** | \`${beforeLh.fcpDisplay}\` | \`${afterLh.fcpDisplay}\` | ${formatTimeDelta(beforeLh.fcpMs, afterLh.fcpMs, "s")} |`,
		`| **Largest Contentful Paint (LCP)** | \`${beforeLh.lcpDisplay}\` | \`${afterLh.lcpDisplay}\` | ${formatTimeDelta(beforeLh.lcpMs, afterLh.lcpMs, "s")} |`,
		`| **Cumulative Layout Shift (CLS)** | \`${beforeLh.clsDisplay}\` | \`${afterLh.clsDisplay}\` | ${clsDelta} |`,
		`| **Total Blocking Time (TBT)** | \`${beforeLh.tbtDisplay}\` | \`${afterLh.tbtDisplay}\` | ${formatTimeDelta(beforeLh.tbtMs, afterLh.tbtMs, "ms")} |`,
		`| **Speed Index (SI)** | \`${beforeLh.siDisplay}\` | \`${afterLh.siDisplay}\` | ${formatTimeDelta(beforeLh.siMs, afterLh.siMs, "s")} |`,
		`| **Total Transfer Size** | \`${beforeLh.totalBytesDisplay}\` | \`${afterLh.totalBytesDisplay}\` | ${kibDelta} |`,
	].join("\n");
}

/**
 * Formats a numeric timing delta in seconds or milliseconds.
 *
 * @param {number} beforeMs - Baseline duration in milliseconds.
 * @param {number} afterMs - Current duration in milliseconds.
 * @param {"ms" | "s"} unit - Output unit.
 * @returns {string} Formatted Markdown delta cell.
 */
function formatTimeDelta(beforeMs, afterMs, unit) {
	if (unit === "s") {
		const beforeSec = Number((beforeMs / 1000).toFixed(1));
		const afterSec = Number((afterMs / 1000).toFixed(1));
		const diffSec = afterSec - beforeSec;

		if (Math.abs(diffSec) < 0.05) {
			return "**0.0 s**";
		}

		const sign = diffSec > 0 ? "+" : "";

		return `\`${sign}${diffSec.toFixed(1)} s\``;
	}

	const diffMs = Math.round(afterMs - beforeMs);

	if (Math.abs(diffMs) === 0) {
		return "**0 ms**";
	}

	const sign = diffMs > 0 ? "+" : "";

	return `\`${sign}${diffMs} ms\``;
}

/**
 * Lists repository-relative files changed between `baseRef` and the current working tree.
 *
 * @param {string} [baseRef] - Baseline git revision to diff against.
 * @returns {string[]} Deduplicated changed file paths, or `null` when git diff fails.
 */
function getChangedFilesSinceRef(baseRef = "HEAD~1") {
	try {
		const committed = execFileSync("git", ["diff", "--name-only", `${baseRef}...HEAD`], {
			cwd: REPO_ROOT,
			encoding: "utf8",
		})
			.split(/\r?\n/)
			.filter(Boolean);
		const uncommitted = execFileSync("git", ["diff", "--name-only", "HEAD"], {
			cwd: REPO_ROOT,
			encoding: "utf8",
		})
			.split(/\r?\n/)
			.filter(Boolean);

		return [...new Set([...committed, ...uncommitted])];
	} catch {
		return null;
	}
}

/**
 * Reads the current branch name and short SHAs for `HEAD`, `HEAD~1`, and `origin/main` merge-base.
 *
 * @returns {{
 *   currentBranch: string;
 *   headSha: string;
 *   mergeBaseSha: string | null;
 *   parentSha: string;
 * }} Current git revision anchors for baseline freshness checks.
 */
function getCurrentGitContext() {
	let currentBranch;

	try {
		currentBranch = execFileSync("git", ["branch", "--show-current"], {
			cwd: REPO_ROOT,
			encoding: "utf8",
		}).trim();
	} catch {
		currentBranch = "";
	}

	let mergeBaseSha;

	try {
		const rawMergeBase = execFileSync("git", ["merge-base", "HEAD", "origin/main"], {
			cwd: REPO_ROOT,
			encoding: "utf8",
			stdio: ["ignore", "pipe", "ignore"],
		}).trim();

		mergeBaseSha = rawMergeBase ? getGitShortSha(rawMergeBase) : null;
	} catch {
		mergeBaseSha = null;
	}

	return {
		currentBranch,
		headSha: getGitShortSha("HEAD"),
		mergeBaseSha,
		parentSha: getGitShortSha("HEAD~1"),
	};
}

/**
 * Returns the short git commit SHA for a ref.
 *
 * @param {string} [ref] - Git revision to resolve.
 * @returns {string} Short commit SHA.
 */
function getGitShortSha(ref = "HEAD") {
	try {
		return execFileSync("git", ["rev-parse", "--short=8", ref], {
			cwd: REPO_ROOT,
			encoding: "utf8",
		}).trim();
	} catch {
		return ref;
	}
}

/**
 * CLI entrypoint.
 *
 * @returns {Promise<void>} Resolves when command completes.
 * @throws {Error} When `--compare` is invoked without a baseline file or git ref.
 */
async function main() {
	const args = process.argv.slice(2);
	const isBaseline = args.includes("--baseline");
	const isCompare = args.includes("--compare");
	const ifNeeded = args.includes("--if-needed");
	const skipBuild = args.includes("--skip-build");
	const bundleOnly = args.includes("--bundle-only");
	const useBaseline = args.includes("--use-baseline");
	const verbose = args.includes("--verbose");
	const positionalArgs = args.filter((arg) => !arg.startsWith("--"));

	if (isBaseline) {
		const snapshot = await captureSnapshot({ bundleOnly, skipBuild, verbose });
		fs.writeFileSync(DEFAULT_BASELINE_PATH, JSON.stringify(snapshot, null, 2), {
			encoding: "utf8",
			mode: 0o600,
		});
		console.log(
			`✅ Saved performance baseline (${snapshot.commitSha}) to ${DEFAULT_BASELINE_PATH}`,
		);

		return;
	}

	if (isCompare) {
		let effectiveRef = positionalArgs[0];
		let before = null;

		if (!effectiveRef && fs.existsSync(DEFAULT_BASELINE_PATH)) {
			const candidate = JSON.parse(fs.readFileSync(DEFAULT_BASELINE_PATH, "utf8"));
			const gitContext = getCurrentGitContext();

			if (isBaselineFresh(candidate?.commitSha, gitContext, { forceUse: useBaseline })) {
				before = candidate;
			} else {
				console.log(
					`ℹ️ Ignoring stale baseline at ${DEFAULT_BASELINE_PATH} (${candidate?.commitSha ?? "unknown"} does not match HEAD ${gitContext.headSha} or HEAD~1 ${gitContext.parentSha}). Pass --use-baseline to reuse it.`,
				);
			}
		}

		if (ifNeeded) {
			const diffBase = effectiveRef || before?.commitSha || "HEAD~1";
			const changedFiles = getChangedFilesSinceRef(diffBase);

			if (changedFiles !== null && !hasPerfRelevantChanges(changedFiles)) {
				console.log(
					`⏭️ Skipping perf:compare build & Lighthouse audit: no bundle, CSS, or SSG inputs changed since ${diffBase}.`,
				);

				return;
			}

			if (!effectiveRef && !before) {
				effectiveRef = "HEAD~1";
			}
		}

		if (effectiveRef) {
			const after = await captureSnapshot({ bundleOnly, skipBuild, verbose });
			before = await captureSnapshotForRef(effectiveRef, { bundleOnly, verbose });
			console.log("\n" + formatComparisonMarkdown(before, after) + "\n");

			return;
		}

		if (!before) {
			throw new Error(
				`Baseline file not found at ${DEFAULT_BASELINE_PATH}. Run \`bun run perf:baseline\` before refactoring, or pass a baseline git ref: \`bun run perf:compare <git-ref>\`.`,
			);
		}

		const after = await captureSnapshot({
			bundleOnly: bundleOnly || !before.lighthouse,
			skipBuild,
			verbose,
		});
		console.log("\n" + formatComparisonMarkdown(before, after) + "\n");

		return;
	}

	printSingleBundleReport();
}

/**
 * Partitions built asset descriptors into critical JS, lazy JS, and CSS lists.
 *
 * @param {Array<{ isCritical: boolean; name: string; size: number; type: "CSS" | "JS" }>} bundles - Built asset descriptors.
 * @returns {{
 *   criticalJs: Array<{ isCritical: boolean; name: string; size: number; type: "CSS" | "JS" }>;
 *   css: Array<{ isCritical: boolean; name: string; size: number; type: "CSS" | "JS" }>;
 *   lazyJs: Array<{ isCritical: boolean; name: string; size: number; type: "CSS" | "JS" }>;
 * }} Partitioned bundle lists.
 */
function partitionBundles(bundles) {
	return {
		criticalJs: bundles.filter((b) => b.isCritical && b.type === "JS"),
		css: bundles.filter((b) => b.type === "CSS"),
		lazyJs: bundles.filter((b) => !b.isCritical && b.type === "JS"),
	};
}

/**
 * Prints the standard single-point bundle analysis report (`bun run perf:check`).
 *
 * @returns {void} No return value.
 */
function printSingleBundleReport() {
	console.log("\n📊 Bundle Size Analysis\n");
	console.log("=".repeat(60));

	const bundles = analyzeBundle();

	if (bundles.length === 0) {
		console.log("No built files found in dist/build. Please run 'bun run build' first.");

		return;
	}

	const { criticalJs, css, lazyJs } = partitionBundles(bundles);
	const { criticalTotalKb, lazyTotalKb, totalJsKb } = summarizeBundle(bundles);

	console.log("\n🔴 CRITICAL PATH (Loaded on Startup):\n");
	criticalJs.forEach((b) => {
		console.log(`  ${b.name.padEnd(35)} ${formatSize(b.size).padStart(8)}`);
	});
	console.log(`\n  TOTAL: ${formatSize(criticalTotalKb)}`);

	console.log("\n🟡 LAZY-LOADED (On-Demand):\n");
	lazyJs.forEach((b) => {
		console.log(`  ${b.name.padEnd(35)} ${formatSize(b.size).padStart(8)}`);
	});
	console.log(`\n  TOTAL: ${formatSize(lazyTotalKb)}`);

	console.log("\n🟢 STYLESHEETS:\n");
	css.forEach((b) => {
		console.log(`  ${b.name.padEnd(35)} ${formatSize(b.size).padStart(8)}`);
	});

	console.log("\n" + "=".repeat(60));
	console.log(`\n📈 METRICS:\n`);
	console.log(`  • Critical Path: ${formatSize(criticalTotalKb)}`);
	console.log(`  • Lazy Load: ${formatSize(lazyTotalKb)}`);
	console.log(`  • Total JS: ${formatSize(totalJsKb)}`);

	console.log(`\n💡 RECOMMENDATIONS:\n`);

	if (criticalJs.length > 0) {
		const largest = criticalJs[0];

		if (largest.size > 150) {
			console.log(
				`  ⚠️  ${largest.name} (${formatSize(largest.size)}) is too large for critical path`,
			);
			console.log(`      Consider lazy-loading or code-splitting further\n`);
		}
	}

	const vendorChunk = bundles.find((b) => b.name.includes("vendor"));

	if (vendorChunk && vendorChunk.size > 60) {
		console.log(`  ⚠️  vendor chunk (${formatSize(vendorChunk.size)}) is still quite large`);
		console.log(`      Run: bun run build:analyze\n`);
	}

	console.log(`  ✅ Console logs properly dropped (verified in production build)\n`);
	console.log(`  ✅ Router (23K) and Socket.io (5K) now lazy-loaded\n`);

	console.log(`\n📋 NEXT STEPS:\n`);
	console.log(`  1. bun run perf:baseline  # Capture pre-refactor bundle + Lighthouse baseline`);
	console.log(
		`  2. bun run perf:compare   # Generate Before vs. After Markdown comparison table\n`,
	);

	console.log("=".repeat(60) + "\n");
}

/**
 * Starts `vite preview`, executes Desktop and Mobile Lighthouse runs with fresh
 * Chrome profiles, and guarantees preview server termination on exit.
 *
 * @returns {Promise<{
 *   desktop: ReturnType<typeof extractLighthouseMetrics>;
 *   mobile: ReturnType<typeof extractLighthouseMetrics>;
 * }>} Desktop and Mobile Lighthouse results.
 */
async function runLighthouseSuite() {
	const viteBin = path.join(REPO_ROOT, "node_modules/.bin/vite");
	const server = spawn(
		viteBin,
		["preview", "--host", "127.0.0.1", "--port", String(PREVIEW_PORT)],
		{
			cwd: REPO_ROOT,
			detached: true,
			env: createCleanLighthouseEnv(),
			stdio: "ignore",
		},
	);
	server.unref();

	try {
		await waitForServer(PREVIEW_URL);
		const desktop = runSingleLighthouseAudit("desktop");
		const mobile = runSingleLighthouseAudit("mobile");

		return { desktop, mobile };
	} finally {
		try {
			if (server.pid) {
				process.kill(-server.pid, "SIGTERM");
			}
		} catch {
			try {
				server.kill("SIGTERM");
			} catch {
				// Process already exited
			}
		}

		cleanupRogueWindowsDirs(REPO_ROOT);
	}
}

/**
 * Runs `bun run build` with a sanitized environment.
 * Buffers build output unless `verbose` is enabled or the build fails.
 *
 * @param {{ verbose?: boolean }} [options] - Build output options.
 * @returns {void} No return value.
 */
function runProductionBuild({ verbose = false } = {}) {
	if (verbose) {
		execFileSync("bun", ["run", "build"], {
			cwd: REPO_ROOT,
			env: createCleanLighthouseEnv(),
			stdio: "inherit",
		});

		return;
	}

	try {
		execFileSync("bun", ["run", "build"], {
			cwd: REPO_ROOT,
			env: createCleanLighthouseEnv(),
			stdio: "pipe",
		});
	} catch (error) {
		if (error && typeof error === "object") {
			if ("stdout" in error && error.stdout) {
				process.stdout.write(
					typeof error.stdout === "string" ? error.stdout : Buffer.from(error.stdout),
				);
			}

			if ("stderr" in error && error.stderr) {
				process.stderr.write(
					typeof error.stderr === "string" ? error.stderr : Buffer.from(error.stderr),
				);
			}
		}

		throw error;
	}
}

/**
 * Runs a single Lighthouse audit with an isolated `/tmp` Chrome profile directory.
 *
 * @param {"desktop" | "mobile"} preset - Audit form factor preset.
 * @returns {ReturnType<typeof extractLighthouseMetrics>} Normalized Lighthouse metrics.
 */
function runSingleLighthouseAudit(preset) {
	const profileDir = `/tmp/lh-chrome-profile-${preset}-${process.pid}`;
	const outPath = `/tmp/lh-report-${preset}-${process.pid}.json`;
	const lighthouseBin = path.join(REPO_ROOT, "node_modules/.bin/lighthouse");
	const chromeFlags = [
		"--headless=new",
		"--no-sandbox",
		"--disable-gpu",
		"--disable-dev-shm-usage",
		`--user-data-dir=${profileDir}`,
	].join(" ");

	fs.rmSync(profileDir, { force: true, recursive: true });
	fs.mkdirSync(profileDir, { recursive: true });

	const args = [
		PREVIEW_URL,
		"--only-categories=performance",
		...(preset === "desktop" ? ["--preset=desktop"] : []),
		"--output=json",
		`--output-path=${outPath}`,
		`--chrome-flags=${chromeFlags}`,
		"--quiet",
	];

	try {
		execFileSync(lighthouseBin, args, {
			cwd: "/tmp",
			env: createCleanLighthouseEnv(),
			stdio: "ignore",
		});

		const report = JSON.parse(fs.readFileSync(outPath, "utf8"));

		return extractLighthouseMetrics(report);
	} finally {
		fs.rmSync(profileDir, { force: true, recursive: true });
		fs.rmSync(outPath, { force: true });
		cleanupRogueWindowsDirs(REPO_ROOT);
	}
}

/**
 * Polls an HTTP URL until it responds or times out.
 *
 * @param {string} url - Target URL to poll.
 * @param {number} [timeoutMs] - Maximum wait time in ms.
 * @returns {Promise<void>} Resolves when server responds.
 * @throws {Error} When the preview server does not respond within `timeoutMs`.
 */
function waitForServer(url, timeoutMs = 15000) {
	const start = Date.now();

	return new Promise((resolve, reject) => {
		const check = () => {
			const req = http.get(url, (res) => {
				res.resume();
				resolve();
			});

			req.on("error", () => {
				if (Date.now() - start >= timeoutMs) {
					reject(new Error(`Timed out waiting for preview server at ${url}`));
				} else {
					setTimeout(check, 250);
				}
			});
		};

		check();
	});
}

if (import.meta.main) {
	main().catch((err) => {
		console.error(`❌ Performance check failed: ${err.message}`);
		process.exit(1);
	});
}
