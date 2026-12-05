/**
 * Application update notification dialog and lifecycle listener module.
 *
 * @remarks
 * Consolidates `"new-version-available"` event listening, dynamic `/version.json`
 * freshness verification via `verifyStagedUpdateFreshness`, analytics telemetry,
 * and **Staged Worker** activation into a single dialog module under
 * `src/components/AppDialog/UpdatePrompt/`.
 *
 * @see {@link UpdatePromptDialog}
 * @see {@link UpdatePrompt}
 * @see {@link ./UpdatePromptDialog.test.tsx Unit Tests}
 * @see {@link ./UpdatePromptDialog.stories.tsx Storybook}
 *
 * @category Components
 */

import type { FC } from "react";
import { useEffect, useRef, useState } from "react";
import { Button, Text } from "@radix-ui/themes";
import { useTranslation } from "react-i18next";

import AppDialog from "@/components/AppDialog/Base/AppDialog";
import { trackVirtualPageView } from "@/utils/analytics/pageView";
import { sendDeferredEvent, sendEvent } from "@/utils/analytics/tracking";

/**
 * Props for the {@link UpdatePrompt} presentation component.
 *
 * @category Components
 */
interface UpdatePromptProps {
	/** Whether the update notification dialog is visible. */
	isOpen: boolean;
	/** Callback function to dismiss the update prompt without updating. */
	onDismiss: () => void;
	/** Callback function to trigger the application reload/update. */
	onRefresh: () => void;
}

/**
 * Modal dialog that notifies the user when a new application version is available.
 *
 * @remarks
 * Renders an {@link AppDialog} with actions to dismiss ("Later") or activate
 * the **Staged Worker** immediately ("Refresh Now").
 *
 * @param props - Component properties.
 *
 * @returns The rendered update prompt dialog.
 *
 * @see {@link UpdatePromptProps}
 * @see {@link AppDialog}
 * @see {@link UpdatePromptDialog}
 * @see {@link ./UpdatePromptDialog.test.tsx Unit Tests}
 * @see {@link ./UpdatePromptDialog.stories.tsx Storybook}
 *
 * @component
 *
 * @category Components
 *
 * @example
 * ```tsx
 * <UpdatePrompt isOpen={true} onDismiss={handleDismiss} onRefresh={handleRefresh} />
 * // renders UpdatePrompt modal
 * ```
 */
export const UpdatePrompt: FC<UpdatePromptProps> = ({ isOpen, onDismiss, onRefresh }) => {
	const { t } = useTranslation();

	const content = (
		<Text as="p">
			{t("dialogs.updatePrompt.description", {
				defaultValue:
					"A new version of the application is available. Refresh now to get the latest features and bug fixes.",
			})}
		</Text>
	);

	const footer = (
		<>
			<Button
				onClick={onDismiss}
				variant="soft"
			>
				{t("dialogs.updatePrompt.later", { defaultValue: "Later" })}
			</Button>
			<Button onClick={onRefresh}>
				{t("dialogs.updatePrompt.refreshNow", { defaultValue: "Refresh Now" })}
			</Button>
		</>
	);

	return (
		<AppDialog
			content={content}
			footer={footer}
			isOpen={isOpen}
			onClose={onDismiss}
			title={t("dialogs.titles.updatePrompt", { defaultValue: "Update Available" })}
			titleKey="dialogs.titles.updatePrompt"
		/>
	);
};

/**
 * Props for the {@link UpdatePromptDialog} orchestrator component.
 *
 * @category Components
 */
export interface UpdatePromptDialogProps {
	/**
	 * Optional `"new-version-available"` event captured before this lazy dialog mounted.
	 */
	initialEvent?: CustomEvent | null;
}

/**
 * Orchestrates the in-app PWA update notification flow.
 *
 * @remarks
 * Listens for the `"new-version-available"` custom event on `window` (and processes an optional
 * `initialEvent` forwarded from a lazy mount wrapper), dynamically imports
 * {@link verifyStagedUpdateFreshness} to keep `setupServiceWorker` out of the initial entry bundle,
 * emits analytics telemetry when an update prompt is displayed, and delegates confirmation to
 * {@link applyStagedServiceWorkerUpdate}.
 *
 * @returns The rendered {@link UpdatePrompt} dialog, or `null` when no verified update is pending.
 *
 * @see {@link UpdatePromptDialogProps}
 * @see {@link UpdatePrompt}
 * @see {@link trackVirtualPageView}
 * @see {@link ./UpdatePromptDialog.test.tsx Unit Tests}
 * @see {@link ./UpdatePromptDialog.stories.tsx Storybook}
 *
 * @component
 *
 * @category Components
 *
 * @example
 * ```tsx
 * <UpdatePromptDialog />
 * // mounts update listener and renders dialog when a verified update arrives
 * ```
 */
export const UpdatePromptDialog: FC<UpdatePromptDialogProps> = ({ initialEvent = null }) => {
	const { t } = useTranslation();
	const [showUpdatePrompt, setShowUpdatePrompt] = useState(false);
	const hasDismissedRef = useRef(false);
	const updateSWRef = useRef<((reloadPage?: boolean) => Promise<void>) | undefined>(undefined);
	const handledInitialEventRef = useRef<CustomEvent | null>(null);

	useEffect(() => {
		const handleNewVersion = async (event: Event) => {
			if (!(event instanceof CustomEvent)) return;

			const updateSW =
				typeof event.detail === "function" ?
					(event.detail as (reloadPage?: boolean) => Promise<void>)
				:	undefined;

			const openPrompt = () => {
				hasDismissedRef.current = false;
				updateSWRef.current = updateSW ?? (async () => {});
				setShowUpdatePrompt(true);
			};

			try {
				const swModule = await import("@/utils/system/setupServiceWorker");

				if (typeof swModule?.verifyStagedUpdateFreshness !== "function") {
					return;
				}

				const shouldPrompt = await swModule.verifyStagedUpdateFreshness(updateSW);

				if (shouldPrompt) {
					openPrompt();
				}
			} catch {
				openPrompt();
			}
		};

		if (initialEvent && handledInitialEventRef.current !== initialEvent) {
			handledInitialEventRef.current = initialEvent;
			void handleNewVersion(initialEvent);
		}

		window.addEventListener("new-version-available", handleNewVersion);

		return () => {
			window.removeEventListener("new-version-available", handleNewVersion);
		};
	}, [initialEvent]);

	useEffect(() => {
		if (showUpdatePrompt) {
			trackVirtualPageView({
				appName: t("appName", { defaultValue: "NMS Optimizer" }),
				hash: "update",
				topic: t("dialogs.titles.updatePrompt", {
					defaultValue: "Update Available",
				}),
			});
		}
	}, [showUpdatePrompt, t]);

	const handleRefresh = () => {
		sendEvent({
			action: "select_content",
			category: "ui",
			content_type: "app_update",
			item_id: "refresh_now",
			nonInteraction: false,
		});
		void import("@/utils/system/setupServiceWorker")
			.then((swModule) => {
				if (typeof swModule?.applyStagedServiceWorkerUpdate === "function") {
					return swModule.applyStagedServiceWorkerUpdate(updateSWRef.current);
				}
			})
			.catch(() => {
				window.location.reload();
			});
	};

	const handleDismissUpdatePrompt = () => {
		if (hasDismissedRef.current) return;
		hasDismissedRef.current = true;
		sendDeferredEvent({
			action: "select_content",
			category: "ui",
			content_type: "app_update",
			item_id: "later",
			nonInteraction: false,
		});
		setShowUpdatePrompt(false);
	};

	if (!showUpdatePrompt) {
		return null;
	}

	return (
		<UpdatePrompt
			isOpen={showUpdatePrompt}
			onDismiss={handleDismissUpdatePrompt}
			onRefresh={handleRefresh}
		/>
	);
};
