/**
 * @file Guardrail tests for CI Node.js engine compatibility and `patchedDependencies` integrity.
 *
 * Ensures PRs that upgrade `semantic-release` or other release tooling cannot pass CI silently
 * when the configured CI Node.js version no longer satisfies their `engines.node` requirement,
 * and prevents stale `patchedDependencies` entries from lingering after dependency upgrades.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "bun:test";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

/**
 * Extracts the minimum required major Node.js version from an `engines.node` range string.
 *
 * @param {string} range - Semver range such as `">=26.13.0"`, `">=26.13"`, or `"^24.0.0"`.
 * @returns {number} Minimum major version number parsed from the range.
 */
function extractMinMajor(range) {
	const matches = [...range.matchAll(/(?:>=|\^|~)?\s*(\d+)(?:\.\d+)?(?:\.\d+)?/g)].map((m) =>
		Number(m[1]),
	);

	if (matches.length === 0) {
		throw new Error(
			`Unable to parse major Node.js version from engines.node range: "${range}"`,
		);
	}

	return Math.min(...matches);
}

/**
 * Reads the `node-version` override on the `release` job in `.github/workflows/ci.yml`, if present.
 *
 * @param {string} ciYml - Raw YAML contents of `.github/workflows/ci.yml`.
 * @returns {number | null} Overridden Node.js major version, or `null` when using the action default.
 */
function parseReleaseJobNodeOverride(ciYml) {
	const releaseBlock = ciYml.match(
		/^\s{2}release:\s*$([\s\S]*?)(?=^\s{2}[a-zA-Z0-9_-]+:|(?![\s\S]))/m,
	);

	if (!releaseBlock) {
		return null;
	}

	const overrideMatch = releaseBlock[1].match(
		/uses:\s*\.\/\.github\/actions\/setup-node-env[\s\S]*?node-version:\s*['"]?(\d+)['"]?/,
	);

	return overrideMatch ? Number(overrideMatch[1]) : null;
}

/**
 * Parses the default `node-version` major number from `.github/actions/setup-node-env/action.yml`.
 *
 * @param {string} actionYml - Raw YAML contents of the composite action.
 * @returns {number} Configured default Node.js major version.
 */
function parseSetupNodeEnvDefaultMajor(actionYml) {
	const block = actionYml.match(/^\s*node-version:\s*$([\s\S]*?)(?=^\s{2}\w|(?![\s\S]))/m);

	if (!block) {
		throw new Error("Could not find node-version input in setup-node-env/action.yml");
	}

	const defaultMatch = block[1].match(/default:\s*['"]?(\d+)['"]?/);

	if (!defaultMatch) {
		throw new Error(
			"Could not find default value for node-version in setup-node-env/action.yml",
		);
	}

	return Number(defaultMatch[1]);
}

describe("CI & Dependency Config Integrity", () => {
	const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
	const actionYml = fs.readFileSync(
		path.join(ROOT, ".github/actions/setup-node-env/action.yml"),
		"utf8",
	);
	const ciYml = fs.readFileSync(path.join(ROOT, ".github/workflows/ci.yml"), "utf8");

	it("configures setup-node-env with a Node.js version satisfying package.json engines.node", () => {
		const ciNodeMajor = parseSetupNodeEnvDefaultMajor(actionYml);
		const requiredMajor = extractMinMajor(pkg.engines.node);

		expect(ciNodeMajor).toBeGreaterThanOrEqual(requiredMajor);
	});

	it("configures the CI release job with a Node.js version satisfying semantic-release engines.node", () => {
		const semanticReleasePkg = JSON.parse(
			fs.readFileSync(path.join(ROOT, "node_modules/semantic-release/package.json"), "utf8"),
		);
		const releaseNodeMajor =
			parseReleaseJobNodeOverride(ciYml) ?? parseSetupNodeEnvDefaultMajor(actionYml);
		const requiredMajor = extractMinMajor(semanticReleasePkg.engines.node);

		expect(releaseNodeMajor).toBeGreaterThanOrEqual(requiredMajor);
	});

	it("resolves every semantic-release plugin configured in .releaserc.json", () => {
		const releaseConfig = JSON.parse(
			fs.readFileSync(path.join(ROOT, ".releaserc.json"), "utf8"),
		);
		const plugins = releaseConfig.plugins ?? [];

		for (const entry of plugins) {
			const pluginName = Array.isArray(entry) ? entry[0] : entry;
			const resolved = fs.existsSync(
				path.join(ROOT, "node_modules", pluginName, "package.json"),
			);

			expect(
				resolved,
				`Missing semantic-release plugin "${pluginName}" in node_modules`,
			).toBe(true);
		}
	});

	it("keeps every patchedDependencies entry in package.json active in bun.lock and present on disk", () => {
		const patched = pkg.patchedDependencies ?? {};
		const entries = Object.entries(patched);

		if (entries.length === 0) {
			expect(fs.existsSync(path.join(ROOT, "patches"))).toBe(false);

			return;
		}

		const lockfile = fs.readFileSync(path.join(ROOT, "bun.lock"), "utf8");

		for (const [specifier, patchPath] of entries) {
			expect(
				fs.existsSync(path.join(ROOT, patchPath)),
				`Patch file missing on disk: ${patchPath}`,
			).toBe(true);
			expect(
				lockfile.includes(`"${specifier}"`),
				`Stale patchedDependencies entry "${specifier}" is no longer resolved in bun.lock`,
			).toBe(true);
		}
	});
});
