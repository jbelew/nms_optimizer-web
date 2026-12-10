/**
 * @file ErrorBoundary, RouteError, ErrorContent, and ErrorDisplay unit tests.
 */

import type { ErrorInfo, FC } from "react";
import { Suspense } from "react";
import { render, screen, waitFor } from "@testing-library/react";
import { useRouteError } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useBreakpoint } from "@/hooks/useBreakpoint/useBreakpoint";
import * as analytics from "@/utils/analytics/tracking";
import { lifecycleCoordinator } from "@/utils/system/lifecycleCoordinator";

import ErrorBoundary, { ErrorContent, ErrorDisplay, RouteError } from "./ErrorBoundary";

// Mock splash screen runtime
vi.mock("vite-plugin-splash-screen/runtime", () => ({
	hideSplashScreen: vi.fn(),
}));

// Mock React Router hook
vi.mock("react-router-dom", () => ({
	useRouteError: vi.fn(),
}));

// Mock useBreakpoint hook
vi.mock("@/hooks/useBreakpoint/useBreakpoint", () => ({
	useBreakpoint: vi.fn(),
}));

/**
 * Test component that throws an error.
 *
 * @example Test usage
 * ```tsx
 * <ThrowError shouldThrow={true} />
 * ```
 */
const ThrowError: FC<{ shouldThrow?: boolean }> = ({ shouldThrow = true }) => {
	if (shouldThrow) {
		throw new Error("Test error from child component");
	}

	return <div>Child rendered successfully</div>;
};

/**
 * Test component that renders safely.
 *
 * @example Test usage
 * ```tsx
 * <SafeComponent />
 * ```
 */
const SafeComponent: FC = () => <div>Safe component</div>;

const removeRobotsMetas = (): void => {
	document.head.querySelectorAll('meta[name="robots"]').forEach((el) => {
		el.remove();
	});
};

const renderChunkErrorContent = () => {
	const chunkError = new Error("Chunk crash");
	chunkError.stack = "Error: Chunk crash\n    at LazyDialog (/build/chunk-abc123.js:1:420)";

	return render(
		<ErrorContent
			error={chunkError}
			errorInfo={{
				componentStack: "\n    at GridTable (/build/entry-xyz789.js:12:34)",
			}}
			variant="page"
		/>,
	);
};

describe("ErrorBoundary", () => {
	const originalUserAgent = navigator.userAgent;

	beforeEach(() => {
		// Suppress console errors during tests
		vi.spyOn(console, "error").mockImplementation(() => {});
		vi.spyOn(console, "log").mockImplementation(() => {});
		vi.spyOn(analytics, "sendEvent").mockImplementation(async () => {});
	});

	afterEach(() => {
		Object.defineProperty(navigator, "userAgent", {
			configurable: true,
			value: originalUserAgent,
		});
		document.documentElement.classList.remove("is-bot");
		removeRobotsMetas();
		vi.restoreAllMocks();
	});

	describe("bot vs. human stack trace rendering", () => {
		const ThrowChunkError: FC = () => {
			const err = new Error("Chunk crash");
			err.stack = "Error: Chunk crash\n    at ThrowChunkError (/build/chunk-abc123.js:1:420)";
			throw err;
		};

		it("omits raw stack trace and componentStack code blocks for bot user-agents while keeping heading and recovery actions", () => {
			Object.defineProperty(navigator, "userAgent", {
				configurable: true,
				value: "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
			});

			const { unmount } = render(
				<ErrorBoundary>
					<ThrowChunkError />
				</ErrorBoundary>,
			);

			expect(screen.getByText("errorContent.boundaryError")).toBeInTheDocument();
			expect(screen.getByText("Chunk crash")).toBeInTheDocument();
			expect(
				screen.getByRole("button", { name: "errorContent.clearAndReload" }),
			).toBeInTheDocument();
			expect(screen.getByRole("button", { name: "common.reload" })).toBeInTheDocument();

			expect(screen.queryByText("errorDisplay.stackTraceLabel")).not.toBeInTheDocument();
			expect(document.body.textContent).not.toContain("/build/chunk-abc123.js");
			expect(document.body.textContent).not.toContain("ThrowChunkError");

			unmount();

			renderChunkErrorContent();

			expect(document.body.textContent).not.toContain("/build/chunk-abc123.js");
			expect(document.body.textContent).not.toContain("/build/entry-xyz789.js");
		});

		it("renders full error stack trace and componentStack for human browser sessions", () => {
			Object.defineProperty(navigator, "userAgent", {
				configurable: true,
				value: "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/135.0.0.0 Safari/537.36",
			});

			renderChunkErrorContent();

			expect(screen.getByText("errorDisplay.stackTraceLabel")).toBeInTheDocument();
			expect(document.body.textContent).toContain("/build/chunk-abc123.js:1:420");
			expect(document.body.textContent).toContain("/build/entry-xyz789.js:12:34");
		});
	});

	describe("robots metadata lifecycle", () => {
		afterEach(() => {
			window.history.replaceState({}, "", "/");
		});

		it("omits noindex on canonical indexable routes while marking error UI data-nosnippet", () => {
			window.history.replaceState({}, "", "/about/");
			expect(document.head.querySelector('meta[name="robots"]')).toBeNull();

			const { container } = render(
				<ErrorBoundary>
					<ThrowError shouldThrow={true} />
				</ErrorBoundary>,
			);

			expect(document.head.querySelector('meta[name="robots"]')).toBeNull();
			expect(container.querySelector(".error-content")).toHaveAttribute("data-nosnippet");
		});

		it("injects noindex, nofollow into document.head on non-indexable or unknown routes and removes it on unmount", () => {
			window.history.replaceState({}, "", "/unknown-route");
			expect(document.head.querySelector('meta[name="robots"]')).toBeNull();

			const { unmount } = render(
				<ErrorBoundary>
					<ThrowError shouldThrow={true} />
				</ErrorBoundary>,
			);

			const robotsMeta = document.head.querySelector('meta[name="robots"]');
			expect(robotsMeta).not.toBeNull();
			expect(robotsMeta).toHaveAttribute("content", "noindex, nofollow");

			unmount();

			expect(document.head.querySelector('meta[name="robots"]')).toBeNull();
		});

		it("injects noindex, nofollow for custom fallback on non-indexable routes and omits it on indexable routes", () => {
			window.history.replaceState({}, "", "/unknown-route");
			const { unmount } = render(
				<ErrorBoundary fallback={<div>Custom crash fallback</div>}>
					<ThrowError shouldThrow={true} />
				</ErrorBoundary>,
			);

			expect(screen.getByText("Custom crash fallback")).toBeInTheDocument();
			expect(document.head.querySelector('meta[name="robots"]')).toHaveAttribute(
				"content",
				"noindex, nofollow",
			);

			unmount();

			expect(document.head.querySelector('meta[name="robots"]')).toBeNull();

			window.history.replaceState({}, "", "/");
			render(
				<ErrorBoundary fallback={<div>Custom crash fallback</div>}>
					<ThrowError shouldThrow={true} />
				</ErrorBoundary>,
			);

			expect(document.head.querySelector('meta[name="robots"]')).toBeNull();
		});

		it("overrides an existing robots meta tag in-place on non-indexable routes and restores prior content on unmount", () => {
			window.history.replaceState({}, "", "/translation/");
			const priorMeta = document.createElement("meta");
			priorMeta.setAttribute("name", "robots");
			priorMeta.setAttribute("content", "noindex, follow");
			document.head.appendChild(priorMeta);

			const { unmount } = render(
				<ErrorBoundary>
					<ThrowError shouldThrow={true} />
				</ErrorBoundary>,
			);

			const robotsMetas = document.head.querySelectorAll('meta[name="robots"]');
			expect(robotsMetas).toHaveLength(1);
			expect(robotsMetas[0]).toHaveAttribute("content", "noindex, nofollow");

			unmount();

			expect(document.head.querySelector('meta[name="robots"]')).toHaveAttribute(
				"content",
				"noindex, follow",
			);
		});
	});

	describe("rendering", () => {
		it("should render children when no error occurs", () => {
			render(
				<ErrorBoundary>
					<SafeComponent />
				</ErrorBoundary>,
			);

			expect(screen.getByText("Safe component")).toBeInTheDocument();
		});

		it("should render ErrorPage when error is thrown", async () => {
			render(
				<Suspense fallback={null}>
					<ErrorBoundary>
						<ThrowError shouldThrow={true} />
					</ErrorBoundary>
				</Suspense>,
			);

			await waitFor(() =>
				expect(screen.getByText("errorContent.boundaryError")).toBeInTheDocument(),
			);
		});

		it("should not render children when error is caught", () => {
			render(
				<ErrorBoundary>
					<ThrowError shouldThrow={true} />
				</ErrorBoundary>,
			);

			expect(screen.queryByText("Child rendered successfully")).not.toBeInTheDocument();
		});
	});

	describe("error handling", () => {
		it("should report error to analytics and call lifecycleCoordinator.markReady when error is caught", () => {
			const sendEventSpy = vi.spyOn(analytics, "sendEvent");
			const markReadySpy = vi.spyOn(lifecycleCoordinator, "markReady");

			render(
				<ErrorBoundary>
					<ThrowError shouldThrow={true} />
				</ErrorBoundary>,
			);

			expect(sendEventSpy).toHaveBeenCalledWith(
				expect.objectContaining({
					action: "exception",
					category: "error",
					description: "Error: Test error from child component",
					fatal: true,
					nonInteraction: true,
				}),
			);
			expect(markReadySpy).toHaveBeenCalled();
		});

		it("should update state with error and errorInfo", async () => {
			render(
				<Suspense fallback={null}>
					<ErrorBoundary>
						<ThrowError shouldThrow={true} />
					</ErrorBoundary>
				</Suspense>,
			);

			await waitFor(() =>
				expect(screen.getByText("errorContent.boundaryError")).toBeInTheDocument(),
			);
		});

		it("should catch errors and set hasError to true", async () => {
			render(
				<Suspense fallback={null}>
					<ErrorBoundary>
						<ThrowError shouldThrow={true} />
					</ErrorBoundary>
				</Suspense>,
			);

			await waitFor(() =>
				expect(screen.getByText("errorContent.boundaryError")).toBeInTheDocument(),
			);
		});
	});

	describe("nested error boundaries", () => {
		it("should handle errors from nested components", async () => {
			render(
				<Suspense fallback={null}>
					<ErrorBoundary>
						<div>
							<SafeComponent />
							<ThrowError shouldThrow={true} />
						</div>
					</ErrorBoundary>
				</Suspense>,
			);

			await waitFor(() =>
				expect(screen.getByText("errorContent.boundaryError")).toBeInTheDocument(),
			);
		});
	});

	describe("getDerivedStateFromError", () => {
		it("should return correct state when error occurs", () => {
			const testError = new Error("Test error");
			const result = ErrorBoundary.getDerivedStateFromError(testError);

			expect(result).toEqual({
				error: testError,
				hasError: true,
			});
		});
	});

	describe("edge cases", () => {
		it("should handle multiple errors gracefully", async () => {
			const { rerender } = render(
				<Suspense fallback={null}>
					<ErrorBoundary>
						<ThrowError shouldThrow={true} />
					</ErrorBoundary>
				</Suspense>,
			);

			await waitFor(() =>
				expect(screen.getByText("errorContent.boundaryError")).toBeInTheDocument(),
			);

			rerender(
				<Suspense fallback={null}>
					<ErrorBoundary>
						<ThrowError shouldThrow={true} />
					</ErrorBoundary>
				</Suspense>,
			);

			await waitFor(() =>
				expect(
					screen.getByText((content) => content.includes("errorContent.defaultMessage")),
				).toBeInTheDocument(),
			);
		});

		it("should render children after boundary is reset", () => {
			const { rerender } = render(
				<ErrorBoundary>
					<SafeComponent />
				</ErrorBoundary>,
			);

			expect(screen.getByText("Safe component")).toBeInTheDocument();

			rerender(
				<ErrorBoundary>
					<SafeComponent />
				</ErrorBoundary>,
			);

			expect(screen.getByText("Safe component")).toBeInTheDocument();
		});
	});

	describe("error reporting telemetry", () => {
		let sendEventSpy: ReturnType<typeof vi.spyOn>;
		let consoleErrorSpy: ReturnType<typeof vi.spyOn>;

		beforeEach(() => {
			sendEventSpy = vi.spyOn(analytics, "sendEvent").mockImplementation(async () => {});
			consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
		});

		const triggerCatch = (error: Error, errorInfo: ErrorInfo = { componentStack: "" }) => {
			const boundary = new ErrorBoundary({ children: null });
			vi.spyOn(boundary, "setState").mockImplementation(() => {});
			boundary.componentDidCatch(error, errorInfo);
		};

		it("should emit standardized GA4 exception event without stack traces", () => {
			const error = new Error("Test error");
			error.stack = "Error: Test error\n  at test.ts:10:15\n  at Object.<anonymous>";
			const errorInfo: ErrorInfo = {
				componentStack: "Component > ErrorBoundary > Parent",
			};

			triggerCatch(error, errorInfo);

			expect(sendEventSpy).toHaveBeenCalledWith({
				action: "exception",
				category: "error",
				description: "Error: Test error",
				fatal: true,
				nonInteraction: true,
			});
		});

		it("should truncate description to 150 characters", () => {
			const error = new Error("a".repeat(200));

			triggerCatch(error);

			const call = sendEventSpy.mock.calls[0][0];
			expect(call.description).toHaveLength(150);
		});

		it("should format error name and message in description", () => {
			const error = new TypeError("Cannot read properties");

			triggerCatch(error);

			expect(sendEventSpy).toHaveBeenCalledWith(
				expect.objectContaining({
					action: "exception",
					description: "TypeError: Cannot read properties",
					fatal: true,
				}),
			);
		});

		it("should handle errors without messages", () => {
			const error = new Error("");

			triggerCatch(error);

			expect(sendEventSpy).toHaveBeenCalledWith(
				expect.objectContaining({
					action: "exception",
					description: "Error: ",
					fatal: true,
				}),
			);
		});

		it("should log the original error to console", () => {
			const error = new Error("Test error");
			const errorInfo: ErrorInfo = { componentStack: "Test" };

			triggerCatch(error, errorInfo);

			expect(consoleErrorSpy).toHaveBeenCalledWith("[ERROR] %s", "Uncaught error:", error, {
				errorInfo,
			});
		});
	});
});

describe("RouteError", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		vi.spyOn(console, "error").mockImplementation(() => {});
		vi.spyOn(analytics, "sendEvent").mockImplementation(async () => {});
	});

	afterEach(() => {
		window.history.replaceState({}, "", "/");
		removeRobotsMetas();
		vi.restoreAllMocks();
	});

	it("injects noindex, nofollow on non-indexable routes and omits it on canonical indexable routes", () => {
		vi.mocked(useRouteError).mockReturnValue(new Error("Route loading failed"));

		window.history.replaceState({}, "", "/unknown-route");
		const { unmount } = render(<RouteError />);

		expect(document.head.querySelector('meta[name="robots"]')).toHaveAttribute(
			"content",
			"noindex, nofollow",
		);

		unmount();

		expect(document.head.querySelector('meta[name="robots"]')).toBeNull();

		window.history.replaceState({}, "", "/instructions/");
		render(<RouteError />);

		expect(document.head.querySelector('meta[name="robots"]')).toBeNull();
	});

	it("should report error, signal lifecycleCoordinator.markReady, and render ErrorContent", () => {
		const testError = new Error("Route loading failed");
		vi.mocked(useRouteError).mockReturnValue(testError);

		const sendEventSpy = vi.spyOn(analytics, "sendEvent");
		const markReadySpy = vi.spyOn(lifecycleCoordinator, "markReady");

		render(<RouteError />);

		expect(sendEventSpy).toHaveBeenCalledWith(
			expect.objectContaining({
				action: "exception",
				description: "Error: Route loading failed",
				fatal: true,
			}),
		);
		expect(markReadySpy).toHaveBeenCalledTimes(1);
		expect(screen.getByText("Route loading failed")).toBeInTheDocument();
		expect(screen.getByText("errorContent.boundaryError")).toBeInTheDocument();
	});
});

describe("ErrorContent", () => {
	const mockError = new Error("Test error");
	const mockErrorInfo = { componentStack: "Test stack" };

	it("should toggle error-boundary-visible class on document.body during lifecycle", () => {
		const { unmount } = render(
			<ErrorContent
				error={mockError}
				errorInfo={mockErrorInfo}
				variant="page"
			/>,
		);

		expect(document.body.classList.contains("error-boundary-visible")).toBe(true);

		unmount();
		expect(document.body.classList.contains("error-boundary-visible")).toBe(false);
	});

	it("should render page variant correctly", () => {
		const { container } = render(
			<ErrorContent
				error={mockError}
				errorInfo={mockErrorInfo}
				variant="page"
			/>,
		);

		expect(screen.getByText("errorContent.boundaryError")).toBeInTheDocument();
		expect(screen.getByText("Test error")).toBeInTheDocument();
		expect(
			screen.getByText((content) => content.includes("errorContent.defaultMessage")),
		).toBeInTheDocument();
		expect(container.querySelector(".error-content__icon")).toHaveClass("h-6", "w-6");
		expect(container.querySelector(".error-content__body")).toHaveClass(
			"gap-3",
			"text-sm",
			"sm:text-base",
		);
	});

	it("should render inset variant correctly", () => {
		vi.mocked(useBreakpoint).mockReturnValue(false);
		render(
			<ErrorContent
				error={mockError}
				errorInfo={mockErrorInfo}
				variant="inset"
			/>,
		);

		expect(screen.getByText("errorContent.boundaryError")).toBeInTheDocument();
		expect(screen.getByText("Test error")).toBeInTheDocument();
		expect(
			screen.getByText((content) => content.includes("errorContent.insetMessage")),
		).toBeInTheDocument();
	});

	it("should render children if provided", () => {
		render(
			<ErrorContent
				error={mockError}
				errorInfo={mockErrorInfo}
				variant="page"
			>
				Custom Error Message
			</ErrorContent>,
		);

		expect(screen.getByText("Custom Error Message")).toBeInTheDocument();
		expect(
			screen.queryByText((content) => content.includes("errorContent.defaultMessage")),
		).not.toBeInTheDocument();
	});

	it("should render large inset variant with scroll area", () => {
		vi.mocked(useBreakpoint).mockReturnValue(true);
		const { container } = render(
			<ErrorContent
				error={mockError}
				errorInfo={mockErrorInfo}
				variant="inset"
			/>,
		);

		expect(container.querySelector(".rt-ScrollAreaRoot")).toBeInTheDocument();
	});
});

describe("ErrorDisplay", () => {
	const mockError = new Error("Test error message");
	mockError.stack =
		"Error: Test error message\n  at Function.test (test.ts:10:15)\n  at Object.<anonymous>";

	const mockErrorInfo = {
		componentStack: "Component > Parent > ErrorBoundary",
	};

	describe("rendering", () => {
		it("should display error message", () => {
			render(
				<ErrorDisplay
					error={mockError}
					errorInfo={mockErrorInfo}
				/>,
			);

			expect(screen.getByText("Test error message")).toBeInTheDocument();
		});

		it("should handle undefined error", () => {
			const { container } = render(
				<ErrorDisplay
					error={undefined}
					errorInfo={mockErrorInfo}
				/>,
			);
			expect(container).toBeInTheDocument();
		});

		it("should handle undefined errorInfo", () => {
			render(
				<ErrorDisplay
					error={mockError}
					errorInfo={undefined}
				/>,
			);

			expect(screen.getByText("Test error message")).toBeInTheDocument();
		});

		it("should handle both undefined error and errorInfo", () => {
			const { container } = render(
				<ErrorDisplay
					error={undefined}
					errorInfo={undefined}
				/>,
			);
			expect(container).toBeInTheDocument();
		});
	});

	describe("error stack display", () => {
		it("should display stack trace when available", () => {
			render(
				<ErrorDisplay
					error={mockError}
					errorInfo={mockErrorInfo}
				/>,
			);

			expect(document.body.textContent).toContain("test.ts");
		});

		it("should handle error without stack trace", () => {
			const errorNoStack = new Error("No stack trace");
			errorNoStack.stack = undefined;

			expect(() => {
				render(
					<ErrorDisplay
						error={errorNoStack}
						errorInfo={mockErrorInfo}
					/>,
				);
			}).not.toThrow();
		});
	});

	describe("error info display", () => {
		it("should display component stack", () => {
			render(
				<ErrorDisplay
					error={mockError}
					errorInfo={mockErrorInfo}
				/>,
			);

			expect(document.body.textContent).toContain("Component > Parent > ErrorBoundary");
		});

		it("should handle long component stack", () => {
			const longComponentStack = "Component > ".repeat(20) + "ErrorBoundary";
			const longErrorInfo = { componentStack: longComponentStack };

			render(
				<ErrorDisplay
					error={mockError}
					errorInfo={longErrorInfo}
				/>,
			);

			expect(document.body.textContent).toContain("Component");
		});
	});

	describe("edge cases", () => {
		it("should handle error with empty message", () => {
			const errorEmptyMsg = new Error("");

			expect(() => {
				render(
					<ErrorDisplay
						error={errorEmptyMsg}
						errorInfo={mockErrorInfo}
					/>,
				);
			}).not.toThrow();
		});

		it("should handle very long error messages", () => {
			const longMessage = "Error message: " + "a".repeat(1000);
			const longError = new Error(longMessage);

			render(
				<ErrorDisplay
					error={longError}
					errorInfo={mockErrorInfo}
				/>,
			);

			expect(document.body.textContent).toContain("Error message:");
		});

		it("should handle special characters in error message", () => {
			const specialError = new Error("Error: <script>alert('xss')</script>");

			render(
				<ErrorDisplay
					error={specialError}
					errorInfo={mockErrorInfo}
				/>,
			);

			expect(document.body.textContent).toContain("Error: <script>alert('xss')</script>");
		});
	});
});
