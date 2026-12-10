/**
 * Shared runtime robots meta synchronization helper for fatal error and crash boundaries.
 *
 * @remarks
 * Deduplicates and updates `<meta name="robots" content="noindex, nofollow">` in-place
 * on non-indexable or undeclared routes while restoring or removing it on cleanup.
 * Canonical indexable routes resolved by {@link isIndexableRoute} are intentionally
 * skipped so transient runtime crashes or API outages never deindex live pages.
 *
 * @see {@link isIndexableRoute}
 *
 * @category Utilities
 */

import { useEffect } from "react";

import { isIndexableRoute } from "@shared/page-registry.js";

/**
 * Applies `<meta name="robots" content="noindex, nofollow">` in-place when active on
 * non-indexable or unknown routes, deduplicating pre-existing tags and restoring prior
 * state on cleanup.
 *
 * @remarks
 * Used by both `ErrorBoundary` and `AppContent` fatal API error states so
 * post-mount transitions never append duplicate `<meta name="robots">` elements
 * alongside imperative tags managed by `<Seo />`.
 *
 * @param [enabled=true] - Whether the error state is currently active.
 * @param [pathname] - Optional route pathname override; defaults to `window.location.pathname`.
 *
 * @returns Side-effects only.
 *
 * @see {@link isIndexableRoute}
 *
 * @hook
 *
 * @category Hooks
 *
 * @example
 * ```tsx
 * useErrorRobotsMeta(isFatal, location.pathname);
 * // synchronizes noindex, nofollow on non-indexable routes while active
 * ```
 */
export const useErrorRobotsMeta = (enabled = true, pathname?: string): void => {
	useEffect(() => {
		if (!enabled || typeof document === "undefined") {
			return;
		}

		const resolvedPathname =
			pathname ?? (typeof window !== "undefined" ? window.location.pathname : "");

		if (resolvedPathname && isIndexableRoute(resolvedPathname)) {
			return;
		}

		const existingRobotsMetas =
			document.head.querySelectorAll<HTMLMetaElement>('meta[name="robots"]');

		for (let i = 1; i < existingRobotsMetas.length; i++) {
			existingRobotsMetas[i]?.remove();
		}

		const existingRobotsMeta = existingRobotsMetas[0] ?? null;
		const previousRobotsContent = existingRobotsMeta?.getAttribute("content") ?? null;
		const robotsMeta = existingRobotsMeta ?? document.createElement("meta");

		if (!existingRobotsMeta) {
			robotsMeta.setAttribute("name", "robots");
			document.head.appendChild(robotsMeta);
		}

		robotsMeta.setAttribute("content", "noindex, nofollow");

		return () => {
			if (existingRobotsMeta) {
				if (existingRobotsMeta.isConnected) {
					if (previousRobotsContent !== null) {
						existingRobotsMeta.setAttribute("content", previousRobotsContent);
					} else {
						existingRobotsMeta.remove();
					}
				}
			} else {
				robotsMeta.remove();
			}
		};
	}, [enabled, pathname]);
};
