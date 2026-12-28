import React from "react";
import * as Toast from "@radix-ui/react-toast";
import { Theme } from "@radix-ui/themes";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ToastRenderer } from "./ToastRenderer";
import { resetToastStore, showInfo, useToastStore } from "./toastStore";

vi.mock("react-i18next", () => ({
	useTranslation: () => ({
		t: (key: string) => (key === "common.dismiss" ? "Dismiss" : key),
	}),
}));

describe("ToastRenderer", () => {
	beforeEach(() => {
		resetToastStore();
	});

	afterEach(() => {
		cleanup();
		resetToastStore();
	});

	const renderInStrictMode = () =>
		render(
			<React.StrictMode>
				<Theme>
					<Toast.Provider>
						<ToastRenderer />
						<Toast.Viewport />
					</Toast.Provider>
				</Theme>
			</React.StrictMode>,
		);

	it("preserves a toast queued before ToastRenderer mounts in StrictMode", () => {
		showInfo("Information", "You are viewing a Shared Grid.");

		renderInStrictMode();

		expect(useToastStore.getState().isOpen).toBe(true);
		expect(screen.getByText("Information")).toBeInTheDocument();
		expect(screen.getByText("You are viewing a Shared Grid.")).toBeInTheDocument();
	});

	it("closes the toast when the dismiss button is clicked", () => {
		showInfo("Information", "You are viewing a Shared Grid.");

		renderInStrictMode();

		fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));

		expect(useToastStore.getState().isOpen).toBe(false);
	});
});
