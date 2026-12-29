import "./TechTreeRow.scss";

import React, { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import {
	Crosshair2Icon,
	ExclamationTriangleIcon,
	LightningBoltIcon,
	MagicWandIcon,
	OpenInNewWindowIcon,
	ResetIcon,
	UpdateIcon,
} from "@radix-ui/react-icons";
import { Button, IconButton, Popover, Text } from "@radix-ui/themes";
import { useTranslation } from "react-i18next";
import { useShallow } from "zustand/react/shallow";

import type { TechTreeRowProps } from "@/types/props";
import { ConditionalTooltip } from "@/components/Tooltip/ConditionalTooltip";
import { useBreakpoint } from "@/hooks/useBreakpoint/useBreakpoint";
import { usePlatformStore } from "@/store/app/platformStore";
import { useGridStore } from "@/store/grid/gridStore";
import { sessionCoordinator } from "@/store/sessionCoordinator";
import { getTechnologyTranslationKey, resolveActiveTechVariant } from "@/store/tech/techRules";
import { useTechStore } from "@/store/tech/techStore";
import { useUiStore } from "@/store/ui/uiStore";
import { sendDeferredEvent } from "@/utils/analytics/tracking";
import { isTouchDevice } from "@/utils/browser/environment";
import {
	optimizationSolver,
	resolveAnalyticsTechName,
} from "@/utils/optimization/optimizationSolver";
import { Logger } from "@/utils/system/monitoring";
import { useAfterNextPaint } from "@/utils/system/postPaint";

/** Default empty array for modules to ensure stable reference across renders. */
const EMPTY_MODULES_ARRAY: { id: string; image: string; label: string; type?: string }[] = [];

/**
 * Props for the {@link BonusStatusIcon} component.
 */
interface BonusStatusIconProps {
	/** Total count of modules in the Technology Variant. If <= 1, no icon is rendered. */
	moduleCount?: number;
	/** Unique identifier for the Technology Category. */
	tech: string;
	/** The actual bonus score achieved in the most recent solve, or `undefined` when hydrated from legacy `localStorage`. */
	techSolvedBonus?: number;
}

/**
 * Renders the appropriate Radix icon element for a solved bonus status type.
 *
 * @param iconType - Status icon key (`"check"`, `"lightning"`, or `"warning"`).
 * @param className - CSS class names applied to the icon.
 * @param style - Inline color style applied to the icon.
 *
 * @returns The rendered icon element, or `null` when unrecognized.
 */
function renderIcon(
	iconType: null | string,
	className: string,
	style: React.CSSProperties,
): React.ReactNode {
	switch (iconType) {
		case "check":
			return (
				<Crosshair2Icon
					className={className}
					style={style}
				/>
			);
		case "lightning":
			return (
				<LightningBoltIcon
					className={className}
					style={style}
				/>
			);
		case "warning":
			return (
				<ExclamationTriangleIcon
					className={className}
					style={style}
				/>
			);
		default:
			return null;
	}
}

/**
 * Displays a status icon representing the optimization quality of a solved Technology Category.
 *
 * @remarks
 * Renders an optimization quality indicator based on solved bonus statistics in `useTechStore`.
 * Returns `null` if `techSolvedBonus` is non-positive, status data is unavailable, or the active
 * Technology Variant has 1 or fewer modules.
 *
 * @param props - Component properties.
 * @param [props.moduleCount] - Total count of modules in the active Technology Variant.
 * @param props.tech - Unique identifier for the Technology Category.
 * @param [props.techSolvedBonus] - The actual bonus achieved in the most recent solve, or `undefined` when hydrated from legacy `localStorage`.
 *
 * @returns The rendered status icon wrapped in a tooltip/popover, or `null`.
 *
 * @see {@link useTechStore}
 * @see {@link ./BonusStatusIcon.test.tsx Unit Tests}
 *
 * @component
 *
 * @category Components
 *
 * @example
 * ```tsx
 * <BonusStatusIcon moduleCount={4} tech="pulse" techSolvedBonus={100} />
 * // renders status icon button when solved bonus > 0 and moduleCount > 1
 * ```
 */
export const BonusStatusIcon: React.FC<BonusStatusIconProps> = ({
	moduleCount,
	tech,
	techSolvedBonus,
}) => {
	const { t } = useTranslation();
	const status = useTechStore((state) => state.bonusStatus[tech] ?? null);

	if (
		(typeof moduleCount === "number" && moduleCount <= 1)
		|| (typeof techSolvedBonus === "number" && techSolvedBonus <= 0)
		|| !status
	) {
		return null;
	}

	const { icon } = status;

	let iconClassName: string;
	let iconStyle: React.CSSProperties;
	let tooltipContent: string;

	switch (icon) {
		case "check":
			iconClassName = "inline-block ";
			iconStyle = { color: "var(--gray-a10)" };
			tooltipContent = t("techTree.tooltips.validSolve");
			break;
		case "lightning":
			iconClassName = "inline-block";
			iconStyle = { color: "var(--amber-a8)" };
			tooltipContent = t("techTree.tooltips.boostedSolve");
			break;
		case "warning":
			iconClassName = "inline-block";
			iconStyle = { color: "var(--red-a8)" };
			tooltipContent = t("techTree.tooltips.insufficientSpace");
			break;
		default:
			return null;
	}

	const renderedIcon = renderIcon(icon, iconClassName, iconStyle);

	if (!renderedIcon) {
		return null;
	}

	const trigger = (
		<button
			aria-label={tooltipContent}
			className="flex cursor-pointer appearance-none border-none bg-transparent p-0"
			type="button"
		>
			{renderedIcon}
		</button>
	);

	if (isTouchDevice()) {
		return (
			<Popover.Root>
				<Popover.Trigger>{trigger}</Popover.Trigger>
				<Popover.Content size="1">
					<Text
						as="p"
						size="1"
						trim="both"
					>
						{tooltipContent}
					</Text>
				</Popover.Content>
			</Popover.Root>
		);
	}

	return <ConditionalTooltip label={tooltipContent}>{trigger}</ConditionalTooltip>;
};

/**
 * Renders a single Technology Category row in the technology sidebar with solve, Technology Reset,
 * status indicator, and Module Selection dialog controls.
 *
 * @remarks
 * Connects directly to `useGridStore`, `useTechStore`, `useUiStore`,
 * `optimizationSolver`, and `sessionCoordinator.resetTechnology` without intermediate Context pass-throughs.
 *
 * @param {TechTreeRowProps} props - Component properties.
 * @param {string} props.tech - Unique Technology Category identifier (e.g., `"pulse"`).
 * @param {TechTreeRowProps["techColor"]} props.techColor - Radix UI accent color for the avatar and badge.
 * @param {string | null} props.techImage - Filename of the technology icon under `/assets/img/tech/`.
 *
 * @returns {JSX.Element} The rendered technology row.
 *
 * @see {@link BonusStatusIcon}
 * @see {@link optimizationSolver}
 * @see {@link sessionCoordinator}
 * @see {@link ./TechTreeRow.test.tsx Unit Tests}
 *
 * @component
 *
 * @category Components
 *
 * @example
 * ```tsx
 * <TechTreeRow tech="pulse" techColor="blue" techImage="pulse.webp" />
 * // renders solve/reset buttons, technology avatar, label, and Module Selection badge
 * ```
 */
export const TechTreeRow = React.memo(({ tech, techColor, techImage }: TechTreeRowProps) => {
	const { t } = useTranslation();
	const solving = useUiStore((state) => state.optimizeStatus.type === "solving");
	const isGridHovered = useUiStore(
		(state) => state.hoveredGridTech !== null && state.hoveredGridTech === tech,
	);
	const scheduleAfterPaint = useAfterNextPaint();
	const isSmallAndUp = useBreakpoint("640px");
	const clearHoveredTech = useUiStore((state) => state.clearHoveredTech);
	const openDialog = useUiStore((state) => state.openModuleSelectionDialog);
	const setHoveredTech = useUiStore((state) => state.setHoveredTech);

	const hasTechInGrid = useGridStore((state) => Boolean(state.activeTechs?.has?.(tech)));
	const isGridFull = useGridStore((state) => Boolean(state.isGridFull));
	const isPointerInsideRef = useRef(false);

	useEffect(() => {
		return () => {
			clearHoveredTech(tech);
		};
	}, [clearHoveredTech, tech]);

	// Run pre-paint so hover highlighting stays aligned with solve completion without a 1-frame flash.
	useLayoutEffect(() => {
		if (!hasTechInGrid && !solving) {
			clearHoveredTech(tech);
		} else if (isPointerInsideRef.current && !isTouchDevice()) {
			setHoveredTech(tech);
		}
	}, [clearHoveredTech, hasTechInGrid, setHoveredTech, solving, tech]);

	const handlePointerEnter = useCallback(
		(event: React.PointerEvent<HTMLDivElement>) => {
			if (event.pointerType === "touch" || isTouchDevice()) {
				return;
			}

			isPointerInsideRef.current = true;

			if (hasTechInGrid) {
				setHoveredTech(tech);
			}
		},
		[hasTechInGrid, setHoveredTech, tech],
	);

	const handlePointerLeave = useCallback(() => {
		isPointerInsideRef.current = false;
		clearHoveredTech(tech);
	}, [clearHoveredTech, tech]);

	const handleFocus = useCallback(
		(event: React.FocusEvent<HTMLDivElement>) => {
			if (!hasTechInGrid || solving || isTouchDevice()) {
				return;
			}

			if (event.target instanceof HTMLElement) {
				let isFocusVisible: boolean;

				try {
					isFocusVisible = event.target.matches(":focus-visible");
				} catch {
					isFocusVisible = false;
				}

				if (isFocusVisible) {
					setHoveredTech(tech);
				}
			}
		},
		[hasTechInGrid, setHoveredTech, solving, tech],
	);

	const handleBlur = useCallback(
		(event: React.FocusEvent<HTMLDivElement>) => {
			if (
				!isPointerInsideRef.current
				&& !event.currentTarget.contains(event.relatedTarget as Node | null)
			) {
				clearHoveredTech(tech);
			}
		},
		[clearHoveredTech, tech],
	);

	const { activeGroupType, checkedModulesCount, techGroup, techSolvedBonus } = useTechStore(
		useShallow((state) => ({
			activeGroupType: state.activeGroups?.[tech] || "normal",
			checkedModulesCount: state.checkedModules?.[tech]?.length ?? 0,
			techGroup: state.techGroups?.[tech],
			techSolvedBonus: state.solvedBonus?.[tech],
		})),
	);

	const activeGroup = resolveActiveTechVariant(techGroup, activeGroupType);
	const modules = activeGroup?.modules || EMPTY_MODULES_ARRAY;

	const handleReset = useCallback(() => {
		const gaTech = resolveAnalyticsTechName(tech, useTechStore.getState().checkedModules);
		sendDeferredEvent({
			action: "reset_grid",
			category: "ui",
			nonInteraction: false,
			platform: usePlatformStore.getState().selectedPlatform,
			reset_scope: "technology",
			tech: gaTech,
		});
		scheduleAfterPaint(() => {
			performance.mark("reset-start");

			try {
				sessionCoordinator.resetTechnology(tech);
			} catch (error) {
				Logger.error("Failed to reset technology in grid:", error);
			}

			performance.mark("reset-end");
			performance.measure("reset-duration", "reset-start", "reset-end");
		}, "reset");
	}, [scheduleAfterPaint, tech]);

	const handleOptimizeClick = useCallback(() => {
		void Promise.resolve(optimizationSolver.optimize(tech)).catch((error) => {
			Logger.error("Failed to optimize technology:", error);
		});
	}, [tech]);

	const handleOpenDialog = useCallback(() => {
		scheduleAfterPaint(() => {
			openDialog({ tech, techColor, techImage });
		}, "open");
	}, [openDialog, scheduleAfterPaint, tech, techColor, techImage]);

	const translationKeyPart = getTechnologyTranslationKey(tech, techImage);
	const translatedTechName = t(`technologies.${translationKeyPart}`);

	const baseImagePath = "/assets/img/tech/";
	const versionParam = `?v=${__APP_VERSION__}`;
	const resolvedImage = techImage || "infra.webp";
	const imagePath = `${baseImagePath}${resolvedImage}${versionParam}`;
	const imagePath2x = `${baseImagePath}${resolvedImage.replace(/\.(webp|png|jpg|jpeg)$/, "@2x.$1")}${versionParam}`;

	const optimizeTooltipLabel =
		isGridFull && !hasTechInGrid ? t("techTree.tooltips.gridFull")
		: hasTechInGrid ? t("techTree.tooltips.update")
		: t("techTree.tooltips.solve");

	const OptimizeIconComponent = hasTechInGrid ? UpdateIcon : MagicWandIcon;
	const isOptimizeButtonDisabled =
		(isGridFull && !hasTechInGrid) || solving || checkedModulesCount === 0;

	const badgeContent = (
		<div>
			<Button
				aria-label={`x${checkedModulesCount} - ${t("moduleSelection.tooltip", {
					count: checkedModulesCount,
					techName: translatedTechName,
				})}`}
				className="ml-1! align-top font-mono! tabular-nums disabled:pointer-events-none"
				color={hasTechInGrid ? "gray" : techColor}
				disabled={modules.length === 1 || (isGridFull && !hasTechInGrid) || solving}
				onClick={handleOpenDialog}
				radius="medium"
				size="1"
				variant={modules.length === 1 ? "surface" : "solid"}
			>
				x{checkedModulesCount}
				<OpenInNewWindowIcon />
			</Button>
		</div>
	);

	const rowClasses = [
		"optimizationButton",
		"techRow",
		"mb-3",
		"flex",
		"items-center",
		"gap-2",
		"last:mb-1",
	];
	if (hasTechInGrid) rowClasses.push("techRow--placed");
	if (isGridHovered) rowClasses.push("techRow--highlighted");

	return (
		<div className={rowClasses.join(" ")}>
			<ConditionalTooltip label={optimizeTooltipLabel}>
				<IconButton
					aria-label={`${optimizeTooltipLabel} ${translatedTechName}`}
					className={`techRow__resetButton ${!isOptimizeButtonDisabled ? "cursor-pointer!" : ""}`}
					disabled={isOptimizeButtonDisabled}
					id={tech}
					onClick={handleOptimizeClick}
				>
					<OptimizeIconComponent />
				</IconButton>
			</ConditionalTooltip>

			<ConditionalTooltip label={t("techTree.tooltips.reset")}>
				<IconButton
					aria-label={`${t("techTree.tooltips.reset")} ${translatedTechName}`}
					className={`techRow__resetButton ${hasTechInGrid && !solving ? "cursor-pointer!" : ""}`}
					disabled={!hasTechInGrid || solving}
					onClick={handleReset}
				>
					<ResetIcon />
				</IconButton>
			</ConditionalTooltip>

			<span
				className="rt-reset rt-AvatarRoot rt-r-size-2 rt-variant-soft rt-r-ml-1 shrink-0 overflow-hidden"
				data-accent-color={techColor}
				data-radius="full"
			>
				<img
					alt={translatedTechName}
					className="rt-AvatarImage h-8 w-8 object-cover"
					decoding="async"
					height={32}
					src={imagePath}
					srcSet={`${imagePath} 1x, ${imagePath2x} 2x`}
					width={32}
				/>
			</span>

			<div className="grid min-w-0 flex-1 grid-cols-[1fr_auto] items-center gap-2">
				<Text
					as="div"
					className="techRow__label min-w-0 leading-snug! wrap-break-word hyphens-auto sm:leading-tight!"
					size={isSmallAndUp ? "3" : "2"}
					trim="both"
					weight="medium"
					wrap="pretty"
				>
					{translatedTechName}
				</Text>

				<div className="flex items-center justify-end gap-1">
					{hasTechInGrid && modules.length > 1 && (
						<BonusStatusIcon
							moduleCount={modules.length}
							tech={tech}
							techSolvedBonus={techSolvedBonus}
						/>
					)}
					<div
						className="techRow__moduleCount"
						onBlur={handleBlur}
						onFocus={handleFocus}
						onPointerEnter={handlePointerEnter}
						onPointerLeave={handlePointerLeave}
					>
						{modules.length > 1 ?
							<ConditionalTooltip
								label={t("moduleSelection.tooltip", {
									techName: translatedTechName,
								})}
							>
								{badgeContent}
							</ConditionalTooltip>
						:	badgeContent}
					</div>
				</div>
			</div>
		</div>
	);
});

TechTreeRow.displayName = "TechTreeRow";
