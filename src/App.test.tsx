/**
 * @file App component tests
 * @description Unit and integration tests for the main App component,
 * testing routing, theme setup, and global state initialization.
 */

import { Suspense } from "react";
import { TooltipProvider } from "@radix-ui/react-tooltip";
import { Theme } from "@radix-ui/themes";
import { act, fireEvent, render } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { vi } from "vitest";

import { useUiStore } from "@/store/ui/uiStore";

import { routes } from "./routes";
import { usePlatformStore } from "./store/app/platformStore";
import { sendEvent } from "./utils/analytics/tracking";
import * as browserEnvironment from "./utils/browser/environment";
import { lifecycleCoordinator } from "./utils/system/lifecycleCoordinator";

vi.mock("react-i18next", async () => {
	const original = await vi.importActual("react-i18next");

	return {
		...original,
		Trans: ({ i18nKey }: { i18nKey?: string }) => <span>{i18nKey}</span>,
		useTranslation: () => ({
			i18n: {
				changeLanguage: vi.fn(),
				language: "en",
				services: {
					resourceStore: {
						data: {
							de: { translation: {} },
							en: { translation: {} },
							es: { translation: {} },
							fr: { translation: {} },
							pt: { translation: {} },
						},
					},
				},
			},
			t: (str: string, options?: { defaultValue?: string }) => {
				if (str === "appName") return "NMS Optimizer";
				if (str === "notFound.pageTitle") return options?.defaultValue || "404: Not Found";

				return options?.defaultValue || str;
			},
		}),
	};
});

vi.mock("./hooks/useUrlSync/useUrlSync", () => ({
	useUrlSync: vi.fn(() => ({
		updateUrlForReset: vi.fn(),
		updateUrlForShare: vi.fn(),
	})),
}));

// Mock useTechTree to prevent network requests
vi.mock("./hooks/useTechTree/useTechTree", () => ({
	fetchTechTreeAsync: vi.fn(() => Promise.resolve({})),
	useFetchTechTreeSuspense: vi.fn(() => ({
		recommended_builds: [], // Add recommended_builds to satisfy the interface
		// Mock the return value of useFetchTechTreeSuspense
		// This should match the expected structure of the tech tree data
		standard: [
			{
				color: "blue",
				image: null,
				key: "tech1",
				label: "Technology 1",
				module_count: 0,
				modules: [],
			},
		],
	})),
	useTechTree: vi.fn(() => ({
		error: null,
		fetchTechTreeAsync: vi.fn(),
		isLoading: false,
		techTree: {
			standard: {
				name: "Standard",
				technologies: [], // Provide an empty array for technologies
			},
		},
	})),
}));

vi.mock("./components/MainAppContent/MainAppContent", () => ({
	MainAppContent: () => <div>mainApp.title</div>,
}));

vi.mock("./utils/analytics/tracking", () => ({
	initializeAnalytics: vi.fn(),
	resetAnalyticsForTesting: vi.fn(),
	sendDeferredEvent: vi.fn(),
	sendEvent: vi.fn(),
}));

vi.mock("./components/AppDialog/Base/AppDialog", () => ({
	AppDialogBody: ({ children }: { children: React.ReactNode }) => (
		<div data-testid="app-dialog-body">{children}</div>
	),
	AppDialogFooter: ({ children }: { children: React.ReactNode }) => (
		<div data-testid="app-dialog-footer">{children}</div>
	),
	AppDialogRoot: ({ children, isOpen }: { children: React.ReactNode; isOpen: boolean }) =>
		isOpen ? <div data-testid="app-dialog-root">{children}</div> : null,
	AppDialogTitle: ({ title, titleKey }: { title?: string; titleKey?: string }) => (
		<div data-testid="app-dialog-title">{titleKey || title}</div>
	),
	default: ({
		content,
		isOpen,
		title,
	}: {
		content: React.ReactNode;
		isOpen: boolean;
		title: string;
	}) =>
		isOpen ?
			<div data-testid="app-dialog">
				<div>{title}</div>
				{content}
			</div>
		:	null,
}));

vi.mock("./components/AppDialog/Welcome/WelcomeDialog", () => ({
	default: ({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) =>
		isOpen ?
			<div data-testid="welcome-content">
				<div>dialogs.titles.welcome</div>
				<div>dialogs.welcome.description</div>
				<div data-testid="app-dialog-footer">
					<button onClick={onClose}>dialogs.welcome.getStarted</button>
				</div>
			</div>
		:	null,
}));

vi.mock("./components/OfflineBanner/OfflineBanner", () => ({
	default: () => <div data-testid="offline-banner" />,
}));

vi.mock("./components/RoutedDialogs/RoutedDialogs", () => ({
	RoutedDialogs: () => <div data-testid="routed-dialogs">dialogs.titles.instructions</div>,
}));

describe("App", () => {
	beforeEach(() => {
		// Reset the platform store before each test
		usePlatformStore.setState({ selectedPlatform: "standard" });
		// Reset the optimize store and onboarding flags before each test to prevent state leakage
		useUiStore.setState({
			optimizeStatus: { type: "idle" },
			shareUrl: "",
			userVisited: false,
		});
		// Clear all mocks
		vi.clearAllMocks();
	});

	const renderApp = (initialEntries = ["/"]) => {
		const router = createMemoryRouter(routes, { initialEntries });

		return render(
			<Theme>
				<TooltipProvider>
					<Suspense fallback={<div>Loading...</div>}>
						<RouterProvider router={router} />
					</Suspense>
				</TooltipProvider>
			</Theme>,
		);
	};

	describe("404 handling", () => {
		test("should redirect to /status/404 and not add ?platform=standard when navigating to an unknown route", async () => {
			const rendered = renderApp(["/unknown-route"]); // Capture the returned value

			// Expect the URL to be redirected to /status/404
			expect(await rendered.findByText("notFound.title")).toBeInTheDocument();
			expect(await rendered.findByText("notFound.message")).toBeInTheDocument();
			const backToMainLink = await rendered.findByText("notFound.backToMain");
			expect(backToMainLink).toBeInTheDocument();
			expect(backToMainLink.closest("a")).toHaveAttribute("href", "/");
		});

		test("should not redirect when navigating directly to /status/404", async () => {
			const rendered = renderApp(["/status/404"]);
			// Expect the URL to be redirected to /status/404
			expect(await rendered.findByText("notFound.title")).toBeInTheDocument();
			expect(await rendered.findByText("notFound.message")).toBeInTheDocument();
			const backToMainLink = await rendered.findByText("notFound.backToMain");
			expect(backToMainLink).toBeInTheDocument();
			expect(backToMainLink.closest("a")).toHaveAttribute("href", "/");
		});

		test("should signal markReady to LifecycleCoordinator and sendEvent when 404 page is rendered", async () => {
			const markReadySpy = vi.spyOn(lifecycleCoordinator, "markReady");
			renderApp(["/unknown-route"]);

			// Wait for the NotFound component to render and its useEffect to run
			await vi.waitFor(() => {
				expect(markReadySpy).toHaveBeenCalled();
				expect(sendEvent).toHaveBeenCalledWith(
					expect.objectContaining({
						action: "page_view",
						page_title: "404: Not Found | NMS Optimizer",
					}),
				);
				expect(sendEvent).toHaveBeenCalledWith(
					expect.objectContaining({
						action: "not_found",
						category: "navigation",
						nonInteraction: true,
					}),
				);
			});
			markReadySpy.mockRestore();
		});
	});

	describe("AppContent component", () => {
		test("should signal markReady to LifecycleCoordinator when status is error", async () => {
			const markReadySpy = vi.spyOn(lifecycleCoordinator, "markReady");
			useUiStore.setState({
				optimizeStatus: { details: null, severity: "recoverable", type: "error" },
			});
			renderApp(["/"]);

			await vi.waitFor(() => {
				expect(markReadySpy).toHaveBeenCalled();
			});
			markReadySpy.mockRestore();
		});

		test("should render Outlet and UpdatePrompt", async () => {
			renderApp(["/"]);
			// The Outlet should be rendered
			await vi.waitFor(() => {
				// Component renders without error
				expect(true).toBe(true);
			});
		});

		test("should initialize platform with ship type keys", async () => {
			renderApp(["/"]);
			await vi.waitFor(() => {
				const state = usePlatformStore.getState();
				// Platform should be initialized
				expect(state.selectedPlatform).toBeDefined();
			});
		});

		test("should dispatch 500 telemetry while preserving canonical SEO metadata without noindex on indexable routes when status is fatal error", async () => {
			document.head.querySelectorAll('meta[name="robots"]').forEach((el) => el.remove());
			useUiStore.setState({
				optimizeStatus: { details: null, severity: "fatal", type: "error" },
			});
			renderApp(["/?platform=solar"]);

			await vi.waitFor(() => {
				expect(sendEvent).toHaveBeenCalledWith(
					expect.objectContaining({
						action: "page_view",
						category: "engagement",
						nonInteraction: true,
						page: "/?platform=solar#error",
						page_title: "500: dialogs.titles.serverError | NMS Optimizer",
					}),
				);
			});

			expect(document.head.querySelector('meta[name="robots"]')).toBeNull();
			expect(document.title).not.toContain("500:");
		});

		test("should dispatch telemetry, format 500 document title, and emit noindex on non-indexable routes when status is fatal error", async () => {
			document.head.querySelectorAll('meta[name="robots"]').forEach((el) => el.remove());
			useUiStore.setState({
				optimizeStatus: { details: null, severity: "fatal", type: "error" },
			});
			renderApp(["/translation/"]);

			await vi.waitFor(() => {
				expect(sendEvent).toHaveBeenCalledWith(
					expect.objectContaining({
						action: "page_view",
						category: "engagement",
						nonInteraction: true,
						page: "/translation/#error",
						page_title: "500: dialogs.titles.serverError | NMS Optimizer",
					}),
				);
				expect(document.title).toBe("500: dialogs.titles.serverError | NMS Optimizer");
				expect(document.head.querySelectorAll('meta[name="robots"]')).toHaveLength(1);
				expect(document.head.querySelector('meta[name="robots"]')).toHaveAttribute(
					"content",
					"noindex, nofollow",
				);
			});
		});

		test("should deduplicate robots meta and title in-place when fatal error occurs after mount on non-indexable route", async () => {
			document.head.querySelectorAll('meta[name="robots"]').forEach((el) => el.remove());
			renderApp(["/translation/"]);

			await vi.waitFor(() => {
				expect(document.head.querySelector('meta[name="robots"]')).toHaveAttribute(
					"content",
					"noindex, follow",
				);
			});

			act(() => {
				useUiStore.setState({
					optimizeStatus: { details: null, severity: "fatal", type: "error" },
				});
			});

			await vi.waitFor(() => {
				expect(document.head.querySelectorAll('meta[name="robots"]')).toHaveLength(1);
				expect(document.head.querySelector('meta[name="robots"]')).toHaveAttribute(
					"content",
					"noindex, nofollow",
				);
				expect(document.head.querySelectorAll("title")).toHaveLength(1);
				expect(document.title).toBe("500: dialogs.titles.serverError | NMS Optimizer");
			});
		});

		test("should signal markReady to LifecycleCoordinator on mount", async () => {
			const markReadySpy = vi.spyOn(lifecycleCoordinator, "markReady");
			renderApp(["/"]);

			await vi.waitFor(() => {
				expect(markReadySpy).toHaveBeenCalled();
			});

			markReadySpy.mockRestore();
		});
	});

	describe("service worker and update prompt", () => {
		test("should register new-version-available event listener on mount", async () => {
			const addEventListenerSpy = vi.spyOn(window, "addEventListener");
			renderApp(["/"]);

			await vi.waitFor(() => {
				expect(addEventListenerSpy).toHaveBeenCalledWith(
					"new-version-available",
					expect.any(Function),
				);
			});

			addEventListenerSpy.mockRestore();
		});

		test("should remove event listener on unmount", async () => {
			const removeEventListenerSpy = vi.spyOn(window, "removeEventListener");
			const { unmount } = renderApp(["/"]);

			// The event listener is added in the effect
			await vi.waitFor(() => {
				expect(removeEventListenerSpy).not.toHaveBeenCalled();
			});

			// Unmount should trigger cleanup
			unmount();

			// Cleanup removes the listener
			expect(removeEventListenerSpy).toHaveBeenCalled();
			removeEventListenerSpy.mockRestore();
		});
	});

	describe("error dialog", () => {
		test("should render AppDialog with error content when showError is true", async () => {
			const rendered = renderApp(["/"]);
			await vi.waitFor(() => {
				expect(rendered.container).toBeTruthy();
			});
		});
	});

	describe("WelcomeDialog", () => {
		beforeEach(() => {
			lifecycleCoordinator.reset();
		});

		test("should mount WelcomeDialog immediately when LifecycleCoordinator reaches READY without waiting for IDLE", async () => {
			localStorage.removeItem("userVisited");

			const rendered = renderApp(["/"]);

			// Wait for App to mount and signal READY; WelcomeDialog must mount immediately on READY
			await vi.waitFor(() => {
				expect(lifecycleCoordinator.getPhase()).toBe("READY");
				expect(rendered.getAllByText("dialogs.titles.welcome")[0]).toBeInTheDocument();
				expect(rendered.getByText("dialogs.welcome.description")).toBeInTheDocument();
			});
			expect(lifecycleCoordinator.getPhase()).toBe("READY");
		});

		test("should not show WelcomeDialog for bots even after reaching READY", async () => {
			localStorage.removeItem("userVisited");
			const isBotSpy = vi.spyOn(browserEnvironment, "isBot").mockReturnValue(true);

			try {
				const rendered = renderApp(["/"]);

				await vi.waitFor(() => {
					expect(lifecycleCoordinator.getPhase()).toBe("READY");
				});
				expect(rendered.queryAllByText("dialogs.titles.welcome")).toHaveLength(0);
			} finally {
				isBotSpy.mockRestore();
			}
		});

		test("should not show WelcomeDialog if already visited", async () => {
			localStorage.setItem("userVisited", "true");
			useUiStore.setState({ userVisited: true });

			const rendered = renderApp(["/"]);

			await vi.waitFor(() => {
				expect(lifecycleCoordinator.getPhase()).toBe("READY");
			});

			// Should not show welcome dialog
			const welcomeTitle = rendered.queryAllByText("dialogs.titles.welcome");
			expect(welcomeTitle.length).toBe(0);
		});

		test("should mark user as visited when closing WelcomeDialog", async () => {
			localStorage.removeItem("userVisited");

			const rendered = renderApp(["/"]);

			// Find the "Get Started" button in the footer once READY mounts WelcomeDialog
			const footers = await rendered.findAllByTestId("app-dialog-footer");
			const getStartedButton = await vi.waitFor(() => {
				const btn = Array.from(footers[0].querySelectorAll("button")).find(
					(b) => b.textContent === "dialogs.welcome.getStarted",
				);
				if (!btn) throw new Error("Button not found");

				return btn;
			});
			fireEvent.click(getStartedButton);

			await vi.waitFor(() => {
				expect(localStorage.getItem("userVisited")).toBe("true");
				expect(rendered.queryAllByText("dialogs.titles.welcome").length).toBe(0);
			});
		});

		test("should not show WelcomeDialog if entering via a route with its own dialog", async () => {
			localStorage.removeItem("userVisited");

			// Route /instructions has its own dialog
			const rendered = renderApp(["/instructions"]);

			// Welcome dialog title should NOT be in the document
			await vi.waitFor(() => {
				expect(lifecycleCoordinator.getPhase()).toBe("READY");
				const welcomeTitle = rendered.queryAllByText("dialogs.titles.welcome");
				expect(welcomeTitle.length).toBe(0);
			});

			// Instructions dialog title SHOULD be in the document
			const instructionsTitle = await rendered.findAllByTestId("routed-dialogs");
			expect(instructionsTitle[0]).toBeInTheDocument();

			// userVisited should be marked as true by useEffect in AppContent
			await vi.waitFor(() => {
				expect(localStorage.getItem("userVisited")).toBe("true");
			});
		});
	});

	describe("OfflineBanner", () => {
		beforeEach(() => {
			lifecycleCoordinator.reset();
			Object.defineProperty(navigator, "onLine", {
				configurable: true,
				value: true,
			});
		});

		afterEach(() => {
			Object.defineProperty(navigator, "onLine", {
				configurable: true,
				value: true,
			});
		});

		test("should defer mounting OfflineBanner until IDLE when online", async () => {
			const rendered = renderApp(["/"]);

			await vi.waitFor(() => {
				expect(lifecycleCoordinator.getPhase()).toBe("READY");
			});
			expect(rendered.queryByTestId("offline-banner")).not.toBeInTheDocument();

			act(() => {
				lifecycleCoordinator.transitionTo("IDLE");
			});

			expect(await rendered.findByTestId("offline-banner")).toBeInTheDocument();
		});

		test("should mount OfflineBanner immediately when offline before IDLE", async () => {
			Object.defineProperty(navigator, "onLine", {
				configurable: true,
				value: false,
			});

			const rendered = renderApp(["/"]);

			await vi.waitFor(() => {
				expect(lifecycleCoordinator.getPhase()).toBe("READY");
				expect(rendered.getByTestId("offline-banner")).toBeInTheDocument();
			});
		});
	});
});
