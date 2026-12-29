/**
 * Root application component orchestrating routing, dialogs, and deferred workspace UI.
 *
 * @see {@link ./App.test.tsx Unit Tests}
 */
import type { FC } from "react";
import { Suspense, useEffect, useState, useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";
import { Outlet, useLocation } from "react-router-dom";

import type { UpdatePromptDialogProps } from "@/components/AppDialog/UpdatePrompt/UpdatePromptDialog";
import { loadWelcomeDialog } from "@/components/AppDialog/Welcome/welcomeDialogLoader";
import { useUiStore } from "@/store/ui/uiStore";
import { formatErrorDocumentTitle } from "@shared/page-metadata.js";
import { isIndexableRoute } from "@shared/page-registry.js";

import { Seo } from "./components/Seo/Seo";
import { useFileHandling } from "./hooks/useBuildFileManager/useBuildFileManager";
import { fetchTechTreeAsync } from "./hooks/useTechTree/useTechTree";
import { useUrlSync } from "./hooks/useUrlSync/useUrlSync";
import { trackVirtualPageView } from "./utils/analytics/pageView";
import { isBot } from "./utils/browser/environment";
import { useErrorRobotsMeta } from "./utils/seo/errorRobotsMeta";
import { useDialog } from "./utils/system/dialogUtils";
import { lazyNamed } from "./utils/system/lazyNamed";
import { lifecycleCoordinator } from "./utils/system/lifecycleCoordinator";
import { Logger } from "./utils/system/monitoring";

/**
 * Lazy-loaded dialog displaying optimization and server error states.
 */
const ErrorDialog = lazyNamed(
	() => import("@/components/AppDialog/Error/ErrorDialog"),
	"ErrorDialog",
);

/**
 * Lazy-loaded component that displays a banner when the user is offline.
 *
 * @category Components
 */
const OfflineBanner = lazyNamed(() => import("./components/OfflineBanner/OfflineBanner"));

/**
 * Lazy-loaded dialog for generating and displaying shareable build URLs.
 */
const ShareLinkDialog = lazyNamed(() => import("./components/AppDialog/ShareLink/ShareLinkDialog"));

/**
 * Lazy-loaded orchestrator for in-app PWA update notifications.
 */
const UpdatePromptDialog = lazyNamed<UpdatePromptDialogProps, "UpdatePromptDialog">(
	() => import("@/components/AppDialog/UpdatePrompt/UpdatePromptDialog"),
	"UpdatePromptDialog",
);

/**
 * Lazy-loaded dialog for the initial application welcome and introduction.
 */
const WelcomeDialog = lazyNamed(loadWelcomeDialog);

/**
 * Lazy-loaded orchestrator for route-based modal dialogs.
 */
const RoutedDialogs = lazyNamed(
	() => import("./components/RoutedDialogs/RoutedDialogs"),
	"RoutedDialogs",
);

/**
 * Subscribes a React external store listener to {@link lifecycleCoordinator} phase transitions.
 *
 * @param callback - Listener invoked whenever the lifecycle phase changes.
 *
 * @returns Unsubscribe function.
 */
const subscribeToLifecycle = (callback: () => void): (() => void) =>
	lifecycleCoordinator.subscribe(() => {
		callback();
	});

/**
 * Snapshot reader indicating whether the application has reached `READY` (or `IDLE`).
 *
 * @returns `true` once the primary view is ready.
 */
const getLifecycleIsReady = (): boolean => lifecycleCoordinator.isReady();

/**
 * Snapshot reader indicating whether the application has reached `IDLE`.
 *
 * @returns `true` once deferred idle services are active.
 */
const getLifecycleIsIdle = (): boolean => lifecycleCoordinator.getPhase() === "IDLE";

/**
 * Subscribes a React external store listener to browser `online` / `offline` events.
 *
 * @param callback - Listener invoked when network connectivity changes.
 *
 * @returns Unsubscribe function.
 */
const subscribeToConnectivity = (callback: () => void): (() => void) => {
	window.addEventListener("online", callback);
	window.addEventListener("offline", callback);

	return () => {
		window.removeEventListener("online", callback);
		window.removeEventListener("offline", callback);
	};
};

/**
 * Snapshot reader indicating whether the browser currently reports offline status.
 *
 * @returns `true` when `navigator.onLine` is `false`.
 */
const getIsOffline = (): boolean => (typeof navigator !== "undefined" ? !navigator.onLine : false);

/**
 * Inner component that manages core data loading and dialog orchestration.
 *
 * @remarks
 * It uses `useUrlSync` to restore state from URL parameters. It also manages the
 * conditional rendering of routed dialogs and the initial welcome dialog.
 * When a fatal API error occurs on a canonical indexable route (checked via
 * {@link isIndexableRoute}), `<Seo />` remains mounted without `noindex` so
 * transient backend outages never deindex live pages; on non-indexable or unknown
 * routes, a `500` document title and `noindex, nofollow` robots tag are rendered.
 *
 * @returns The application content, `<Seo />` during a fatal outage on indexable routes,
 * or error document metadata on non-indexable routes.
 *
 * @see {@link App}
 * @see {@link isIndexableRoute}
 * @see {@link useDialog}
 * @see {@link useErrorRobotsMeta}
 * @see {@link formatErrorDocumentTitle}
 *
 * @component
 *
 * @category Components
 *
 * @example
 * ```tsx
 * <AppContent />
 * // mounts AppContent
 * ```
 */
const AppContent: FC = () => {
	const status = useUiStore((s) => s.optimizeStatus);
	const shareUrl = useUiStore((s) => s.shareUrl);
	const closeShareDialog = useUiStore((s) => s.closeShareDialog);
	const userVisited = useUiStore((s) => s.userVisited);
	const markUserVisited = useUiStore((s) => s.markUserVisited);
	const isFatal = status.type === "error" && status.severity === "fatal";
	const { activeDialog } = useDialog();
	const { t } = useTranslation();
	const location = useLocation();
	const isNonIndexableFatal = isFatal && !isIndexableRoute(location.pathname);

	useErrorRobotsMeta(isNonIndexableFatal, location.pathname);

	// Synchronize URL parameters with store state
	useUrlSync();

	const isReady = useSyncExternalStore(
		subscribeToLifecycle,
		getLifecycleIsReady,
		getLifecycleIsReady,
	);
	const [welcomeDismissed, setWelcomeDismissed] = useState(false);

	useEffect(() => {
		if (isBot()) {
			return;
		}

		if (!userVisited && activeDialog) {
			markUserVisited();

			return;
		}

		if (userVisited || activeDialog) {
			return;
		}

		// Begin fetching the WelcomeDialog chunk immediately for first-time visitors
		// so it resolves alongside initial READY paint instead of waiting for IDLE.
		void loadWelcomeDialog().catch(() => {});
	}, [activeDialog, userVisited, markUserVisited]);

	const showWelcome = !welcomeDismissed && !userVisited && !activeDialog && !isBot() && isReady;

	/**
	 * Dismisses the welcome dialog and records the visit.
	 *
	 * @example
	 * handleCloseWelcome();
	 */
	const handleCloseWelcome = () => {
		setWelcomeDismissed(true);
		markUserVisited();
	};

	// Track error screen if shown
	useEffect(() => {
		if (status.type === "error" && status.severity === "fatal") {
			trackVirtualPageView({
				appName: t("appName", { defaultValue: "NMS Optimizer" }),
				errorCode: 500,
				page: `${location.pathname}${location.search}#error`,
				topic: t("dialogs.titles.serverError"),
			});
		}
	}, [status, t, location.pathname, location.search]);

	// Synchronize 500 error document title in-place on non-indexable fatal routes so
	// post-mount fatal transitions never leave duplicate <title> or robots tags in <head>.
	useEffect(() => {
		if (!isNonIndexableFatal) {
			return;
		}

		const appName = t("appName", { defaultValue: "NMS Optimizer" });
		const errorTopic = t("dialogs.titles.serverError");
		const pageTitle = formatErrorDocumentTitle(500, errorTopic, appName);

		const titles = document.head.querySelectorAll("title");

		for (let i = 1; i < titles.length; i++) {
			titles[i]?.remove();
		}

		document.title = pageTitle;
	}, [isNonIndexableFatal, t]);

	// If an API error occurred during loading on a non-indexable or unknown route,
	// skip mounting <Seo /> and workspace routes while useErrorRobotsMeta handles robots.
	if (isNonIndexableFatal) {
		return null;
	}

	return (
		<>
			<Seo />
			{!isFatal && (
				<>
					<Outlet />
					{shareUrl ?
						<Suspense fallback={null}>
							<ShareLinkDialog
								isOpen={!!shareUrl}
								onClose={closeShareDialog}
								shareUrl={shareUrl}
							/>
						</Suspense>
					:	null}
					{activeDialog ?
						<Suspense fallback={null}>
							<RoutedDialogs />
						</Suspense>
					:	null}

					{showWelcome ?
						<Suspense fallback={null}>
							<WelcomeDialog
								isOpen={showWelcome}
								onClose={handleCloseWelcome}
							/>
						</Suspense>
					:	null}
				</>
			)}
		</>
	);
};

/**
 * The root component of the No Man's Sky Technology Layout Optimizer.
 *
 * @remarks
 * This component sets up the high-level application environment, including:
 * - SEO metadata, document title, and `page_view` telemetry via {@link Seo}.
 * - URL validation and sanitization.
 * - Global update detection for the PWA via lazy-loaded `UpdatePromptDialog` wrapped in `<Suspense>`,
 *   triggered only when a `"new-version-available"` event arrives.
 * - Root-level error handling via lazy-loaded `ErrorDialog` wrapped in `<Suspense>` when an error is active.
 * - Offline connectivity overlay via lazy-loaded `OfflineBanner` wrapped in `<Suspense>`, deferred until `IDLE` when online and mounted immediately when offline.
 *
 * @see {@link Seo}
 * @see {@link ErrorDialog}
 * @see {@link OfflineBanner}
 * @see {@link UpdatePromptDialog}
 *
 * @component
 *
 * @category Components
 *
 * @example
 * ```tsx
 * <App />
 * ```
 */
const App: FC = () => {
	const showError = useUiStore((s) => s.optimizeStatus.type === "error");
	const [pendingUpdateEvent, setPendingUpdateEvent] = useState<CustomEvent | null>(null);
	const isOffline = useSyncExternalStore(subscribeToConnectivity, getIsOffline, () => false);
	const isIdle = useSyncExternalStore(
		subscribeToLifecycle,
		getLifecycleIsIdle,
		getLifecycleIsIdle,
	);

	// Initialize file handling for PWA file association
	useFileHandling();

	// Listen for staged PWA updates without eagerly fetching UpdatePromptDialog during initial boot
	useEffect(() => {
		const handleNewVersion = (event: Event) => {
			if (event instanceof CustomEvent) {
				setPendingUpdateEvent(event);
			}
		};

		window.addEventListener("new-version-available", handleNewVersion);

		return () => {
			window.removeEventListener("new-version-available", handleNewVersion);
		};
	}, []);

	// Automatically signal readiness to dismiss splash screen if a global error occurs
	useEffect(() => {
		if (showError) {
			lifecycleCoordinator.markReady();
		}
	}, [showError]);

	// Mount-time operations
	useEffect(() => {
		// Signal primary view readiness to the Lifecycle Coordinator
		lifecycleCoordinator.markReady();

		// P0 Optimization: Prefetch tech tree data if platform is in URL
		// This eliminates the waterfall between fetchShipTypes and tech leaf fetches.
		const params = new URLSearchParams(window.location.search);
		const platform = params.get("platform");

		if (platform) {
			void fetchTechTreeAsync(platform).catch((err) => {
				Logger.warn("Failed to prefetch tech tree during app mount:", err);
			});
		}
	}, []);

	return (
		<>
			{isOffline || isIdle ?
				<Suspense fallback={null}>
					<OfflineBanner />
				</Suspense>
			:	null}

			<AppContent />

			{/* Error dialog - rendered at App level only when an error is active */}
			{showError ?
				<Suspense fallback={null}>
					<ErrorDialog />
				</Suspense>
			:	null}

			{/* Update prompt - lazy-loaded only once a staged PWA update event fires */}
			{pendingUpdateEvent ?
				<Suspense fallback={null}>
					<UpdatePromptDialog initialEvent={pendingUpdateEvent} />
				</Suspense>
			:	null}
		</>
	);
};

export default App;
