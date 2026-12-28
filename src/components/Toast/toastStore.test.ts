import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
	closeToast,
	resetToastStore,
	showError,
	showGlobalError,
	showInfo,
	showSuccess,
	showToast,
	useToastStore,
} from "./toastStore";

describe("toastStore", () => {
	beforeEach(() => {
		vi.useFakeTimers();
		resetToastStore();
	});

	afterEach(() => {
		resetToastStore();
		vi.useRealTimers();
	});

	it("shows info, success, error, and global error notifications", () => {
		showInfo("Info", "Details", 3000);
		expect(useToastStore.getState().isOpen).toBe(true);
		expect(useToastStore.getState().toastConfig).toMatchObject({
			description: "Details",
			duration: 3000,
			title: "Info",
		});
		expect(useToastStore.getState().toastConfig?.variant).toBeUndefined();

		showSuccess("Done", "Saved");
		expect(useToastStore.getState().toastConfig).toMatchObject({
			description: "Saved",
			title: "Done",
			variant: "success",
		});

		showError("Oops", "Broken");
		expect(useToastStore.getState().toastConfig).toMatchObject({
			description: "Broken",
			title: "Oops",
			variant: "error",
		});

		showGlobalError("Limit", "Too many slots", 5000);
		expect(useToastStore.getState().toastConfig).toMatchObject({
			description: "Too many slots",
			duration: 5000,
			title: "Limit",
			variant: "error",
		});
	});

	it("closes immediately and clears config after 500ms exit delay", () => {
		showToast({ description: "Body", id: "fixed-id", title: "Title" });
		closeToast();

		expect(useToastStore.getState().isOpen).toBe(false);
		expect(useToastStore.getState().toastConfig?.id).toBe("fixed-id");

		vi.advanceTimersByTime(500);
		expect(useToastStore.getState().toastConfig).toBeNull();
	});
});
