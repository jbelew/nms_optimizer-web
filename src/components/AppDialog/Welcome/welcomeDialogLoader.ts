/**
 * Dynamic loader and eligibility guard for the first-visit {@link WelcomeDialog}.
 *
 * @remarks
 * Kept as a leaf module so both the bootstrap entry (`src/main.tsx`) and `App.tsx`
 * can share the exact same dynamic import specifier without introducing circular
 * dependencies or pulling `WelcomeDialog` / `AppDialog` into the eager entry chunk
 * for returning visitors and bots.
 *
 * @category Utilities
 */

import { isBot, safeGetItem } from "@/utils/browser/environment";
import { KNOWN_DIALOGS } from "@shared/config.js";

/**
 * Checks whether a pathname targets a known Routed Dialog route (with or without a locale prefix).
 *
 * @param pathname - Current `window.location.pathname`.
 *
 * @returns `true` if the path corresponds to a Routed Dialog route.
 */
const isRoutedDialogPathname = (pathname: string): boolean => {
	const segments = pathname.split("/").filter(Boolean);

	return segments.some((segment) => (KNOWN_DIALOGS as readonly string[]).includes(segment));
};

/**
 * Dynamically imports the {@link WelcomeDialog} module.
 *
 * @remarks
 * Shared by `lazyNamed` in `App.tsx` and pre-mount preloading in `main.tsx` so
 * Vite/Rolldown emits a single lazy chunk for `WelcomeDialog`.
 *
 * @returns A promise resolving to the `WelcomeDialog` module namespace.
 *
 * @see {@link shouldPreloadWelcomeDialog}
 *
 * @category Utilities
 *
 * @example
 * ```ts
 * void loadWelcomeDialog().catch(() => {});
 * // starts fetching the WelcomeDialog chunk
 * ```
 */
export const loadWelcomeDialog = () => import("./WelcomeDialog");

/**
 * Determines whether the current page load should preload `WelcomeDialog` in parallel with `i18nReady`.
 *
 * @remarks
 * Returns `true` only for first-time, non-bot visitors landing on a workspace root
 * route (not a Routed Dialog subpage). Returning visitors, bots, and deep-linked
 * dialog routes never download the `WelcomeDialog` chunk during bootstrap.
 *
 * @returns `true` when `WelcomeDialog` should be preloaded ahead of `bootApp()`.
 *
 * @see {@link loadWelcomeDialog}
 *
 * @category Utilities
 *
 * @example
 * ```ts
 * if (shouldPreloadWelcomeDialog()) {
 *   void loadWelcomeDialog().catch(() => {});
 * }
 * ```
 */
export const shouldPreloadWelcomeDialog = (): boolean => {
	if (typeof window === "undefined") {
		return false;
	}

	if (isBot() || Boolean(safeGetItem("userVisited"))) {
		return false;
	}

	return !isRoutedDialogPathname(window.location.pathname);
};
