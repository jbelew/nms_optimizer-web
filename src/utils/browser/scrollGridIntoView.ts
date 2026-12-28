import { Logger } from "@/utils/system/monitoring";

const GRID_SCROLL_OFFSET_SMALL = 40; // < 640px
const GRID_SCROLL_OFFSET_MEDIUM = 0; // 640px - 768px
const GRID_SCROLL_OFFSET_LARGE = 0; // >= 768px

/** Shared DOM ref attached to the grid container in `MainAppContent`. */
export const gridContainerRef: { current: HTMLDivElement | null } = { current: null };

let sharedForceShow: (() => void) | null = null;

/**
 * Resets the shared grid container ref and registered toolbar reveal callback for tests.
 *
 * @remarks
 * Clears module-level singleton references so subsequent tests do not scroll stale
 * detached elements or invoke leftover callbacks.
 *
 * @returns Side-effects only.
 *
 * @example
 * ```ts
 * __resetScrollGridIntoViewRef();
 * // clears shared ref and toolbar callback between tests
 * ```
 *
 * @internal
 */
export function __resetScrollGridIntoViewRef(): void {
	gridContainerRef.current = null;
	sharedForceShow = null;
}

/**
 * Queries a `(min-width: ...)` media query lazily without registering a live listener.
 *
 * @remarks
 * Shared by scroll helpers and optimization viewport checks so one-shot breakpoint
 * reads never allocate persistent `matchMedia` subscriptions or throw outside browsers.
 *
 * @param minWidth - CSS minimum width threshold (e.g., `"1024px"`).
 *
 * @returns `true` when the viewport matches the threshold, otherwise `false`.
 *
 * @category Utilities
 *
 * @example
 * ```ts
 * const isDesktop = matchesMinWidth("1024px");
 * // returns true on viewports >= 1024px wide
 * ```
 */
export function matchesMinWidth(minWidth: string): boolean {
	if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
		return false;
	}

	return window.matchMedia(`(min-width: ${minWidth})`).matches;
}

/**
 * Registers the mobile toolbar reveal callback invoked before scrolling to the grid.
 *
 * @remarks
 * Keeps the scroll helper decoupled from React state while letting compact viewports
 * unhide the toolbar ahead of programmatic scrolling.
 *
 * @param fn - Callback that restores toolbar visibility.
 *
 * @returns Side-effects only.
 *
 * @see {@link scrollGridIntoView}
 *
 * @category Utilities
 *
 * @example
 * ```ts
 * registerToolbarForceShow(() => setShowToolbar(true));
 * // registers toolbar reveal callback for programmatic grid scrolling
 * ```
 */
export function registerToolbarForceShow(fn: () => void): void {
	sharedForceShow = fn;
}

/**
 * Smoothly scrolls the viewport to the grid container using lazy viewport breakpoint queries.
 *
 * @remarks
 * Reads `window.matchMedia` only at invocation time so callers (`MainAppContent`,
 * `TechTreeRow`, `GridTableButtons`, `TechTreePresetsCard`) attach zero live listeners.
 * Defers layout reads and smooth scrolling across two animation frames per ADR-0005.
 *
 * @param [options] - Scroll behavior overrides.
 * @param [options.skipOnLargeScreens=false] - Skip scrolling on viewports `>= 1024px`.
 *
 * @returns Side-effects only.
 *
 * @see {@link gridContainerRef}
 * @see {@link registerToolbarForceShow}
 * @see {@link ./scrollGridIntoView.test.ts Tests}
 *
 * @category Utilities
 *
 * @example
 * ```ts
 * scrollGridIntoView({ skipOnLargeScreens: true });
 * // schedules smooth scroll to gridContainerRef on compact viewports
 * ```
 */
export function scrollGridIntoView(options?: { skipOnLargeScreens?: boolean }): void {
	const isAbove1024 = matchesMinWidth("1024px");

	if (options?.skipOnLargeScreens && isAbove1024) {
		return;
	}

	if (!gridContainerRef.current) return;

	try {
		sharedForceShow?.();
	} catch (error) {
		Logger.error("Failed to show toolbar during scroll:", error);
	}

	if (typeof window === "undefined" || typeof requestAnimationFrame === "undefined") {
		return;
	}

	const isAbove640 = matchesMinWidth("640px");
	const isAbove768 = matchesMinWidth("768px");
	let offset = GRID_SCROLL_OFFSET_SMALL;

	if (isAbove640 && !isAbove768) {
		offset = GRID_SCROLL_OFFSET_MEDIUM;
	} else if (isAbove768) {
		offset = GRID_SCROLL_OFFSET_LARGE;
	}

	requestAnimationFrame(() => {
		requestAnimationFrame(() => {
			try {
				const element = gridContainerRef.current;
				if (!element) return;

				const scrollY = window.pageYOffset ?? window.scrollY ?? 0;
				const top = element.getBoundingClientRect().top + scrollY - offset;
				window.scrollTo({ behavior: "smooth", top });
			} catch (error) {
				Logger.error("Failed to scroll grid into view:", error);
			}
		});
	});
}
