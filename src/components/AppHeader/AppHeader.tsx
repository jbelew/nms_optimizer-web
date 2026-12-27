import "./AppHeader.scss";

import React from "react";
import {
	CounterClockwiseClockIcon,
	EyeOpenIcon,
	PieChartIcon,
	RocketIcon,
} from "@radix-ui/react-icons";
import { Flex, Heading, IconButton, Popover, Separator, Switch } from "@radix-ui/themes";
import { Trans, useTranslation } from "react-i18next";

import nmslogo from "@/assets/img/nms-icon.svg";
import { ConditionalTooltip } from "@/components/ConditionalTooltip/ConditionalTooltip";
import { LanguageSelector } from "@/components/LanguageSelector/LanguageSelector";
import { useBreakpoint } from "@/hooks/useBreakpoint/useBreakpoint";
import { useGridStore } from "@/store/grid/gridStore";
import { useUiStore } from "@/store/ui/uiStore";
import { sendDeferredEvent } from "@/utils/analytics/tracking";
import { isPlainLeftClick, useDialog } from "@/utils/system/dialogUtils";
import { lazyNamed } from "@/utils/system/lazyNamed";

/**
 * Lazy-loaded popover content displaying Easter egg portal coordinates.
 */
const EasterEggCoordinates = lazyNamed(() => import("./EasterEggCoordinates"));

/**
 * Props for the {@link AppHeader} component.
 */
interface AppHeaderProps {
	/**
	 * Optional override callback when the Changelog button is clicked.
	 *
	 * @default () => openDialog("changelog")
	 */
	onShowChangelog?: () => void;
}

/**
 * Global application header component.
 *
 * @remarks
 * Self-contained header module that renders the application branding, Easter egg popover,
 * accessibility toggle, language selector, and Routed Dialog triggers (`changelog`, `userstats`, `performance`),
 * automatically hiding non-applicable controls when viewing a Shared Grid or on small viewports.
 *
 * @param props - Optional component properties.
 *
 * @returns The rendered banner header element.
 *
 * @see {@link useDialog}
 * @see {@link ./AppHeader.test.tsx Unit Tests}
 * @see {@link ./AppHeader.stories.tsx Storybook}
 *
 * @component
 *
 * @category Components
 *
 * @example
 * ```tsx
 * <AppHeader />
 * // renders <header class="app-header" role="banner">...</header>
 * ```
 */
const AppHeader: React.FC<AppHeaderProps> = ({ onShowChangelog }) => {
	const { i18n, t } = useTranslation();
	const { activeDialog, getDialogHref, openDialog } = useDialog();
	const isLg = useBreakpoint("1024px");
	const isSm = useBreakpoint("640px");
	const a11yMode = useUiStore((state) => state.a11yMode);
	const toggleA11yMode = useUiStore((state) => state.toggleA11yMode);
	const isSharedGrid = useGridStore((state) => state.isSharedGrid);
	const isDockerBuild = import.meta.env.VITE_DOCKER === "true";

	const handleShowChangelog = onShowChangelog ?? (() => openDialog("changelog"));
	const WorkspaceTitleTag = activeDialog ? "div" : "h1";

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

	const focusModeToggle = (
		<ConditionalTooltip label={t("buttons.accessibility") ?? ""}>
			<Flex
				align="center"
				gap={{ initial: "2", md: "1" }}
			>
				<EyeOpenIcon
					aria-hidden="true"
					style={{ color: "var(--accent-a11)" }}
				/>
				<Switch
					aria-label={t("buttons.accessibility") ?? ""}
					checked={a11yMode}
					onCheckedChange={handleToggleFocusMode}
					variant="soft"
				/>
			</Flex>
		</ConditionalTooltip>
	);

	return (
		<header
			className="app-header"
			key={i18n.language}
			role="banner"
		>
			{!isSharedGrid && !isLg && isSm && (
				<Flex
					className="app-header__controls app-header__controls--left"
					gap="2"
				>
					{focusModeToggle}
				</Flex>
			)}

			{!isSharedGrid && isSm && (
				<Flex
					className="app-header__controls app-header__controls--right"
					gap="2"
				>
					<ConditionalTooltip label={t("buttons.changelog") ?? ""}>
						<IconButton
							asChild
							variant="soft"
						>
							<a
								aria-label={t("buttons.changelog") ?? ""}
								href={getDialogHref("changelog")}
								onClick={(event) => {
									if (isPlainLeftClick(event)) {
										event.preventDefault();
										handleShowChangelog();
									}
								}}
								onMouseEnter={() => {
									void import("@/components/AppDialog/Markdown/MarkdownContentRenderer");
								}}
							>
								<CounterClockwiseClockIcon className="h-4 w-4 sm:h-5 sm:w-5" />
							</a>
						</IconButton>
					</ConditionalTooltip>

					{!isDockerBuild && (
						<ConditionalTooltip label={t("buttons.userStats") ?? ""}>
							<IconButton
								asChild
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
									onMouseEnter={() => {
										void import("@/components/AppDialog/UserStats/UserStatsDialog");
									}}
								>
									<PieChartIcon className="h-4 w-4 sm:h-5 sm:w-5" />
								</a>
							</IconButton>
						</ConditionalTooltip>
					)}

					{!isDockerBuild && isLg && (
						<ConditionalTooltip label="I'm a nerd!">
							<IconButton
								aria-label="Performance Metrics"
								onClick={() => openDialog("performance")}
								onMouseEnter={() => {
									void import("@/components/AppDialog/Performance/performanceChart");
								}}
								variant="soft"
							>
								<RocketIcon className="h-4 w-4 sm:h-5 sm:w-5" />
							</IconButton>
						</ConditionalTooltip>
					)}

					{isLg && focusModeToggle}
					<LanguageSelector />
				</Flex>
			)}

			<div
				aria-label="No Man's Sky Logo"
				className="app-header__logo-text"
				role="img"
			>
				NO MAN'S SKY
			</div>

			<Flex
				align="center"
				className="app-header__separator-container"
				gap="2"
				my="1"
				width="100%"
			>
				<Separator
					className="flex-1"
					decorative
					orientation="horizontal"
					size="1"
				/>

				<Popover.Root>
					<Popover.Trigger>
						<button
							aria-label={t("buttons.showEasterEgg") ?? ""}
							className="app-header__logo-button"
							onClick={() => {
								sendDeferredEvent({
									action: "earn_virtual_currency",
									category: "ui",
									nonInteraction: false,
									value: 1,
									virtual_currency_name: "easter_egg",
								});
							}}
							type="button"
						>
							<img
								alt=""
								className="app-header__logo-image pt-[3px]"
								height="16"
								src={nmslogo}
								width="10"
							/>
						</button>
					</Popover.Trigger>
					<Popover.Content size="1">
						<React.Suspense fallback={null}>
							<EasterEggCoordinates />
						</React.Suspense>
					</Popover.Content>
				</Popover.Root>

				<Separator
					className="flex-1"
					decorative
					orientation="horizontal"
					size="1"
				/>
			</Flex>

			<Heading
				align="center"
				asChild
				className="app-header__title"
				mt="1"
				size={isSm ? "3" : "2"}
				wrap="pretty"
			>
				<WorkspaceTitleTag>
					<span className="sr-only whitespace-pre">{"No Man's Sky - "}</span>
					<Trans
						components={{
							1: <span style={{ color: "var(--accent-11)" }} />,
						}}
						i18nKey="appHeader.subTitle"
					/>
					<span
						className="font-medium"
						style={{ color: "var(--gray-11)" }}
					>
						{" "}
						{__APP_VERSION__}
					</span>
				</WorkspaceTitleTag>
			</Heading>
		</header>
	);
};

export default AppHeader;
