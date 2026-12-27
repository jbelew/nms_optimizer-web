import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
	__resetScrollGridIntoViewRef,
	gridContainerRef,
	registerToolbarForceShow,
	scrollGridIntoView,
} from "./scrollGridIntoView";

describe("scrollGridIntoView", () => {
	const scrollToMock = vi.fn();
	let activeWidth = 375;

	beforeEach(() => {
		vi.clearAllMocks();
		__resetScrollGridIntoViewRef();
		activeWidth = 375;

		Object.defineProperty(window, "scrollTo", {
			configurable: true,
			value: scrollToMock,
			writable: true,
		});
		Object.defineProperty(window, "matchMedia", {
			configurable: true,
			value: vi.fn((query: string) => {
				const match = /min-width:\s*(\d+)px/.exec(query);
				const minWidth = match ? Number(match[1]) : 0;

				return {
					addEventListener: vi.fn(),
					matches: activeWidth >= minWidth,
					media: query,
					removeEventListener: vi.fn(),
				};
			}),
			writable: true,
		});
		vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
			cb(0);

			return 1;
		});
	});

	afterEach(() => {
		__resetScrollGridIntoViewRef();
		vi.unstubAllGlobals();
	});

	it("skips scrolling on large screens when skipOnLargeScreens is true", () => {
		activeWidth = 1280;
		const el = document.createElement("div");
		gridContainerRef.current = el;

		scrollGridIntoView({ skipOnLargeScreens: true });
		expect(scrollToMock).not.toHaveBeenCalled();
	});

	it("applies the small-viewport offset and reveals the mobile toolbar before scrolling", () => {
		activeWidth = 375;
		const forceShow = vi.fn();
		const el = document.createElement("div");
		vi.spyOn(el, "getBoundingClientRect").mockReturnValue({
			bottom: 200,
			height: 100,
			left: 0,
			right: 300,
			toJSON: () => ({}),
			top: 140,
			width: 300,
			x: 0,
			y: 140,
		});
		gridContainerRef.current = el;
		registerToolbarForceShow(forceShow);

		scrollGridIntoView({ skipOnLargeScreens: true });

		expect(forceShow).toHaveBeenCalledTimes(1);
		expect(scrollToMock).toHaveBeenCalledWith({ behavior: "smooth", top: 100 });
	});

	it("uses zero offset on viewports >= 640px", () => {
		activeWidth = 768;
		const el = document.createElement("div");
		vi.spyOn(el, "getBoundingClientRect").mockReturnValue({
			bottom: 200,
			height: 100,
			left: 0,
			right: 300,
			toJSON: () => ({}),
			top: 140,
			width: 300,
			x: 0,
			y: 140,
		});
		gridContainerRef.current = el;

		scrollGridIntoView({ skipOnLargeScreens: false });
		expect(scrollToMock).toHaveBeenCalledWith({ behavior: "smooth", top: 140 });
	});
});
