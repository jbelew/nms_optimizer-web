import { create } from "zustand";

/** Time in milliseconds to maintain a warm state for instant tooltip re-opening. */
const WARM_THRESHOLD_MS = 500;
/** Default hover delay in milliseconds before showing a cold tooltip. */
const DEFAULT_DELAY_DURATION_MS = 500;

/**
 * State shape for the singleton global tooltip store.
 *
 * @see {@link useTooltipStore}
 *
 * @category State
 */
interface TooltipState {
	/** Delay in milliseconds before the tooltip appears. */
	delayDuration: number;
	/** Whether the tooltip is currently visible. */
	isOpen: boolean;
	/** Text content displayed inside the tooltip. */
	label: string;
	/** Bounding rectangle of the active anchor element, or `null` when hidden. */
	rect: DOMRect | null;
}

let pendingShowTimer: null | number = null;
let lastCloseTime = 0;

/**
 * Clears any pending delayed tooltip display timer.
 */
function clearPendingTimer(): void {
	if (pendingShowTimer !== null) {
		window.clearTimeout(pendingShowTimer);
		pendingShowTimer = null;
	}
}

/**
 * Zustand store backing the singleton application tooltip overlay.
 *
 * @remarks
 * Coordinates visibility, anchor bounds, and warm-transition timing for the single
 * mounted {@link TooltipManager} instance without requiring a root React Context provider.
 *
 * @returns Bound Zustand store hook for singleton tooltip state.
 *
 * @see {@link TooltipState}
 * @see {@link showTooltip}
 * @see {@link hideTooltip}
 *
 * @hook
 *
 * @category Hooks
 *
 * @example
 * ```tsx
 * const isOpen = useTooltipStore((state) => state.isOpen);
 * // returns boolean visibility state of the singleton tooltip
 * ```
 */
export const useTooltipStore = create<TooltipState>(() => ({
	delayDuration: DEFAULT_DELAY_DURATION_MS,
	isOpen: false,
	label: "",
	rect: null,
}));

/**
 * Resets internal tooltip timers, warm-state tracking, and store state for test isolation.
 *
 * @remarks
 * Cancels any queued cold-open timeout and resets `lastCloseTime` so tests never inherit
 * warm-transition state from earlier assertions.
 *
 * @returns Side-effects only.
 *
 * @example
 * ```ts
 * __resetTooltipStore();
 * // cancels pending show timer and resets tooltip state
 * ```
 *
 * @internal
 */
export function __resetTooltipStore(): void {
	clearPendingTimer();
	lastCloseTime = 0;
	useTooltipStore.setState({
		delayDuration: DEFAULT_DELAY_DURATION_MS,
		isOpen: false,
		label: "",
		rect: null,
	});
}

/**
 * Immediately hides the singleton tooltip and records the close timestamp for warm transitions.
 *
 * @remarks
 * Cancels any pending show timer before closing so rapid pointer exits never trigger a
 * stale delayed open.
 *
 * @returns Side-effects only.
 *
 * @see {@link showTooltip}
 * @see {@link useTooltipStore}
 *
 * @category Utilities
 *
 * @example
 * ```ts
 * hideTooltip();
 * // cancels pending timer and hides active tooltip
 * ```
 */
export function hideTooltip(): void {
	clearPendingTimer();
	lastCloseTime = Date.now();
	useTooltipStore.setState({ isOpen: false, rect: null });
}

/**
 * Requests display of the singleton tooltip anchored to `rect`.
 *
 * @remarks
 * Opens immediately when already open or when hovering another trigger within the
 * 500ms warm threshold; otherwise schedules display after `delayDuration` ms.
 *
 * @param label - Text content to display inside the tooltip.
 * @param rect - Bounding rectangle of the hovered trigger element.
 * @param [delayDuration=500] - Optional cold-open delay in milliseconds.
 *
 * @returns Side-effects only.
 *
 * @see {@link hideTooltip}
 * @see {@link useTooltipStore}
 *
 * @category Utilities
 *
 * @example
 * ```ts
 * showTooltip("Reset grid", element.getBoundingClientRect());
 * // opens singleton tooltip after delay or immediately when warm
 * ```
 */
export function showTooltip(
	label: string,
	rect: DOMRect,
	delayDuration: number = DEFAULT_DELAY_DURATION_MS,
): void {
	clearPendingTimer();

	const now = Date.now();
	const isWarm = now - lastCloseTime < WARM_THRESHOLD_MS;
	const currentlyOpen = useTooltipStore.getState().isOpen;

	if (isWarm || currentlyOpen) {
		useTooltipStore.setState({ delayDuration, isOpen: true, label, rect });

		return;
	}

	useTooltipStore.setState({ delayDuration, label, rect });
	pendingShowTimer = window.setTimeout(() => {
		useTooltipStore.setState({ isOpen: true });
		pendingShowTimer = null;
	}, delayDuration);
}
