/**
 * Mobile-optimized navigation and management toolbar module.
 *
 * @remarks
 * This module provides the `MobileToolbar` component, a responsive,
 * scroll-aware interface for accessing critical application features on
 * small-screen devices.
 *
 * @see {@link MobileToolbar}
 * @see {@link ./MobileToolbar.stories.tsx Storybook}
 *
 * @category Components
 */

import React, { useEffect, useTransition } from "react";
import {
	CounterClockwiseClockIcon,
	DownloadIcon,
	EyeOpenIcon,
	FileIcon,
	PieChartIcon,
	Share1Icon,
} from "@radix-ui/react-icons";
import { Root as ToolbarRoot, ToggleGroup as ToolbarToggleGroup } from "@radix-ui/react-toolbar";
import { IconButton } from "@radix-ui/themes";
import { useTranslation } from "react-i18next";

import { LanguageSelector } from "@/components/LanguageSelector/LanguageSelector";
import { useBuildFileManager } from "@/hooks/useBuildFileManager/useBuildFileManager";
import { registerToolbarForceShow } from "@/hooks/useScrollGridIntoView/useScrollGridIntoView";
import { useScrollHide } from "@/hooks/useScrollHide/useScrollHide";
import { usePlatformStore } from "@/store/app/platformStore";
import { useGridStore } from "@/store/grid/gridStore";
import { sessionCoordinator } from "@/store/sessionCoordinator";
import { useUiStore } from "@/store/ui/uiStore";
import { sendDeferredEvent } from "@/utils/analytics/tracking";
import { isPlainLeftClick, useDialog } from "@/utils/system/dialogUtils";

/**
 * A responsive toolbar designed for mobile devices.
 *
 * @remarks
 * This component provides quick access to core build management features (Save, Load, Share)
 * and utility functions (Language, Accessibility, Stats) in a compact, top-pinned layout.
 * It owns its scroll-hide lifecycle via {@link useScrollHide} and registers `forceShow` with
 * {@link registerToolbarForceShow} so programmatic grid scrolling reveals the toolbar.
 *
 * @returns The rendered mobile toolbar.
 *
 * @see {@link LanguageSelector}
 * @see {@link useUiStore}
 * @see {@link useGridStore}
 * @see {@link useBuildFileManager}
 * @see {@link ./MobileToolbar.test.tsx Unit Tests}
 * @see {@link ./MobileToolbar.stories.tsx Storybook}
 *
 * @component
 *
 * @category Components
 *
 * @example
 * ```tsx
 * <MobileToolbar />
 * // renders animated top toolbar on mobile viewports
 * ```
 */
export const MobileToolbar: React.FC = () => {
	const { t } = useTranslation();
	const { getDialogHref, openDialog } = useDialog();
	const a11yMode = useUiStore((state) => state.a11yMode);
	const toggleA11yMode = useUiStore((state) => state.toggleA11yMode);
	const isSharedGrid = useGridStore((state) => state.isSharedGrid);
	const hasModulesInGrid = useGridStore((state) => state.hasModulesInGrid);
	const solving = useUiStore((state) => state.optimizeStatus.type === "solving");
	const { forceShow, isVisible, toolbarRef } = useScrollHide(80);
	const { handleLoadBuild, handleSaveBuild, isLoadPending, isSavePending } =
		useBuildFileManager();
	const [isSharePending, startShareTransition] = useTransition();

	useEffect(() => {
		registerToolbarForceShow(forceShow);
	}, [forceShow]);

	/**
	 * Generates a share link and opens the share dialog.
	 *
	 * @returns Side-effects only.
	 */
	const handleShareClick = () => {
		startShareTransition(() => {
			const shareUrl = sessionCoordinator.getShareUrl();
			openDialog(null, { shareUrl });
		});
		sendDeferredEvent({
			action: "share",
			category: "ui",
			method: "url",
			nonInteraction: false,
			platform: usePlatformStore.getState().selectedPlatform,
		});
	};

	/**
	 * Toggles Focus Mode and records the updated preference via deferred analytics.
	 *
	 * @returns Side-effects only.
	 */
	const handleToggleFocusMode = () => {
		const nextEnabled = !a11yMode;
		toggleA11yMode();
		sendDeferredEvent({
			action: "select_content",
			category: "ui",
			content_type: "focus_mode",
			item_id: nextEnabled ? "enabled" : "disabled",
			nonInteraction: false,
		});
	};

	return (
		<ToolbarRoot
			className="fixed top-0 right-0 left-0 z-50 -mb-px flex items-center justify-between gap-2 border-b border-b-[var(--accent-3)] py-2 transition-transform duration-300 ease-in-out"
			ref={toolbarRef as React.Ref<HTMLDivElement>}
			style={{
				backgroundColor: "var(--accent-4)",
				paddingLeft: "var(--app-safe-pl)",
				paddingRight: "var(--app-safe-pr)",
				transform: isVisible ? "translateY(0)" : "translateY(calc(-100% - 8px))",
				WebkitUserSelect: "none",
			}}
		>
			<ToolbarToggleGroup
				aria-label={t("buttons.buildManagement") ?? ""}
				className="flex items-center gap-2"
				type="multiple"
			>
				{/* Load/Save/Share buttons for mobile - far left */}
				<IconButton
					aria-label={t("buttons.loadBuild") ?? ""}
					disabled={solving || isLoadPending || isSharedGrid}
					onClick={handleLoadBuild}
					size="2"
					variant="soft"
				>
					<FileIcon />
				</IconButton>
				<IconButton
					aria-label={t("buttons.saveBuild") ?? ""}
					disabled={solving || !hasModulesInGrid || isSavePending || isSharedGrid}
					onClick={handleSaveBuild}
					size="2"
					variant="soft"
				>
					<DownloadIcon />
				</IconButton>
				<IconButton
					aria-label={t("buttons.share") ?? ""}
					disabled={solving || !hasModulesInGrid || isSharePending || isSharedGrid}
					onClick={handleShareClick}
					size="2"
					variant="soft"
				>
					<Share1Icon className="h-4 w-4" />
				</IconButton>
			</ToolbarToggleGroup>

			<ToolbarToggleGroup
				aria-label={t("buttons.utilities") ?? ""}
				className="flex items-center gap-2"
				type="multiple"
			>
				<IconButton
					asChild
					size="2"
					variant="soft"
				>
					<a
						aria-label={t("buttons.changelog") ?? ""}
						href={getDialogHref("changelog")}
						onClick={(event) => {
							if (isPlainLeftClick(event)) {
								event.preventDefault();
								openDialog("changelog");
							}
						}}
					>
						<CounterClockwiseClockIcon className="h-4 w-4" />
					</a>
				</IconButton>

				<IconButton
					asChild
					size="2"
					variant="soft"
				>
					<a
						aria-label={t("buttons.userStats") ?? ""}
						href={getDialogHref("userstats")}
						onClick={(event) => {
							if (isPlainLeftClick(event)) {
								event.preventDefault();
								openDialog("userstats");
							}
						}}
					>
						<PieChartIcon className="h-4 w-4" />
					</a>
				</IconButton>

				{/* Focus Mode switch */}
				<IconButton
					aria-label={t("buttons.accessibility") ?? ""}
					onClick={handleToggleFocusMode}
					size="2"
					variant={a11yMode ? "solid" : "surface"}
				>
					<EyeOpenIcon className="h-4 w-4" />
				</IconButton>

				<LanguageSelector />
			</ToolbarToggleGroup>
		</ToolbarRoot>
	);
};

MobileToolbar.displayName = "MobileToolbar";
