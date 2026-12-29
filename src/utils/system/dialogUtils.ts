import type React from "react";
import { useCallback, useMemo } from "react";
import type { i18n as I18nInstance } from "i18next";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate } from "react-router-dom";

import type { PageName } from "@/routeConfig";
import { languages } from "@/routeConfig";
import { captureAcquisitionParams } from "@/utils/analytics/pageView";
import { getPageById, getPageByPath, ROUTED_DIALOG_IDS } from "@shared/page-registry.js";

/** Whitelisted URL query parameter keys preserved across Routed Dialog links and transitions. */
const ALLOWED_URL_QUERY_KEYS = new Set(["grid", "platform"]);

/**
 * Minimal mouse-event fields required to distinguish an unmodified primary left-click.
 *
 * @category Dialog
 */
export type PlainLeftClickEvent = Pick<
	React.MouseEvent<HTMLAnchorElement>,
	"altKey" | "button" | "ctrlKey" | "defaultPrevented" | "metaKey" | "shiftKey"
>;

/**
 * Return contract for the stateless {@link useDialog} hook.
 *
 * @see {@link useDialog}
 *
 * @category Dialog
 */
export interface UseDialogReturn {
	/** Active Routed Dialog identifier matched from the current URL pathname, or `null`. */
	activeDialog: DialogType;
	/** Navigates back to the localized workspace root while preserving sanitized query parameters. */
	closeDialog: () => void;
	/** Resolves the canonical localized trailing-slash href for a Routed Dialog. */
	getDialogHref: (dialog: NonNullable<DialogType>) => string;
	/** Navigates to a Routed Dialog route, optionally forwarding a target section via `location.state`. */
	openDialog: (dialog: NonNullable<DialogType>, data?: { section?: string }) => void;
	/** Optional section element ID read from React Router `location.state`. */
	sectionToScrollTo: string | undefined;
}

/**
 * Navigation state shape passed via React Router when opening a Routed Dialog at a specific section.
 */
interface DialogLocationState {
	/** Optional element ID inside the target dialog to scroll into view on mount. */
	section?: string;
}

/**
 * Union type of all valid Routed Dialog identifiers derived from the Unified Page Registry.
 *
 * @see {@link PageName}
 *
 * @category Dialog
 */
type DialogType = null | PageName;

/** Set of valid Routed Dialog identifiers for efficient lookup derived from Unified Page Registry. */
const VALID_DIALOGS = new Set<string>(ROUTED_DIALOG_IDS);

/**
 * Returns supported language codes combining the canonical route list and loaded `i18next` resources.
 *
 * @param i18nInstance - Active `i18next` instance.
 *
 * @returns Deduplicated array of supported language codes.
 */
const getSupportedLanguages = (i18nInstance: I18nInstance): string[] => {
	const loadedLangs = Object.keys(i18nInstance.services?.resourceStore?.data || {});

	return Array.from(new Set([...languages, ...loadedLangs]));
};

/**
 * Hook returning the list of language codes supported by the active `i18next` instance.
 *
 * @remarks
 * Combines canonical {@link languages} with any dynamically loaded locale keys.
 *
 * @returns Array of supported language codes (e.g., `["en", "es", "fr", "de", "pt", "it"]`).
 *
 * @hook
 *
 * @category Hooks
 *
 * @example
 * ```tsx
 * const langs = useSupportedLanguages();
 * // returns ["en", "es", "fr", "de", "pt", "it"]
 * ```
 */
export const useSupportedLanguages = (): string[] => {
	const { i18n } = useTranslation();

	return getSupportedLanguages(i18n);
};

/**
 * Resolves the active Routed Dialog identifier from a URL pathname using the Unified Page Registry.
 *
 * @remarks
 * Matches both English root paths and locale-prefixed paths against `ROUTED_DIALOG_IDS`
 * so routing and preloading share a single registry lookup.
 *
 * @param pathname - URL pathname to parse (with or without locale prefix).
 * @param [supportedLangs=languages] - Supported language codes recognized as locale prefixes.
 *
 * @returns Matching Routed Dialog identifier, or `null` when the path is not a Routed Dialog.
 *
 * @see {@link getPageByPath}
 *
 * @category Utilities
 *
 * @example
 * ```ts
 * getActiveDialogFromPathname("/fr/about/", ["en", "fr"]);
 * // returns "about"
 * ```
 */
export const getActiveDialogFromPathname = (
	pathname: string,
	supportedLangs: string[] = languages,
): DialogType => {
	const page = getPageByPath(pathname, supportedLangs);

	return page?.isDialog && VALID_DIALOGS.has(page.id) ?
			(page.id as NonNullable<DialogType>)
		:	null;
};

/**
 * Builds a normalized, trailing-slash-terminated URL pathname for a target locale.
 *
 * @remarks
 * Omits the `/en/` prefix for English routes per ADR-0004 and ensures every route ends with `/`.
 *
 * @param pathname - Current pathname (with or without an existing locale prefix).
 * @param targetLang - Target ISO language code or locale tag (e.g., `"fr"`, `"en-US"`).
 * @param [supportedLangs=languages] - Supported language codes used to strip an existing prefix.
 *
 * @returns Normalized localized pathname with a trailing slash.
 *
 * @category Utilities
 *
 * @example
 * ```ts
 * buildLocalizedPath("/es/instructions/", "fr");
 * // returns "/fr/instructions/"
 * ```
 */
export const buildLocalizedPath = (
	pathname: string,
	targetLang: string,
	supportedLangs: string[] = languages,
): string => {
	const normalizedLang = (targetLang || "en").split("-")[0];
	const pathParts = pathname.split("/").filter(Boolean);
	const langCandidate = pathParts[0];
	let basePath = pathname;

	if (supportedLangs.includes(langCandidate)) {
		basePath = pathname.substring(langCandidate.length + 1) || "/";
	}

	const normalizedBase = basePath.endsWith("/") ? basePath : `${basePath}/`;

	return normalizedLang === "en" ? normalizedBase : `/${normalizedLang}${normalizedBase}`;
};

/**
 * Single-source URL query sanitizer retaining only `platform` (and `grid` when `platform` is present).
 *
 * @remarks
 * When `options.captureAcquisition` is `true`, calls {@link captureAcquisitionParams}
 * before stripping `utm_*` / `ref` parameters so ADR-0003 acquisition attribution is preserved.
 *
 * @param [search=""] - Raw query string (with or without leading `?`).
 * @param [options] - Optional behavior flags.
 * @param [options.captureAcquisition=false] - Capture inbound acquisition parameters prior to stripping.
 *
 * @returns Sanitized query string (`"?platform=..."`) or `""` when empty.
 *
 * @see {@link captureAcquisitionParams}
 *
 * @category Utilities
 *
 * @example
 * ```ts
 * sanitizeSearchParams("?platform=corvette&utm_source=reddit");
 * // returns "?platform=corvette"
 * ```
 */
export const sanitizeSearchParams = (
	search: string = "",
	options?: { captureAcquisition?: boolean },
): string => {
	if (options?.captureAcquisition) {
		captureAcquisitionParams(search);
	}

	if (!search || search === "?") {
		return "";
	}

	const params = new URLSearchParams(search);

	for (const key of Array.from(params.keys())) {
		if (!ALLOWED_URL_QUERY_KEYS.has(key)) {
			params.delete(key);
		}
	}

	if (params.has("grid") && !params.has("platform")) {
		params.delete("grid");
	}

	const serialized = params.toString();

	return serialized ? `?${serialized}` : "";
};

/**
 * Builds the canonical root-relative href for a Routed Dialog with locale prefix, trailing slash,
 * and Shared Grid query parameters when present.
 *
 * @remarks
 * Combines `getPageById`, {@link buildLocalizedPath}, and {@link sanitizeSearchParams} so
 * rendered anchors and programmatic navigations stay identical. Omits standalone `?platform=`
 * query parameters so crawlers only discover clean canonical dialog URLs while preserving
 * `?platform=&grid=` for active **Shared Grid** sessions.
 *
 * @param dialog - Target Routed Dialog identifier.
 * @param targetLang - Active ISO language code or locale tag.
 * @param [search=""] - Current URL query string to sanitize and selectively preserve.
 * @param [supportedLangs=languages] - Supported language codes used for locale stripping.
 *
 * @returns Canonical root-relative href (e.g., `"/es/about/"`, or `"/es/about/?platform=corvette&grid=v1%3Aabc"` for a Shared Grid).
 *
 * @see {@link buildLocalizedPath}
 * @see {@link sanitizeSearchParams}
 * @see {@link getPageById}
 *
 * @category Utilities
 *
 * @example
 * ```ts
 * buildRoutedDialogHref("about", "es", "?platform=corvette");
 * // returns "/es/about/"
 * ```
 */
export const buildRoutedDialogHref = (
	dialog: PageName,
	targetLang: string,
	search: string = "",
	supportedLangs: string[] = languages,
): string => {
	const routePath = getPageById(dialog)?.routePath ?? `/${dialog}/`;
	const localizedPath = buildLocalizedPath(routePath, targetLang, supportedLangs);
	const sanitized = sanitizeSearchParams(search);
	const preserveQuery = sanitized && new URLSearchParams(sanitized).has("grid");

	return preserveQuery ? `${localizedPath}${sanitized}` : localizedPath;
};

/**
 * Determines whether a mouse click on an anchor element is an unmodified primary left-click
 * eligible for client-side SPA navigation.
 *
 * @remarks
 * Leaves middle-clicks, modifier-clicks, and already-prevented events to native browser
 * handling (e.g., opening a link in a new tab).
 *
 * @param event - Mouse click event dispatched on an anchor element.
 *
 * @returns `true` for unmodified primary left-clicks; `false` for middle/modifier clicks.
 *
 * @category Utilities
 *
 * @example
 * ```ts
 * isPlainLeftClick({ altKey: false, button: 0, ctrlKey: false, defaultPrevented: false, metaKey: false, shiftKey: false });
 * // returns true
 * ```
 */
export const isPlainLeftClick = (event: PlainLeftClickEvent): boolean => {
	return (
		!event.defaultPrevented
		&& event.button === 0
		&& !event.metaKey
		&& !event.altKey
		&& !event.ctrlKey
		&& !event.shiftKey
	);
};

/**
 * Stateless hook for reading and navigating between localized Routed Dialog routes.
 *
 * @remarks
 * Derives `activeDialog` from `useLocation().pathname`, reads optional section scroll
 * targets from `location.state`, and navigates directly via `useNavigate()` without
 * requiring a `DialogProvider` Context wrapper. Non-routed `ShareLinkDialog` state and
 * onboarding flags live in `useUiStore`.
 *
 * @returns Routing state and navigation helpers for Routed Dialogs.
 *
 * @see {@link UseDialogReturn}
 * @see {@link buildRoutedDialogHref}
 * @see {@link ./dialogUtils.test.tsx Tests}
 *
 * @hook
 *
 * @category Hooks
 *
 * @example
 * ```tsx
 * const { activeDialog, openDialog, closeDialog } = useDialog();
 * // returns derived Routed Dialog state and navigation helpers
 * ```
 */
export const useDialog = (): UseDialogReturn => {
	const location = useLocation();
	const navigate = useNavigate();
	const { i18n } = useTranslation();

	const supportedLangs = useMemo(() => getSupportedLanguages(i18n), [i18n]);
	const activeDialog = getActiveDialogFromPathname(location.pathname, supportedLangs);
	const activeSearch = location.search || window.location.search;
	const locationState = location.state as DialogLocationState | null | undefined;
	const sectionToScrollTo = locationState?.section;

	const getDialogHref = useCallback(
		(dialog: NonNullable<DialogType>) =>
			buildRoutedDialogHref(dialog, i18n.language, activeSearch, supportedLangs),
		[activeSearch, i18n.language, supportedLangs],
	);

	const openDialog = useCallback(
		(dialog: NonNullable<DialogType>, data?: { section?: string }) => {
			const href = getDialogHref(dialog);
			navigate(href, data?.section ? { state: { section: data.section } } : undefined);
		},
		[getDialogHref, navigate],
	);

	const closeDialog = useCallback(() => {
		if (activeDialog) {
			const path = buildLocalizedPath("/", i18n.language, supportedLangs);
			navigate(`${path}${sanitizeSearchParams(activeSearch)}`);
		}
	}, [activeDialog, activeSearch, i18n.language, navigate, supportedLangs]);

	return {
		activeDialog,
		closeDialog,
		getDialogHref,
		openDialog,
		sectionToScrollTo,
	};
};
