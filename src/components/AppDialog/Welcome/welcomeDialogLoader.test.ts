import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import * as browserEnvironment from "@/utils/browser/environment";

import { shouldPreloadWelcomeDialog } from "./welcomeDialogLoader";

describe("shouldPreloadWelcomeDialog", () => {
	beforeEach(() => {
		localStorage.clear();
		window.history.replaceState({}, "", "/");
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("returns true for first-time non-bot visitors on root and localized workspace routes", () => {
		expect(shouldPreloadWelcomeDialog()).toBe(true);

		window.history.replaceState({}, "", "/de/");
		expect(shouldPreloadWelcomeDialog()).toBe(true);
	});

	it("returns false for returning visitors, bots, and Routed Dialog paths", () => {
		localStorage.setItem("userVisited", "true");
		expect(shouldPreloadWelcomeDialog()).toBe(false);

		localStorage.removeItem("userVisited");
		vi.spyOn(browserEnvironment, "isBot").mockReturnValue(true);
		expect(shouldPreloadWelcomeDialog()).toBe(false);
		vi.restoreAllMocks();

		window.history.replaceState({}, "", "/instructions/");
		expect(shouldPreloadWelcomeDialog()).toBe(false);

		window.history.replaceState({}, "", "/es/about/");
		expect(shouldPreloadWelcomeDialog()).toBe(false);
	});
});
