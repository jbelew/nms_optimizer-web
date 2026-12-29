import fs from "fs";
import path from "path";

const enTranslationPath = path.resolve(
	import.meta.dirname,
	"../../public/assets/locales/en/translation.json",
);

const enTranslations: Record<string, unknown> = JSON.parse(
	fs.readFileSync(enTranslationPath, "utf8"),
);

/**
 * Escapes special regular-expression metacharacters in a literal string.
 *
 * @remarks
 * Used by Playwright E2E specs to build safe `RegExp` matchers from localized copy.
 *
 * @param value - Raw text to escape.
 * @returns Regex-safe literal string.
 */
export function escapeRegex(value: string): string {
	return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Reads a string value from `public/assets/locales/en/translation.json` by dot-separated key path.
 *
 * @remarks
 * Keeps E2E locator assertions synchronized with English locale copy so label renames
 * fail loudly with a missing-key error rather than silently drifting out of sync.
 *
 * @param keyPath - Dot-delimited translation key (e.g., `"techTree.tooltips.validSolve"`).
 * @returns Raw English translation string.
 * @throws {Error} When the key path is missing or does not resolve to a string.
 */
export function getEnLabel(keyPath: string): string {
	let current: unknown = enTranslations;

	for (const segment of keyPath.split(".")) {
		if (!isRecord(current) || !(segment in current)) {
			throw new Error(`Missing English translation key "${keyPath}"`);
		}

		current = current[segment];
	}

	if (typeof current !== "string") {
		throw new Error(`English translation key "${keyPath}" does not resolve to a string`);
	}

	return current;
}

/**
 * Reads a string value from the English Locale Bundle and strips inline HTML tags.
 *
 * @remarks
 * Useful for asserting toast or dialog body text rendered via `Trans` components where
 * `<strong>` tags appear in the raw JSON string.
 *
 * @param keyPath - Dot-delimited translation key.
 * @returns Plain-text English string without HTML markup.
 * @throws {Error} When the key path is missing or does not resolve to a string.
 */
export function getEnPlainText(keyPath: string): string {
	const raw = getEnLabel(keyPath);
	let plain = "";
	let inTag = false;

	for (const char of raw) {
		if (char === "<") {
			inTag = true;
		} else if (char === ">") {
			inTag = false;
		} else if (!inTag) {
			plain += char;
		}
	}

	return plain;
}

/**
 * Checks whether a value is a plain key-value record.
 *
 * @param value - Unknown value to narrow.
 * @returns `true` when `value` is a non-null, non-array object.
 */
function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}
