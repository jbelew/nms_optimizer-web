import { execFileSync } from "child_process";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

import { KNOWN_DIALOGS, SUPPORTED_LANGUAGES, TARGET_HOST } from "../shared/config.js";
import { getPageMetadata } from "../shared/page-metadata.js";
import { getPageContentLanguages, PAGE_REGISTRY } from "../shared/page-registry.js";
import { initI18n } from "./generate-ssg.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const today = new Date().toISOString().split("T")[0];
const baseUrl = `https://${TARGET_HOST}`;

/** Default output path for the generated XML sitemap. */
export const DEFAULT_SITEMAP_PATH = path.join(__dirname, "..", "dist", "sitemap.xml");

/** Mapping of route names to their source files for lastmod calculation */
const PAGE_TO_FILE_MAPPING = {
	about: "public/assets/locales/en/about.md",
	changelog: "public/assets/locales/en/changelog.md",
	instructions: "public/assets/locales/en/instructions.md",
	privacy: "public/assets/locales/en/privacy.md",
	userstats: "src/components/AppDialog/UserStats/UserStatsDialog.tsx",
};

/** SEO priorities for different pages */
const PRIORITIES = {
	about: "0.8",
	changelog: "0.5",
	instructions: "0.8",
	privacy: "0.5",
	root: "1.0",
	userstats: "0.5",
};

/** Crawl frequencies — shift static docs to monthly to reduce noise */
const CHANGE_FREQUENCIES = {
	about: "monthly",
	changelog: "monthly",
	instructions: "monthly",
	privacy: "monthly",
	userstats: "monthly",
};

/** Route key to screenshot image metadata configuration for Google Image Sitemap indexing */
export const PAGE_IMAGE_CONFIG = {
	about: {
		caption: "No Man's Sky technology layout optimization algorithms and architecture.",
		loc: `${baseUrl}/assets/img/screenshots/screenshot_desktop.webp`,
	},
	instructions: {
		caption: "How to use the grid, manage supercharged slots, and place technology modules.",
		loc: `${baseUrl}/assets/img/screenshots/screenshot_desktop.webp`,
	},
	root: {
		caption:
			"A detailed screenshot of the NMS Optimizer application showing an optimized technology grid with high adjacency bonuses.",
		loc: `${baseUrl}/assets/img/screenshots/screenshot.webp`,
	},
	userstats: {
		caption: "Community statistics and supercharged slot tech meta for No Man's Sky.",
		loc: `${baseUrl}/assets/img/screenshots/screenshot_desktop.webp`,
	},
};

/**
 * Resolves screenshot image objects with page titles dynamically pulled from getPageMetadata.
 *
 * @param {import("i18next").TFunction} t - Translation function (i18next-compatible).
 * @param {string} [customBaseUrl] - Base URL override.
 * @returns {Record<string, { caption: string, loc: string, title: string }>} Map of route keys to image definitions.
 */
export const getPageImages = (t, customBaseUrl = baseUrl) =>
	Object.fromEntries(
		Object.entries(PAGE_IMAGE_CONFIG).map(([key, config]) => {
			const pathname = key === "root" ? "/" : `/${key}/`;
			const { title } = getPageMetadata({
				baseUrl: customBaseUrl,
				lang: "en",
				pathname,
				t,
			});

			return [
				key,
				{
					caption: config.caption,
					loc: config.loc,
					title,
				},
			];
		}),
	);

/**
 * Escapes XML special characters for sitemap output.
 *
 * @param {string} str - Input string.
 * @returns {string} XML-safe string.
 */
const escapeXml = (str) =>
	str
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;")
		.replace(/'/g, "&apos;");

/**
 * Resolves the last modification date using git log if available,
 * falling back to filesystem stat mtime or today's date.
 *
 * @param {string | string[]} relPaths - Relative file path or array of relative file paths to check.
 * @returns {string} ISO date string (YYYY-MM-DD).
 */
export const getFileLastMod = (relPaths) => {
	const paths = (Array.isArray(relPaths) ? relPaths : [relPaths]).filter(Boolean);
	if (paths.length === 0) return today;

	const existingFullPaths = paths
		.map((relPath) => path.join(__dirname, "..", relPath))
		.filter((fullPath) => fs.existsSync(fullPath));

	const targetFullPaths =
		existingFullPaths.length > 0 ?
			existingFullPaths
		:	paths.map((relPath) => path.join(__dirname, "..", relPath));

	try {
		const gitDate = execFileSync(
			"git",
			["log", "-1", "--format=%cs", "--", ...targetFullPaths],
			{
				encoding: "utf8",
				stdio: ["pipe", "pipe", "ignore"],
			},
		).trim();

		if (gitDate && /^\d{4}-\d{2}-\d{2}$/.test(gitDate)) {
			return gitDate;
		}
	} catch {
		// Git command unavailable or file uncommitted
	}

	try {
		const latestMtime = Math.max(
			...targetFullPaths.map((fullPath) => fs.statSync(fullPath).mtime.getTime()),
		);

		return new Date(latestMtime).toISOString().split("T")[0];
	} catch (error) {
		console.warn(`Warning: Could not get lastmod for ${paths.join(", ")}: ${error.message}`);

		return today;
	}
};

/**
 * Builds the list of localized source files that contribute to a given route and language.
 *
 * @param {string} pageKey - Route key (e.g., `"root"`, `"about"`, `"userstats"`).
 * @param {string} lang - ISO language code (e.g., `"en"`, `"es"`).
 * @param {string} [defaultPath] - Default fallback source path.
 * @returns {string[]} Array of relative file paths for git lastmod lookup.
 */
export const getLocalizedSourceFiles = (pageKey, lang, defaultPath) => {
	const files = [`public/assets/locales/${lang}/translation.json`];
	const pageEntry = PAGE_REGISTRY[pageKey === "root" ? "home" : pageKey];
	const mdFile = pageEntry?.markdownFileName ? `${pageEntry.markdownFileName}.md` : undefined;

	if (mdFile) {
		const localizedMd = `public/assets/locales/${lang}/${mdFile}`;
		const enMd = `public/assets/locales/en/${mdFile}`;
		const localizedMdExists = fs.existsSync(path.join(__dirname, "..", localizedMd));
		files.push(localizedMdExists ? localizedMd : enMd);
	}

	if (defaultPath && !defaultPath.startsWith("public/assets/locales/")) {
		files.push(defaultPath);
	}

	return Array.from(new Set(files));
};

/**
 * Generates the complete XML sitemap content and optionally writes it to `dist/sitemap.xml`.
 *
 * @remarks
 * Creates the parent output directory recursively when `write` is enabled so standalone
 * invocations succeed even before `dist/` exists.
 *
 * @param {Object} [options] - Options.
 * @param {string} [options.outputPath=DEFAULT_SITEMAP_PATH] - Destination file path when writing to disk.
 * @param {boolean} [options.write=true] - Whether to write the generated sitemap to disk.
 * @returns {Promise<string>} The generated XML sitemap.
 */
export async function generateSitemap({ outputPath = DEFAULT_SITEMAP_PATH, write = true } = {}) {
	const i18nInstance = await initI18n();
	const t = i18nInstance.getFixedT("en", "translation");
	const pageImages = getPageImages(t, baseUrl);

	const pages = [
		...(!PAGE_REGISTRY.home.excludeFromSitemap ?
			[
				{
					changefreq: "weekly",
					key: "root",
					path: "public/assets/locales/en/home.md",
					priority: PRIORITIES.root,
					url: `${baseUrl}/`,
				},
			]
		:	[]),
		...KNOWN_DIALOGS.filter((page) => !PAGE_REGISTRY[page]?.excludeFromSitemap).map((page) => ({
			changefreq: CHANGE_FREQUENCIES[page] || "weekly",
			key: page,
			path: PAGE_TO_FILE_MAPPING[page],
			priority: PRIORITIES[page] || "0.5",
			url: `${baseUrl}/${page}`,
		})),
	];

	const urlEntries = pages.flatMap((page) => {
		const pageEntry = PAGE_REGISTRY[page.key === "root" ? "home" : page.key];
		const pageLanguages = getPageContentLanguages(pageEntry, SUPPORTED_LANGUAGES);

		// 1. Generate localized alternate URLs only for languages with dedicated content
		const alternateUrls = pageLanguages.map((lang) => {
			const url = new URL(page.url);
			const normalizePath = (p) => (p.endsWith("/") ? p : `${p}/`);

			if (lang !== "en") {
				url.pathname = `/${lang}${normalizePath(url.pathname === "/" ? "" : url.pathname)}`;
			} else {
				url.pathname = normalizePath(url.pathname);
			}

			return { href: url.href, lang };
		});

		const image = pageImages[page.key];
		const imageXml =
			image ?
				`    <image:image>\n      <image:loc>${image.loc}</image:loc>\n      <image:title>${escapeXml(image.title)}</image:title>\n      <image:caption>${escapeXml(image.caption)}</image:caption>\n    </image:image>\n`
			:	"";

		// 2. For each alternate URL, create a <url> entry
		return alternateUrls.map(({ href, lang }) => {
			const lastmod =
				page.lastmod || getFileLastMod(getLocalizedSourceFiles(page.key, lang, page.path));
			// 3. Inside each <url> entry, list all other alternates
			const hreflangLinks = alternateUrls
				.map(
					(alt) =>
						`    <xhtml:link rel="alternate" hreflang="${alt.lang}" href="${alt.href}" />`,
				)
				.join("\n");

			// Add x-default pointing to the 'en' version
			const enUrl = alternateUrls.find((alt) => alt.lang === "en").href;
			const xDefaultLink = `    <xhtml:link rel="alternate" hreflang="x-default" href="${enUrl}" />`;

			return `  <url>
    <loc>${href}</loc>
${hreflangLinks}
${xDefaultLink}
${imageXml}    <lastmod>${lastmod}</lastmod>
    <priority>${page.priority}</priority>
    <changefreq>${page.changefreq}</changefreq>
  </url>`;
		});
	});

	const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urlEntries.join("\n")}
</urlset>`;

	if (write) {
		fs.mkdirSync(path.dirname(outputPath), { recursive: true });
		fs.writeFileSync(outputPath, sitemap);
		console.log("Sitemap generated successfully!");
	}

	return sitemap;
}

if (import.meta.main) {
	await generateSitemap();
}
