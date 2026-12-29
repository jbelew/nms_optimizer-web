import { Theme } from "@radix-ui/themes";
import { act, render, renderHook, screen } from "@testing-library/react";
import { I18nextProvider } from "react-i18next";
import { MemoryRouter, useLocation } from "react-router-dom";
import { beforeEach, describe, expect, it } from "vitest";

import i18n from "@/test/i18n";

import {
	buildLocalizedPath,
	buildRoutedDialogHref,
	getActiveDialogFromPathname,
	isPlainLeftClick,
	sanitizeSearchParams,
	useDialog,
} from "./dialogUtils";

const wrapperFor =
	(initialEntries: string[]) =>
	({ children }: { children: React.ReactNode }) => (
		<I18nextProvider i18n={i18n}>
			<MemoryRouter initialEntries={initialEntries}>
				<Theme>{children}</Theme>
			</MemoryRouter>
		</I18nextProvider>
	);

describe("dialogUtils", () => {
	beforeEach(async () => {
		await i18n.changeLanguage("en");
	});

	it("builds normalized trailing-slash localized paths omitting /en/", () => {
		expect(buildLocalizedPath("/es/instructions/", "fr")).toBe("/fr/instructions/");
		expect(buildLocalizedPath("/es/instructions", "en")).toBe("/instructions/");
		expect(buildLocalizedPath("/", "de")).toBe("/de/");
		expect(buildLocalizedPath("/about", "en-US")).toBe("/about/");
	});

	it("sanitizes query parameters and strips orphaned grid parameters", () => {
		expect(sanitizeSearchParams("?platform=corvette&utm_source=reddit&ref=abc")).toBe(
			"?platform=corvette",
		);
		expect(sanitizeSearchParams("?grid=v1:abc")).toBe("");
		expect(sanitizeSearchParams("?platform=corvette&grid=v1:abc&utm_medium=social")).toBe(
			"?platform=corvette&grid=v1%3Aabc",
		);
		expect(sanitizeSearchParams("?")).toBe("");
		expect(sanitizeSearchParams("")).toBe("");
	});

	it("builds canonical Routed Dialog hrefs omitting standalone ?platform= while preserving Shared Grid params", () => {
		expect(buildRoutedDialogHref("about", "es", "?platform=corvette&utm_source=x")).toBe(
			"/es/about/",
		);
		expect(buildRoutedDialogHref("instructions", "en", "?platform=solar")).toBe(
			"/instructions/",
		);
		expect(
			buildRoutedDialogHref("about", "es", "?platform=corvette&grid=v1:abc&utm_source=x"),
		).toBe("/es/about/?platform=corvette&grid=v1%3Aabc");
	});

	it("resolves active dialog IDs from localized pathnames", () => {
		expect(getActiveDialogFromPathname("/fr/about/")).toBe("about");
		expect(getActiveDialogFromPathname("/instructions")).toBe("instructions");
		expect(getActiveDialogFromPathname("/es/")).toBeNull();
		expect(getActiveDialogFromPathname("/")).toBeNull();
	});

	it("detects unmodified primary left clicks accurately", () => {
		expect(
			isPlainLeftClick({
				altKey: false,
				button: 0,
				ctrlKey: false,
				defaultPrevented: false,
				metaKey: false,
				shiftKey: false,
			}),
		).toBe(true);
		expect(
			isPlainLeftClick({
				altKey: false,
				button: 0,
				ctrlKey: true,
				defaultPrevented: false,
				metaKey: false,
				shiftKey: false,
			}),
		).toBe(false);
		expect(
			isPlainLeftClick({
				altKey: false,
				button: 1,
				ctrlKey: false,
				defaultPrevented: false,
				metaKey: false,
				shiftKey: false,
			}),
		).toBe(false);
	});

	it("opens, passes section via location.state, and closes Routed Dialogs without DialogProvider", () => {
		const { result } = renderHook(() => useDialog(), {
			wrapper: wrapperFor(["/?platform=corvette"]),
		});

		expect(result.current.activeDialog).toBeNull();
		expect(result.current.sectionToScrollTo).toBeUndefined();

		act(() => {
			result.current.openDialog("instructions", { section: "supercharged" });
		});

		expect(result.current.activeDialog).toBe("instructions");
		expect(result.current.sectionToScrollTo).toBe("supercharged");

		act(() => {
			result.current.closeDialog();
		});

		expect(result.current.activeDialog).toBeNull();
		expect(result.current.sectionToScrollTo).toBeUndefined();
	});

	it("renders clean localized instructions hrefs without standalone ?platform= and preserves Shared Grid params on RoutedDialogLink", async () => {
		await i18n.changeLanguage("es");

		const Probe = () => {
			const loc = useLocation();
			const { getDialogHref } = useDialog();

			return (
				<a
					data-testid="probe"
					href={getDialogHref("instructions")}
				>
					{loc.pathname}
				</a>
			);
		};

		const { unmount } = render(<Probe />, {
			wrapper: wrapperFor(["/es/?platform=corvette"]),
		});

		expect(screen.getByTestId("probe")).toHaveAttribute("href", "/es/instructions/");
		unmount();

		render(<Probe />, {
			wrapper: wrapperFor(["/es/?platform=corvette&grid=v1:abc"]),
		});

		expect(screen.getByTestId("probe")).toHaveAttribute(
			"href",
			"/es/instructions/?platform=corvette&grid=v1%3Aabc",
		);
	});
});
