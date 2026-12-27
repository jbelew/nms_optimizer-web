import React from "react";

import type { PageName } from "@/routeConfig";
import { isPlainLeftClick, useDialog } from "@/utils/system/dialogUtils";

/**
 * Props for the {@link RoutedDialogLink} anchor primitive.
 *
 * @category Components
 */
export interface RoutedDialogLinkProps extends Omit<
	React.AnchorHTMLAttributes<HTMLAnchorElement>,
	"href"
> {
	/** Target Routed Dialog identifier resolved via {@link useDialog}. */
	dialog: PageName;
	/** Prevents navigation when `true` while keeping accessible disabled semantics. */
	disabled?: boolean;
	/** Optional override handler invoked for unmodified primary left-clicks. */
	onActivate?: () => void;
	/** Optional element ID inside the target dialog to scroll into view. */
	section?: string;
}

/**
 * Canonical anchor element for navigating to localized, trailing-slash Routed Dialog routes.
 *
 * @remarks
 * Centralizes `href` generation (including active locale prefix, trailing slash, and
 * sanitized `?platform=` query parameters), native middle/modifier-click preservation,
 * disabled semantics, and SPA navigation via {@link useDialog}.
 *
 * @see {@link RoutedDialogLinkProps}
 * @see {@link useDialog}
 *
 * @component
 *
 * @category Components
 *
 * @example
 * ```tsx
 * <RoutedDialogLink dialog="instructions">Instructions</RoutedDialogLink>
 * // mounts localized <a href="/instructions/"> anchor with SPA navigation
 * ```
 */
export const RoutedDialogLink = React.forwardRef<HTMLAnchorElement, RoutedDialogLinkProps>(
	(
		{
			children,
			dialog,
			disabled = false,
			onActivate,
			onAuxClick,
			onClick,
			section,
			tabIndex,
			...rest
		},
		ref,
	) => {
		const { getDialogHref, openDialog } = useDialog();
		const href = getDialogHref(dialog);

		return (
			<a
				{...rest}
				aria-disabled={disabled || undefined}
				href={href}
				onAuxClick={(event) => {
					if (disabled) {
						event.preventDefault();

						return;
					}

					onAuxClick?.(event);
				}}
				onClick={(event) => {
					if (disabled) {
						event.preventDefault();

						return;
					}

					onClick?.(event);

					if (isPlainLeftClick(event)) {
						event.preventDefault();

						if (onActivate) {
							onActivate();
						} else {
							openDialog(dialog, section ? { section } : undefined);
						}
					}
				}}
				ref={ref}
				tabIndex={disabled ? -1 : tabIndex}
			>
				{children}
			</a>
		);
	},
);

RoutedDialogLink.displayName = "RoutedDialogLink";
