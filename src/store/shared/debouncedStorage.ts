import type { StorageValue } from "zustand/middleware";

import { Logger } from "@/utils/system/monitoring";

/**
 * Asynchronous storage setter accepted by {@link debounceSetItem}.
 *
 * @template T - Persisted store slice shape.
 */
type SetItemFunction<T> = (name: string, value: StorageValue<T>) => Promise<void>;

/**
 * Creates a debounced `localStorage` setter wrapper for Zustand persist adapters.
 *
 * @remarks
 * Buffers rapid consecutive store mutations (such as mass grid edits or checkbox toggles)
 * into a single asynchronous write after `msToWait` milliseconds of inactivity.
 * No-ops gracefully during non-browser (SSR/SSG) execution.
 *
 * @template T - Persisted store slice shape.
 *
 * @param setItemFn - Underlying asynchronous storage writer.
 * @param msToWait - Debounce window in milliseconds.
 * @param errorLabel - Contextual error message logged if the write rejects.
 *
 * @returns Debounced setter compatible with Zustand's `PersistStorage.setItem`.
 *
 * @category State
 *
 * @example
 * ```ts
 * const setItem = debounceSetItem(async (name, value) => {
 *   safeSetItem(name, JSON.stringify(value));
 * }, 500, "Failed to save state");
 * // returns debounced PersistStorage.setItem function
 * ```
 */
export function debounceSetItem<T>(
	setItemFn: SetItemFunction<T>,
	msToWait: number,
	errorLabel: string = "Failed to save to localStorage",
): SetItemFunction<T> {
	let timeoutId: null | number = null;

	return (name: string, value: StorageValue<T>): Promise<void> => {
		if (typeof window === "undefined") {
			return Promise.resolve();
		}

		if (timeoutId !== null) {
			clearTimeout(timeoutId);
		}

		timeoutId = window.setTimeout(() => {
			void (async () => {
				try {
					await setItemFn(name, value);
				} catch (e) {
					Logger.error(errorLabel, e);
				}
			})();
		}, msToWait);

		return Promise.resolve();
	};
}
