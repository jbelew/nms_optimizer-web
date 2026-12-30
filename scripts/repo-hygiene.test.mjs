/**
 * @file Repository hygiene checks for tracked symlinks and Markdown documentation links.
 *
 * Ensures git-tracked symlinks resolve within the repository (catching broken
 * machine-specific symlinks) and prevents absolute `file:///` links from leaking
 * into tracked Markdown steering docs.
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "bun:test";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

/**
 * Lists tracked Markdown files across root docs and `docs/`.
 *
 * @returns {string[]} Repository-relative Markdown file paths.
 */
function listTrackedMarkdownDocs() {
	const output = execFileSync(
		"git",
		["ls-files", "AGENTS.md", "GEMINI.md", "GLOSSARY.md", "README.md", "docs/"],
		{
			cwd: ROOT,
			encoding: "utf-8",
		},
	);

	return output
		.split("\n")
		.filter((relPath) => relPath.endsWith(".md") && fs.existsSync(path.join(ROOT, relPath)));
}

/**
 * Lists tracked symlink paths from the Git index.
 *
 * @returns {string[]} Repository-relative paths for tracked symlinks.
 */
function listTrackedSymlinks() {
	const output = execFileSync("git", ["ls-files", "-s"], {
		cwd: ROOT,
		encoding: "utf-8",
	});

	return output
		.split("\n")
		.filter((line) => line.startsWith("120000 "))
		.map((line) => line.split("\t")[1])
		.filter((relPath) => Boolean(relPath));
}

describe("Repository Hygiene", () => {
	it("contains no broken or absolute-target tracked symlinks", () => {
		const violations = [];

		for (const relPath of listTrackedSymlinks()) {
			const fullPath = path.join(ROOT, relPath);
			let stat;

			try {
				stat = fs.lstatSync(fullPath);
			} catch {
				// Deleted in working tree (not yet committed)
				continue;
			}

			if (!stat.isSymbolicLink()) {
				continue;
			}

			const target = fs.readlinkSync(fullPath);

			if (path.isAbsolute(target)) {
				violations.push(`${relPath} -> absolute target "${target}"`);
				continue;
			}

			const resolved = path.resolve(path.dirname(fullPath), target);

			if (!resolved.startsWith(ROOT + path.sep)) {
				violations.push(`${relPath} -> escapes repo root ("${target}")`);
				continue;
			}

			if (!fs.existsSync(resolved)) {
				violations.push(`${relPath} -> missing target "${target}"`);
			}
		}

		expect(violations).toEqual([]);
	});

	it("contains no machine-specific file:/// links in tracked Markdown docs", () => {
		const violations = [];

		for (const relPath of listTrackedMarkdownDocs()) {
			const content = fs.readFileSync(path.join(ROOT, relPath), "utf-8");
			const lines = content.split("\n");

			for (let i = 0; i < lines.length; i++) {
				if (/file:\/\/\//.test(lines[i])) {
					violations.push(`${relPath}:${i + 1}: ${lines[i].trim()}`);
				}
			}
		}

		expect(violations).toEqual([]);
	});
});
