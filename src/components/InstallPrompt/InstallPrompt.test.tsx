import * as Toast from "@radix-ui/react-toast";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ToastRenderer } from "@/components/Toast/ToastRenderer";
import { resetToastStore } from "@/components/Toast/toastStore";

import { INSTALL_PROMPT_DISMISSED_KEY, InstallPrompt, USER_VISIT_KEY } from "./InstallPrompt";

vi.mock("react-i18next", () => ({
	Trans: ({ i18nKey }: { i18nKey: string }) => <span>{i18nKey}</span>,
	useTranslation: () => ({
		t: (key: string, options?: { defaultValue?: string }) => options?.defaultValue ?? key,
	}),
}));

describe("InstallPrompt", () => {
	beforeEach(() => {
		resetToastStore();
		localStorage.clear();
		vi.restoreAllMocks();
	});

	afterEach(() => {
		cleanup();
		resetToastStore();
		localStorage.clear();
		vi.unstubAllGlobals();
		vi.restoreAllMocks();
	});

	const renderComponent = () =>
		render(
			<Toast.Provider>
				<InstallPrompt />
				<ToastRenderer />
				<Toast.Viewport />
			</Toast.Provider>,
		);

	it("should record first visit in localStorage and not show any prompt", () => {
		expect(localStorage.getItem(USER_VISIT_KEY)).toBeNull();

		renderComponent();

		expect(localStorage.getItem(USER_VISIT_KEY)).toBe("true");
		expect(screen.queryByRole("status")).not.toBeInTheDocument();
	});

	it("should not prompt if already running in standalone mode", () => {
		localStorage.setItem(USER_VISIT_KEY, "true");

		vi.stubGlobal("window", {
			...window,
			matchMedia: (query: string) => ({
				matches: query === "(display-mode: standalone)",
			}),
		});

		renderComponent();

		expect(screen.queryByRole("status")).not.toBeInTheDocument();
	});

	it("should not prompt if previously dismissed", () => {
		localStorage.setItem(USER_VISIT_KEY, "true");
		localStorage.setItem(INSTALL_PROMPT_DISMISSED_KEY, "true");

		renderComponent();

		expect(screen.queryByRole("status")).not.toBeInTheDocument();
	});

	it("should show iOS instructions for return visitors on iOS Safari", () => {
		localStorage.setItem(USER_VISIT_KEY, "true");

		vi.stubGlobal("navigator", {
			userAgent:
				"Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1",
		});

		renderComponent();

		expect(screen.getByText("installPrompt.iosInstructions")).toBeInTheDocument();
		expect(localStorage.getItem(INSTALL_PROMPT_DISMISSED_KEY)).toBe("true");
	});

	it("should not show prompt for return visitors on non-iOS browsers (delegating to native browser install)", () => {
		localStorage.setItem(USER_VISIT_KEY, "true");

		// Android Chrome user agent
		vi.stubGlobal("navigator", {
			userAgent:
				"Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.6367.113 Mobile Safari/537.36",
		});

		renderComponent();

		expect(screen.queryByRole("status")).not.toBeInTheDocument();
	});
});
