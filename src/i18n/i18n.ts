import type { InitOptions } from "i18next";
import i18n from "i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import Backend from "i18next-http-backend";
import { initReactI18next } from "react-i18next";

/** Array of ISO language codes supported by the application. */
export const languages = ["en", "es", "fr", "de", "pt", "it"];

/**
 * Mapping of language codes to their native language names.
 *
 * Used for displaying user-friendly language selection options in the UI.
 */
export const nativeLanguageNames: { [key: string]: string } = {
	de: "Deutsch",
	en: "English",
	es: "Español",
	fr: "Français",
	it: "Italiano",
	pt: "Português",
};

/**
 * Resolves the `i18next` fallback language chain for a detected locale code.
 *
 * @remarks
 * Supported locales (`en`, `es`, `fr`, `de`, `pt`, `it`) enforce 100% key-set parity
 * via `scripts/verify-locales.mjs`, so returning an empty fallback list avoids an
 * eager, unpreloaded `en/translation.json` waterfall on localized routes while
 * preserving English fallback for root or unsupported path prefixes.
 *
 * @param code - Language code detected or requested by `i18next`.
 *
 * @returns An empty array for supported locales, or `["en"]` otherwise.
 *
 * @see {@link createI18nInitOptions}
 * @see {@link ./i18n.test.ts Unit Tests}
 *
 * @category Utilities
 *
 * @example
 * ```ts
 * resolveFallbackLng("de");
 * // returns []
 * resolveFallbackLng("ja");
 * // returns ["en"]
 * ```
 */
export const resolveFallbackLng = (code: string): string[] => {
	const baseCode = typeof code === "string" ? code.split("-")[0] : "";

	return languages.includes(baseCode) ? [] : ["en"];
};

/**
 * Builds the `i18next` initialization options used for browser runtime hydration.
 *
 * @remarks
 * Configures HTTP JSON loading from `/assets/locales/{{lng}}/{{ns}}.json` with
 * language-only resolution and conditional English fallback via {@link resolveFallbackLng},
 * keeping `fetch` credentials aligned (`mode: "cors"`, `credentials: "same-origin"`) with
 * the inline `<link rel="preload" as="fetch" crossorigin="anonymous">` hint in `index.html`.
 *
 * @returns The `i18next` initialization configuration object.
 *
 * @see {@link resolveFallbackLng}
 * @see {@link i18nReady}
 * @see {@link ./i18n.test.ts Unit Tests}
 *
 * @category Utilities
 *
 * @example
 * ```ts
 * const options = createI18nInitOptions();
 * // returns InitOptions
 * ```
 */
export const createI18nInitOptions = (): InitOptions => ({
	backend: {
		loadPath: "/assets/locales/{{lng}}/{{ns}}.json",
		requestOptions: {
			cache: "default",
			credentials: "same-origin",
			mode: "cors",
		},
	},
	debug: import.meta.env.DEV && !import.meta.env.VITEST,
	defaultNS: "translation",
	detection: {
		caches: ["localStorage", "cookie"],
		lookupFromPathIndex: 0,
		order: ["path"],
	},
	fallbackLng: resolveFallbackLng,
	interpolation: {
		escapeValue: false,
	},
	load: "languageOnly",
	ns: ["translation"],
	supportedLngs: languages,
});

/**
 * Promise that resolves once `i18next` has initialized and loaded the active locale namespace.
 *
 * @remarks
 * Configures:
 * 1. `Backend`: Loads JSON translation files from the `/assets/locales/` directory.
 * 2. `LanguageDetector`: Extracts the active language from the URL path.
 * 3. `initReactI18next`: Bridges `i18next` with the React component lifecycle.
 *
 * Defaults to English if the detected language is unsupported without eagerly fetching
 * `en/translation.json` on supported non-English routes.
 *
 * @see {@link createI18nInitOptions}
 * @see {@link ./i18n.test.ts Unit Tests}
 *
 * @category Utilities
 */
export const i18nReady = i18n
	.use(Backend)
	.use(LanguageDetector)
	.use(initReactI18next)
	.init(createI18nInitOptions());

/** The pre-configured i18next instance used globally for localization. */
export default i18n;
