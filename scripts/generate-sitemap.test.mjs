import fs from "fs";
import os from "os";
import path from "path";

import { describe, expect, it } from "bun:test";

import {
	DEFAULT_SITEMAP_PATH,
	generateSitemap,
	getFileLastMod,
	getLocalizedSourceFiles,
	getPageImages,
	PAGE_IMAGE_CONFIG,
} from "./generate-sitemap.mjs";

describe("generate-sitemap.mjs", () => {
	describe("PAGE_IMAGE_CONFIG", () => {
		it("declares screenshot configs for root and key dialog pages", () => {
			expect(Object.keys(PAGE_IMAGE_CONFIG).sort()).toEqual([
				"about",
				"instructions",
				"root",
				"userstats",
			]);
		});
	});

	describe("getPageImages", () => {
		it("returns image location metadata without deprecated title or caption fields", () => {
			const images = getPageImages();

			expect(images.root).toEqual({
				loc: expect.stringContaining("/assets/img/screenshots/screenshot.webp"),
			});
			expect(images.about).toEqual({
				loc: expect.stringContaining("/assets/img/screenshots/screenshot_desktop.webp"),
			});
			expect(images.instructions).toEqual({
				loc: expect.stringContaining("/assets/img/screenshots/screenshot_desktop.webp"),
			});
			expect(images.userstats).toEqual({
				loc: expect.stringContaining("/assets/img/screenshots/screenshot_desktop.webp"),
			});
		});
	});

	describe("getFileLastMod", () => {
		it("resolves the latest git modification date across an array of files", () => {
			const mdOnlyDate = getFileLastMod("public/assets/locales/en/translation-request.md");
			const combinedDate = getFileLastMod([
				"public/assets/locales/en/translation-request.md",
				"public/assets/locales/en/translation.json",
			]);

			expect(mdOnlyDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
			expect(combinedDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
			expect(combinedDate >= mdOnlyDate).toBe(true);
			expect(combinedDate > "2026-04-21").toBe(true);
		});

		it("uses localized markdown when present and falls back to English markdown only when missing", () => {
			const esInstructionsFiles = getLocalizedSourceFiles(
				"instructions",
				"es",
				"public/assets/locales/en/instructions.md",
			);
			expect(esInstructionsFiles).toEqual([
				"public/assets/locales/es/translation.json",
				"public/assets/locales/es/instructions.md",
			]);

			const esChangelogFiles = getLocalizedSourceFiles(
				"changelog",
				"es",
				"public/assets/locales/en/changelog.md",
			);
			expect(esChangelogFiles).toEqual([
				"public/assets/locales/es/translation.json",
				"public/assets/locales/en/changelog.md",
			]);
		});
	});

	describe("generateSitemap", () => {
		it("generates valid sitemap XML with image:loc and omits deprecated image:title and image:caption tags", async () => {
			const xml = await generateSitemap({ write: false });

			expect(xml).toContain('<?xml version="1.0" encoding="UTF-8"?>');
			expect(xml).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"');
			expect(xml).toContain(
				"<image:loc>https://nms-optimizer.app/assets/img/screenshots/screenshot.webp</image:loc>",
			);
			expect(xml).toContain(
				"<image:loc>https://nms-optimizer.app/assets/img/screenshots/screenshot_desktop.webp</image:loc>",
			);
			expect(xml).not.toContain("<image:title>");
			expect(xml).not.toContain("<image:caption>");
		});

		it("excludes performance route from the sitemap", async () => {
			const xml = await generateSitemap({ write: false });

			expect(xml).not.toContain("<loc>https://nms-optimizer.app/performance/</loc>");
		});

		it("omits translation routes and untranslated changelog fallbacks, yielding 31 canonical URLs with aligned hreflang clusters", async () => {
			const xml = await generateSitemap({ write: false });
			const locMatches = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);

			expect(locMatches).toHaveLength(31);
			expect(locMatches).toContain("https://nms-optimizer.app/changelog/");

			for (const lang of ["en", "es", "fr", "de", "pt", "it"]) {
				const prefix = lang === "en" ? "" : `/${lang}`;
				expect(locMatches).not.toContain(`https://nms-optimizer.app${prefix}/translation/`);
				expect(xml).not.toContain(`https://nms-optimizer.app${prefix}/translation/`);
			}

			for (const fallbackLang of ["es", "fr", "de", "pt", "it"]) {
				expect(locMatches).not.toContain(
					`https://nms-optimizer.app/${fallbackLang}/changelog/`,
				);
				expect(xml).not.toContain(`https://nms-optimizer.app/${fallbackLang}/changelog/`);
			}

			const urlBlocks = [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((m) => m[1]);
			const changelogBlock = urlBlocks.find((block) =>
				block.includes("<loc>https://nms-optimizer.app/changelog/</loc>"),
			);
			expect(changelogBlock).toBeDefined();

			const changelogHreflangs = [
				...(changelogBlock?.matchAll(/hreflang="([^"]+)"/g) ?? []),
			].map((m) => m[1]);
			expect(changelogHreflangs).toEqual(["en", "x-default"]);

			const aboutBlock = urlBlocks.find((block) =>
				block.includes("<loc>https://nms-optimizer.app/about/</loc>"),
			);
			const aboutHreflangs = [...(aboutBlock?.matchAll(/hreflang="([^"]+)"/g) ?? [])].map(
				(m) => m[1],
			);
			expect(aboutHreflangs).toEqual(["en", "es", "fr", "de", "pt", "it", "x-default"]);
		});

		it("defaults output to dist/sitemap.xml and writes to a custom outputPath when write is true", async () => {
			expect(DEFAULT_SITEMAP_PATH.endsWith(path.join("dist", "sitemap.xml"))).toBe(true);

			const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "nms-sitemap-test-"));
			const outputPath = path.join(tempDir, "nested", "sitemap.xml");

			try {
				const xml = await generateSitemap({ outputPath, write: true });
				const written = fs.readFileSync(outputPath, "utf8");

				expect(written).toBe(xml);
				expect(written).toContain("<urlset");
			} finally {
				fs.rmSync(tempDir, { force: true, recursive: true });
			}
		});
	});
});
