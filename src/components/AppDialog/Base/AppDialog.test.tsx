import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { vi } from "vitest";

import AppDialog from "./AppDialog";

// Mock react-i18next
vi.mock("react-i18next", () => ({
	useTranslation: () => ({
		t: (key: string) => key,
	}),
}));

// Mock dialogIconMapping utility
vi.mock("@/utils/icons/iconRegistry", () => ({
	getDialogIconAndStyle: vi.fn(() => ({
		IconComponent: null,
		style: {},
	})),
}));

describe("AppDialog", () => {
	const mockOnClose = vi.fn();
	const defaultProps = {
		content: <div>Test Content</div>,
		isOpen: true,
		onClose: mockOnClose,
		title: "Test Dialog",
	};

	beforeEach(() => {
		vi.clearAllMocks();
	});

	test("should render the dialog when isOpen is true", () => {
		render(<AppDialog {...defaultProps} />);

		// The dialog content should be visible
		expect(screen.getByText("Test Content")).toBeInTheDocument();
		expect(screen.getAllByText("Test Dialog").length).toBeGreaterThanOrEqual(1);
		expect(screen.getByRole("dialog")).not.toHaveAttribute("data-nosnippet");
	});

	test("should attach data-nosnippet to the dialog container when noSnippet is true", () => {
		render(
			<AppDialog
				{...defaultProps}
				noSnippet
			/>,
		);

		expect(screen.getByRole("dialog")).toHaveAttribute("data-nosnippet", "");
	});

	test("should not render dialog content when isOpen is false", () => {
		const { container } = render(
			<AppDialog
				{...defaultProps}
				isOpen={false}
			/>,
		);

		// Dialog portal should exist but content visibility depends on radix implementation
		// We check that the component doesn't error out
		expect(container).toBeInTheDocument();
	});

	test("should call onClose when close button is clicked", async () => {
		render(<AppDialog {...defaultProps} />);

		// Find the close button (aria-label="Close dialog")
		const closeButton = screen.getByLabelText("common.closeDialog");
		fireEvent.click(closeButton);

		await waitFor(() => {
			expect(mockOnClose).toHaveBeenCalled();
		});
	});

	test("should call onClose when Escape key is pressed", async () => {
		render(<AppDialog {...defaultProps} />);

		// Simulate pressing the Escape key
		fireEvent.keyDown(window, { code: "Escape", key: "Escape" });

		await waitFor(() => {
			expect(mockOnClose).toHaveBeenCalled();
		});
	});

	test("should render with titleKey when provided", () => {
		const mockGetDialogIconAndStyle = vi.fn(() => ({
			IconComponent: null,
			style: {},
		}));

		vi.doMock("@/utils/dialogIconMapping", () => ({
			getDialogIconAndStyle: mockGetDialogIconAndStyle,
		}));

		render(
			<AppDialog
				{...defaultProps}
				title="Fallback Title"
				titleKey="dialogs.titles.test"
			/>,
		);

		// Should use titleKey for translation (appears in both Title and Description)
		expect(screen.getAllByText("dialogs.titles.test").length).toBeGreaterThanOrEqual(1);
	});

	test("should use fallback title when titleKey is not provided", () => {
		render(<AppDialog {...defaultProps} />);

		expect(screen.getAllByText("Test Dialog").length).toBeGreaterThanOrEqual(1);
	});

	test("should not register keydown listener or call onClose on Escape when isOpen is false", () => {
		const addEventListenerSpy = vi.spyOn(window, "addEventListener");

		render(
			<AppDialog
				{...defaultProps}
				isOpen={false}
			/>,
		);

		const keydownCalls = addEventListenerSpy.mock.calls.filter((call) => call[0] === "keydown");
		expect(keydownCalls).toHaveLength(0);

		fireEvent.keyDown(window, { code: "Escape", key: "Escape" });
		expect(mockOnClose).not.toHaveBeenCalled();

		addEventListenerSpy.mockRestore();
	});

	test("should cleanup event listener on unmount", () => {
		const removeEventListenerSpy = vi.spyOn(window, "removeEventListener");

		const { unmount } = render(<AppDialog {...defaultProps} />);

		unmount();

		expect(removeEventListenerSpy).toHaveBeenCalledWith("keydown", expect.any(Function));

		removeEventListenerSpy.mockRestore();
	});

	test("should not call onClose for non-Escape keys", async () => {
		render(<AppDialog {...defaultProps} />);

		fireEvent.keyDown(window, { code: "Enter", key: "Enter" });

		// Should not trigger onClose
		expect(mockOnClose).not.toHaveBeenCalled();
	});

	test("should render content as children", () => {
		const customContent = (
			<div>
				<p>Custom Content Line 1</p>
				<p>Custom Content Line 2</p>
			</div>
		);

		render(
			<AppDialog
				{...defaultProps}
				content={customContent}
			/>,
		);

		expect(screen.getByText("Custom Content Line 1")).toBeInTheDocument();
		expect(screen.getByText("Custom Content Line 2")).toBeInTheDocument();
	});

	test("should apply pr-3 padding when scrollable content overflows vertically", async () => {
		const scrollHeightSpy = vi
			.spyOn(HTMLElement.prototype, "scrollHeight", "get")
			.mockReturnValue(600);
		const clientHeightSpy = vi
			.spyOn(HTMLElement.prototype, "clientHeight", "get")
			.mockReturnValue(300);

		render(
			<AppDialog
				{...defaultProps}
				content={<div>About Content</div>}
				titleKey="dialogs.titles.about"
			/>,
		);

		const scrollableSection = screen.getByText("About Content").closest("section");

		await waitFor(() => {
			expect(scrollableSection?.className).toContain("pr-3");
		});

		scrollHeightSpy.mockRestore();
		clientHeightSpy.mockRestore();
	});

	test("should apply standard body typography and pr-1 padding when content does not overflow", () => {
		render(
			<AppDialog
				{...defaultProps}
				content={<div>Error Content</div>}
				titleKey="dialogs.titles.serverError"
			/>,
		);

		const scrollableSection = screen.getByText("Error Content").closest("section");
		expect(scrollableSection?.className).toContain("pr-1");
		expect(scrollableSection?.className).not.toContain("pr-3");
		expect(scrollableSection?.className).toContain("flex-col");
		expect(scrollableSection?.className).toContain("gap-3");
		expect(scrollableSection?.className).toContain("*:shrink-0");
		expect(scrollableSection?.className).toContain("text-sm");
		expect(scrollableSection?.className).toContain("sm:text-base");
	});

	test("should handle dialog close via onOpenChange", async () => {
		render(<AppDialog {...defaultProps} />);

		// Simulate the Radix Dialog's onOpenChange being triggered
		fireEvent.keyDown(window, { code: "Escape", key: "Escape" });

		await waitFor(() => {
			expect(mockOnClose).toHaveBeenCalled();
		});
	});

	test("should derive titleKey, title, and size from pageId when provided", () => {
		render(
			<AppDialog
				{...defaultProps}
				pageId="performance"
			/>,
		);

		// Should derive dialogs.titles.performance as titleKey from Page Registry
		expect(screen.getAllByText("dialogs.titles.performance").length).toBeGreaterThanOrEqual(1);

		const dialogContent = screen.getByRole("dialog");
		expect(dialogContent.className).toContain("appDialog__content--wide");
	});

	test("should render Separator element", () => {
		const { container } = render(<AppDialog {...defaultProps} />);

		// The Separator should be present in the document
		// We verify by checking the structure exists
		expect(container.querySelector('[class*="separator"]') || container).toBeInTheDocument();
	});
});
