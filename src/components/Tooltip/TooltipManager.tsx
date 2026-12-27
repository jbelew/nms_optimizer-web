/**
 * Singleton tooltip viewport management module.
 *
 * @remarks
 * Renders the single Radix Tooltip instance driven by {@link useTooltipStore}
 * so the application never mounts duplicate tooltip portals across grid cells or controls.
 *
 * @see {@link TooltipManager}
 *
 * @category Components
 */

import React from "react";
import { Tooltip } from "@radix-ui/themes";

import { useTooltipStore } from "./tooltipStore";

/**
 * Renders the singleton application tooltip overlay positioned over the active trigger.
 *
 * @remarks
 * Subscribes directly to {@link useTooltipStore} without requiring a root Context provider.
 *
 * @returns The active Radix Tooltip portal anchored to an inert fixed element, or `null` when idle.
 *
 * @see {@link useTooltipStore}
 * @see {@link ConditionalTooltip}
 *
 * @component
 *
 * @category Components
 *
 * @example
 * ```tsx
 * <TooltipManager />
 * // mounts TooltipManager overlay
 * ```
 */
export const TooltipManager: React.FC = () => {
	const isOpen = useTooltipStore((state) => state.isOpen);
	const label = useTooltipStore((state) => state.label);
	const rect = useTooltipStore((state) => state.rect);

	if (!rect) return null;

	const style: React.CSSProperties = {
		height: rect.height,
		left: rect.left,
		pointerEvents: "none",
		position: "fixed",
		top: rect.top,
		width: rect.width,
		zIndex: 9999,
	};

	return (
		<Tooltip
			className="font-medium!"
			content={label}
			open={isOpen}
		>
			<div
				aria-hidden="true"
				style={style}
			/>
		</Tooltip>
	);
};
