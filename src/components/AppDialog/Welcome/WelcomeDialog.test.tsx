import type { ReactNode } from "react";
import { cloneElement, isValidElement } from "react";
import { Theme } from "@radix-ui/themes";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";

import type * as dialogUtilsModule from "@/utils/system/dialogUtils";
import { sendEvent } from "@/utils/analytics/tracking";

import WelcomeDialog from "./WelcomeDialog";

vi.mock("@/utils/analytics/tracking", () => ({
	sendDeferredEvent: vi.fn(),
	sendEvent: vi.fn(),
}));

vi.mock("@/components/AppDialog/Base/AppDialog", () => ({
	default: ({
		content,
		footer,
		isOpen,
		titleKey,
	}: {
		content?: ReactNode;
		footer?: ReactNode;
		isOpen?: boolean;
		titleKey?: string;
	}) =>
		isOpen ?
			<div
				data-testid="app-dialog"
				role="dialog"
			>
				<h2>{titleKey}</h2>
				<div>{content}</div>
				<div>{footer}</div>
			</div>
		:	null,
}));

interface TransProps {
	children?: ReactNode;
	components?: ReactNode[] | Record<string, ReactNode>;
	i18nKey: string;
}

vi.mock("react-i18next", () => ({
	Trans: ({ children, components, i18nKey }: TransProps) => {
		if (components) {
			const comp =
				Array.isArray(components) ?
					components[0]
				:	(components as Record<string, ReactNode>)[1]
					|| (components as Record<string, ReactNode>).link;

			if (comp && isValidElement(comp)) {
				return (
					<span data-testid={i18nKey}>
						{i18nKey} {cloneElement(comp, undefined, "see the complete instructions")}
					</span>
				);
			}
		}

		return <span data-testid={i18nKey}>{i18nKey || children}</span>;
	},
	useTranslation: () => ({
		t: (key: string) => key,
	}),
}));

const mockOpenDialog = vi.fn();

vi.mock("@/utils/system/dialogUtils", async (importOriginal) => {
	const actual = await importOriginal<typeof dialogUtilsModule>();

	return {
		...actual,
		useDialog: () => ({
			activeDialog: null,
			closeDialog: vi.fn(),
			getDialogHref: vi.fn((dialog: string) => `/${dialog}/?platform=corvette`),
			openDialog: mockOpenDialog,
			sectionToScrollTo: undefined,
		}),
	};
});

describe("WelcomeDialog", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it("does not render or dispatch analytics when closed", () => {
		const onClose = vi.fn();
		render(
			<MemoryRouter>
				<Theme>
					<WelcomeDialog
						isOpen={false}
						onClose={onClose}
					/>
				</Theme>
			</MemoryRouter>,
		);

		expect(screen.queryByTestId("app-dialog")).not.toBeInTheDocument();
		expect(sendEvent).not.toHaveBeenCalled();
	});

	it("dispatches page view analytics with standardized title when open", () => {
		const onClose = vi.fn();
		render(
			<MemoryRouter>
				<Theme>
					<WelcomeDialog
						isOpen={true}
						onClose={onClose}
					/>
				</Theme>
			</MemoryRouter>,
		);

		expect(sendEvent).toHaveBeenCalledWith(
			expect.objectContaining({
				action: "page_view",
				category: "engagement",
				page_title: "dialogs.titles.welcome | appName",
			}),
		);
	});

	it("renders correctly with feature list and footer button", async () => {
		const onClose = vi.fn();
		render(
			<MemoryRouter>
				<Theme>
					<WelcomeDialog
						isOpen={true}
						onClose={onClose}
					/>
				</Theme>
			</MemoryRouter>,
		);

		expect(screen.getByText("dialogs.welcome.description")).toBeInTheDocument();
		const list = screen.getByRole("list");
		expect(list).toBeInTheDocument();
		expect(list).toHaveClass("list-disc", "pl-6");
		expect(screen.getAllByRole("listitem")).toHaveLength(6);
		expect(screen.getByTestId("dialogs.welcome.viewInstructions")).toBeInTheDocument();

		const getStartedButton = screen.getByRole("button", {
			name: "dialogs.welcome.getStarted",
		});
		await userEvent.click(getStartedButton);
		expect(onClose).toHaveBeenCalledTimes(1);
	});

	it("calls onClose and openDialog with localized trailing-slash href when instructions link is clicked", async () => {
		const onClose = vi.fn();
		render(
			<MemoryRouter>
				<Theme>
					<WelcomeDialog
						isOpen={true}
						onClose={onClose}
					/>
				</Theme>
			</MemoryRouter>,
		);

		const link = screen.getByRole("link", { name: "see the complete instructions" });
		expect(link).toHaveAttribute("data-accent-color", "");
		expect(link).toHaveAttribute("href", "/instructions/?platform=corvette");
		expect(link).not.toHaveAttribute("aria-label");
		await userEvent.click(link);

		expect(onClose).toHaveBeenCalled();
		expect(mockOpenDialog).toHaveBeenCalledWith("instructions");
	});
});
