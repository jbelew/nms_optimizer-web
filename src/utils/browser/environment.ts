/**
 * Browser and environment utility module.
 *
 * @remarks
 * This module provides utilities for detecting browser features, environment properties,
 * and safe interaction with browser APIs like `localStorage`.
 *
 * @category Utilities
 */

import { Logger } from "@/utils/system/monitoring";

/**
 * A regex pattern matching the User-Agent strings of common web crawlers and bots.
 *
 * @remarks
 * This list covers major search engine crawlers (Googlebot, Bingbot, etc.) as well as
 * generic headless browser and bot indicators.
 *
 * @category Utilities
 */
const BOT_USER_AGENT_PATTERN =
	/bot|crawl|spider|slurp|mediapartners|facebookexternalhit|ia_archiver|googlebot|google-inspectiontool|google-read-aloud|googleother|storebot-google|adsbot-google|apis-google|lighthouse|chrome-lighthouse|pingdom|uptime|speedcurve|headless|phantom|webdriver|pinterest|whatsapp|twitterbot|linkedinbot|embedly|quora|outbrain|rogerbot|bufferbot|duckduckbot|semrushbot|ahrefsbot|mj12bot|dotbot|archive\.org|baidu/i;

/**
 * A regex pattern matching automated or headless browser brand tokens in `navigator.userAgentData.brands`.
 *
 * @category Utilities
 */
const BOT_BRAND_PATTERN = /headless|lighthouse|phantom|webdriver/i;

/**
 * Detects whether the current visitor is likely a bot or web crawler.
 *
 * @remarks
 * Uses heuristics including `navigator.webdriver`, the `window.wrsParams`
 * Google Web Rendering Service global, the `.is-bot` CSS class on the document
 * root, `navigator.userAgentData.brands` client hints, and User-Agent string
 * matching against known bot signatures.
 *
 * This check is used to suppress non-essential UI (like Welcome dialogs) for
 * automated visitors to improve SEO and prevent unwanted interactions.
 * **Note: This is not a security-critical check.**
 *
 * @returns `true` if the visitor is likely a bot, false otherwise.
 *
 * @see {@link ./environment.test.ts Unit Tests}
 *
 * @category Utilities
 *
 * @example
 * ```ts
 * if (isBot()) {
 *   console.log("Welcome dialog suppressed for crawler.");
 * }
 * // returns true if bot
 * ```
 */
export function isBot(): boolean {
	// 1. Explicit webdriver flag or Google Web Rendering Service (wrsParams) global
	if (
		(typeof navigator !== "undefined" && navigator.webdriver)
		|| (typeof window !== "undefined" && "wrsParams" in window)
	) {
		return true;
	}

	// 2. Class added by index.html early bot detection script
	if (typeof document !== "undefined" && document.documentElement?.classList.contains("is-bot")) {
		return true;
	}

	// 3. User-Agent Client Hints (survives UA string overrides in Chromium/Lighthouse)
	if (typeof navigator !== "undefined" && "userAgentData" in navigator) {
		const uaData = (
			navigator as Navigator & {
				userAgentData?: { brands?: Array<{ brand?: string }> };
			}
		).userAgentData;

		if (
			uaData?.brands?.some(
				(b) => typeof b.brand === "string" && BOT_BRAND_PATTERN.test(b.brand),
			)
		) {
			return true;
		}
	}

	// 4. User-Agent pattern matching
	if (typeof navigator !== "undefined" && typeof navigator.userAgent === "string") {
		return BOT_USER_AGENT_PATTERN.test(navigator.userAgent);
	}

	return false;
}

/**
 * Checks if the current device is a touch-enabled device.
 *
 * @remarks
 * This utility uses the `ontouchstart` event property and `navigator.maxTouchPoints`
 * to determine if the hardware supports touch interaction.
 *
 * @returns `true` if the device supports touch, otherwise `false`.
 *
 * @category Utilities
 *
 * @example
 * ```ts
 * const supportsTouch = isTouchDevice();
 * // returns boolean
 * ```
 */
export const isTouchDevice = (): boolean => {
	if (typeof window === "undefined") return false;

	return (
		"ontouchstart" in window
		|| (typeof navigator !== "undefined" && navigator.maxTouchPoints > 0)
	);
};

/**
 * Checks if the application is currently running in standalone (PWA) mode.
 *
 * @remarks
 * Detects standalone mode via the standard CSS media query `(display-mode: standalone)`
 * and the iOS-specific `navigator.standalone` property.
 *
 * @returns `true` if running as an installed PWA in standalone mode, otherwise `false`.
 *
 * @see {@link ./environment.test.ts Unit Tests}
 *
 * @category Utilities
 *
 * @example
 * ```ts
 * const standalone = isStandalone();
 * // returns boolean
 * ```
 */
export const isStandalone = (): boolean => {
	if (typeof window === "undefined") return false;

	const isDisplayStandalone =
		typeof window.matchMedia === "function"
		&& window.matchMedia("(display-mode: standalone)").matches;

	const isIosStandalone =
		typeof navigator !== "undefined"
		&& "standalone" in navigator
		&& Boolean((navigator as unknown as { standalone?: boolean }).standalone);

	return Boolean(isDisplayStandalone || isIosStandalone);
};

/**
 * Checks if the current browser environment is Safari on iOS/iPadOS.
 *
 * @remarks
 * Uses user agent sniffing and touch point detection (for iPads running desktop UA)
 * while excluding non-Safari browsers (Chrome, Edge, CriOS, etc.).
 *
 * @returns `true` if current browser is Safari on iOS/iPadOS, otherwise `false`.
 *
 * @see {@link ./environment.test.ts Unit Tests}
 *
 * @category Utilities
 *
 * @example
 * ```ts
 * const isSafari = isIosSafari();
 * // returns boolean
 * ```
 */
export const isIosSafari = (): boolean => {
	if (typeof navigator === "undefined") return false;

	const ua = navigator.userAgent || "";
	const isIos =
		/iphone|ipad|ipod/i.test(ua)
		|| (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

	const isSafari = /safari/i.test(ua) && !/chrome|crios|android|edg|edgios|fxios|opr\//i.test(ua);

	return Boolean(isIos && isSafari);
};

/**
 * Safely retrieves an item from `localStorage`.
 *
 * @remarks
 * Guards against SSR environments and storage quota or privacy-mode exceptions by returning `null`.
 *
 * @param key - The key to retrieve. **Must not be empty.**
 *
 * @returns The stored string value, or `null` if not found or access is blocked.
 *
 * @see {@link safeSetItem}
 * @see {@link safeRemoveItem}
 *
 * @category Utilities
 *
 * @example
 * const theme = safeGetItem("app_theme");
 */
export const safeGetItem = (key: string): null | string => {
	try {
		if (typeof window !== "undefined" && window.localStorage) {
			return localStorage.getItem(key);
		}
	} catch (e) {
		Logger.warn(
			`Storage: Failed to get item "${key}" from localStorage`,
			{ error: e, key },
			true,
		);
	}

	return null;
};

/**
 * Safely stores an item in `localStorage`.
 *
 * @remarks
 * Returns `false` instead of throwing when storage is unavailable or quota is exceeded.
 *
 * @param key - The key to set. **Must not be empty.**
 * @param value - The string value to store.
 *
 * @returns `true` if the item was successfully saved, otherwise `false`.
 *
 * @see {@link safeGetItem}
 *
 * @category Utilities
 *
 * @example
 * const success = safeSetItem("user_id", "12345");
 */
export const safeSetItem = (key: string, value: string): boolean => {
	try {
		if (typeof window !== "undefined" && window.localStorage) {
			localStorage.setItem(key, value);

			return true;
		}
	} catch (e) {
		Logger.warn(
			`Storage: Failed to set item "${key}" in localStorage`,
			{ error: e, key },
			true,
		);
	}

	return false;
};

/**
 * Safely removes an item from `localStorage`.
 *
 * @remarks
 * Swallows storage access errors and reports success as a boolean so cleanup paths remain resilient.
 *
 * @param key - The key to remove. **Must not be empty.**
 *
 * @returns `true` if the item was successfully removed, otherwise `false`.
 *
 * @see {@link safeGetItem}
 *
 * @category Utilities
 *
 * @example
 * safeRemoveItem("temp_session");
 */
export const safeRemoveItem = (key: string): boolean => {
	try {
		if (typeof window !== "undefined" && window.localStorage) {
			localStorage.removeItem(key);

			return true;
		}
	} catch (e) {
		Logger.warn(
			`Storage: Failed to remove item "${key}" from localStorage`,
			{ error: e, key },
			true,
		);
	}

	return false;
};

/**
 * Safely clears all items from `localStorage`.
 *
 * @remarks
 * Guards against unavailable or restricted storage and logs failures without throwing.
 *
 * @returns `true` if the storage was successfully cleared, otherwise `false`.
 *
 * @see {@link safeRemoveItem}
 *
 * @category Utilities
 *
 * @example
 * safeClear();
 */
export const safeClear = (): boolean => {
	try {
		if (typeof window !== "undefined" && window.localStorage) {
			localStorage.clear();

			return true;
		}
	} catch (e) {
		Logger.warn("Storage: Failed to clear localStorage", { error: e }, true);
	}

	return false;
};
