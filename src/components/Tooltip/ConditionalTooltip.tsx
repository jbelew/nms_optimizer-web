/**
 * Touch-aware singleton tooltip trigger module.
 *
 * @remarks
 * Suppresses tooltips on touch devices while forwarding pointer and click handlers
 * directly to the singleton {@link useTooltipStore} overlay on pointer hardware.
 *
 * @see {@link ConditionalTooltip}
 * @see {@link ./ConditionalTooltip.test.tsx Tests}
 *
 * @category Components
 */

import React, { memo, useCallback } from "react";

import { isTouchDevice } from "@/utils/browser/environment";

import { hideTooltip, showTooltip } from "./tooltipStore";

/**
 * Props for the {@link ConditionalTooltip} component.
 *
 * @category Components
 */
interface ConditionalTooltipProps {
	/** Child element that triggers the tooltip on hover. */
	children: React.ReactNode;
	/** Delay in milliseconds before the tooltip appears. */
	delayDuration?: number;
	/** Text content displayed inside the tooltip. */
	label: string;
}

/**
 * Attaches singleton tooltip triggers on pointer devices while suppressing them on touch devices.
 *
 * @remarks
 * Invokes {@link showTooltip} and {@link hideTooltip} directly so triggers work in any
 * component tree or test without requiring a root Context provider.
 *
 * @see {@link ConditionalTooltipProps}
 * @see {@link showTooltip}
 * @see {@link hideTooltip}
 * @see {@link isTouchDevice}
 * @see {@link ./ConditionalTooltip.test.tsx Tests}
 *
 * @component
 *
 * @category Components
 *
 * @example
 * ```tsx
 * <ConditionalTooltip label="Helpful text">
 *   <button>Hover me</button>
 * </ConditionalTooltip>
 * // mounts ConditionalTooltip
 * ```
 */
export const ConditionalTooltip: React.FC<ConditionalTooltipProps> = memo(
	({ children, delayDuration = 500, label }) => {
		const isTouch = isTouchDevice();

		const handlePointerEnter = useCallback(
			(e: React.PointerEvent) => {
				const rect = e.currentTarget.getBoundingClientRect();
				showTooltip(label, rect, delayDuration);

				const props = (children as React.ReactElement).props as {
					onPointerEnter?: React.PointerEventHandler;
				};

				if (typeof props.onPointerEnter === "function") {
					props.onPointerEnter(e);
				}
			},
			[children, delayDuration, label],
		);

		const handlePointerLeave = useCallback(
			(e: React.PointerEvent) => {
				hideTooltip();

				const props = (children as React.ReactElement).props as {
					onPointerLeave?: React.PointerEventHandler;
				};

				if (typeof props.onPointerLeave === "function") {
					props.onPointerLeave(e);
				}
			},
			[children],
		);

		const handleClick = useCallback(
			(e: React.MouseEvent) => {
				hideTooltip();

				const props = (children as React.ReactElement).props as {
					onClick?: React.MouseEventHandler;
				};

				if (typeof props.onClick === "function") {
					props.onClick(e);
				}
			},
			[children],
		);

		if (isTouch) {
			return <>{children}</>;
		}

		return React.isValidElement(children) ?
				React.cloneElement(
					children as React.ReactElement,
					{
						onClick: handleClick,
						onPointerEnter: handlePointerEnter,
						onPointerLeave: handlePointerLeave,
					} as React.HTMLAttributes<HTMLElement>,
				)
			:	(children as unknown as React.ReactElement);
	},
);

ConditionalTooltip.displayName = "ConditionalTooltip";
