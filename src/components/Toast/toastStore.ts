import type { ReactNode } from "react";
import { create } from "zustand";

/**
 * Configuration payload for an active toast notification.
 *
 * @see {@link useToastStore}
 *
 * @category State
 */
export interface ToastConfig {
	/** Detailed message content rendered inside the toast body. */
	description: ReactNode;
	/** Auto-dismiss delay in milliseconds. Defaults to `8000`. */
	duration?: number;
	/** Unique toast identifier used as a React key to reset timers. */
	id?: string;
	/** Primary heading displayed at the top of the toast. */
	title: string;
	/** Visual variant controlling toast color and icon treatment. */
	variant?: ToastVariant;
}

/**
 * Callback shape for dispatching a toast notification with a preset visual variant.
 *
 * @param title - Primary heading displayed at the top of the toast.
 * @param description - Detailed message or React node body.
 * @param [duration] - Optional auto-dismiss delay in milliseconds.
 *
 * @returns Side-effects only.
 *
 * @category State
 */
type ShowToastFn = (title: string, description: ReactNode, duration?: number) => void;

/**
 * State shape for the global toast notification store.
 *
 * @see {@link useToastStore}
 *
 * @category State
 */
interface ToastState {
	/** Whether a toast notification is currently open. */
	isOpen: boolean;
	/** Active toast notification configuration, or `null` when cleared. */
	toastConfig: null | ToastConfig;
}

/**
 * Visual style variant for toast notifications.
 *
 * @category State
 */
type ToastVariant = "error" | "success";

let closeCleanupTimer: null | ReturnType<typeof setTimeout> = null;

/**
 * Cancels any pending post-close toast cleanup timer.
 */
function clearCloseCleanupTimer(): void {
	if (closeCleanupTimer !== null) {
		clearTimeout(closeCleanupTimer);
		closeCleanupTimer = null;
	}
}

/**
 * Flat Zustand store backing the application toast notification overlay.
 *
 * @remarks
 * Directly powers {@link ToastRenderer} and stable action exports (`showToast`,
 * `showInfo`, `showSuccess`, `showError`, `showGlobalError`, `closeToast`) without
 * wrapping the application tree in a React Context provider.
 *
 * @returns Bound Zustand store hook for toast visibility and configuration.
 *
 * @see {@link ToastState}
 * @see {@link ToastConfig}
 * @see {@link ./toastStore.test.ts Tests}
 *
 * @hook
 *
 * @category Hooks
 *
 * @example
 * ```tsx
 * const isOpen = useToastStore((state) => state.isOpen);
 * // returns boolean visibility state of the active toast
 * ```
 */
export const useToastStore = create<ToastState>(() => ({
	isOpen: false,
	toastConfig: null,
}));

/**
 * Dismisses the active toast notification and clears its configuration after exit animation.
 *
 * @returns Side-effects only.
 *
 * @see {@link useToastStore}
 *
 * @category Utilities
 *
 * @example
 * ```ts
 * closeToast();
 * // closes active toast immediately and clears config after 500ms
 * ```
 */
export function closeToast(): void {
	clearCloseCleanupTimer();
	useToastStore.setState({ isOpen: false });
	closeCleanupTimer = setTimeout(() => {
		useToastStore.setState({ toastConfig: null });
		closeCleanupTimer = null;
	}, 500);
}

/**
 * Displays a toast notification with the provided configuration.
 *
 * @param config - Full toast configuration object.
 *
 * @returns Side-effects only.
 *
 * @see {@link ToastConfig}
 * @see {@link useToastStore}
 *
 * @category Utilities
 *
 * @example
 * ```ts
 * showToast({ title: "Saved", description: "Build exported.", variant: "success" });
 * // opens a success toast in useToastStore
 * ```
 */
export function showToast(config: ToastConfig): void {
	clearCloseCleanupTimer();
	useToastStore.setState({
		isOpen: true,
		toastConfig: {
			...config,
			id: config.id || Date.now().toString(),
		},
	});
}

/**
 * Displays a neutral informational toast notification.
 *
 * @param title - Primary heading text.
 * @param description - Detailed message or React node body.
 * @param [duration] - Optional auto-dismiss delay in milliseconds.
 *
 * @returns Side-effects only.
 *
 * @see {@link showToast}
 *
 * @category Utilities
 *
 * @example
 * ```ts
 * showInfo("Information", "Viewing shared build.");
 * // opens a neutral info toast
 * ```
 */
export const showInfo: ShowToastFn = (title, description, duration) => {
	showToast({ description, duration, title });
};

/**
 * Displays a success-themed toast notification.
 *
 * @param title - Primary heading text.
 * @param description - Detailed message or React node body.
 * @param [duration] - Optional auto-dismiss delay in milliseconds.
 *
 * @returns Side-effects only.
 *
 * @see {@link showToast}
 *
 * @category Utilities
 *
 * @example
 * ```ts
 * showSuccess("Build Saved", "Downloaded snapshot.nms.");
 * // opens a success toast
 * ```
 */
export const showSuccess: ShowToastFn = (title, description, duration) => {
	showToast({ description, duration, title, variant: "success" });
};

/**
 * Displays an error-themed toast notification.
 *
 * @param title - Primary heading text.
 * @param description - Detailed message or React node body.
 * @param [duration] - Optional auto-dismiss delay in milliseconds.
 *
 * @returns Side-effects only.
 *
 * @see {@link showToast}
 *
 * @category Utilities
 *
 * @example
 * ```ts
 * showError("Load Failed", "File could not be parsed.");
 * // opens an error toast
 * ```
 */
export const showError: ShowToastFn = (title, description, duration) => {
	showToast({ description, duration, title, variant: "error" });
};

/**
 * Triggers an error-themed toast notification from non-React modules (such as Slot Restriction rules).
 *
 * @param title - Primary heading text.
 * @param description - Detailed warning or error message.
 * @param [duration] - Optional auto-dismiss delay in milliseconds.
 *
 * @returns Side-effects only.
 *
 * @see {@link showError}
 *
 * @category Utilities
 *
 * @example
 * ```ts
 * showGlobalError("Action Unavailable", "Maximum supercharged slots reached.", 5000);
 * // opens an error toast
 * ```
 */
export const showGlobalError: ShowToastFn = (title, description, duration) => {
	showError(title, description, duration);
};

/**
 * Resets toast state and pending exit timers for test isolation or unmount cleanup.
 *
 * @returns Side-effects only.
 *
 * @example
 * ```ts
 * resetToastStore();
 * // clears active toast and cancels pending exit timer
 * ```
 *
 * @internal
 */
export function resetToastStore(): void {
	clearCloseCleanupTimer();
	useToastStore.setState({ isOpen: false, toastConfig: null });
}
