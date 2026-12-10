import "./AppDialog.scss";

import type { ReactNode } from "react";
import React, { createContext, useEffect, useMemo, useRef, useState } from "react";
import {
	Close as DialogClose,
	Content as DialogContent,
	Description as DialogDescription,
	Overlay as DialogOverlay,
	Portal as DialogPortal,
	Root as DialogRoot,
	Title as DialogTitle,
} from "@radix-ui/react-dialog";
import { Cross2Icon } from "@radix-ui/react-icons";
import { IconButton, Separator, Theme } from "@radix-ui/themes";
import { useTranslation } from "react-i18next";

import { getDialogIconAndStyle } from "@/utils/icons/iconRegistry";
import { getPageById } from "@shared/page-registry.js";

interface AppDialogContextValue {
	isOpen: boolean;
	onClose: () => void;
	size: "default" | "full" | "wide";
}

const AppDialogContext = createContext<AppDialogContextValue | null>(null);

interface AppDialogProps {
	children: ReactNode;
	className?: string;
	isOpen: boolean;
	/** Whether to attach `data-nosnippet` to the dialog content so crawlers skip transient UI copy. */
	noSnippet?: boolean;
	onClose: () => void;
	size?: "default" | "full" | "wide";
}

/**
 * A compound dialog component providing layout and context.
 *
 * @remarks
 * Manages Escape-key dismissal, Radix Dialog portal/overlay composition, and `AppDialogContext` propagation.
 *
 * @see {@link AppDialogProps}
 *
 * @component
 *
 * @category Components
 *
 * @example
 * ```tsx
 * <AppDialog.Root isOpen={isOpen} onClose={handleClose}>
 *   <AppDialog.Title title="Settings" />
 * </AppDialog.Root>
 * // renders modal dialog root
 * ```
 */
const AppDialogRoot: React.FC<AppDialogProps> = ({
	children,
	className = "",
	isOpen,
	noSnippet = false,
	onClose,
	size = "default",
}) => {
	const { t } = useTranslation();
	useEffect(() => {
		if (!isOpen) return;

		const handleEscapeKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
		window.addEventListener("keydown", handleEscapeKey);

		return () => window.removeEventListener("keydown", handleEscapeKey);
	}, [isOpen, onClose]);

	const contextValue = useMemo(() => ({ isOpen, onClose, size }), [isOpen, onClose, size]);

	return (
		<AppDialogContext.Provider value={contextValue}>
			<DialogRoot
				onOpenChange={(open) => !open && onClose()}
				open={isOpen}
			>
				<DialogPortal>
					<Theme>
						<DialogOverlay className="appDialog__overlay" />
						<DialogContent
							className={`appDialog__content ${
								size !== "default" ? `appDialog__content--${size}` : ""
							} ${className}`}
							data-nosnippet={noSnippet ? "" : undefined}
						>
							{children}

							<DialogClose asChild>
								<IconButton
									aria-label={t("common.closeDialog")}
									className="dialog-close"
									size="1"
									variant="ghost"
								>
									<Cross2Icon />
								</IconButton>
							</DialogClose>
						</DialogContent>
					</Theme>
				</DialogPortal>
			</DialogRoot>
		</AppDialogContext.Provider>
	);
};

/**
 * Props for the {@link AppDialogTitle} component.
 */
interface AppDialogTitleProps {
	children?: ReactNode;
	headerIcon?: ReactNode;
	pageId?: string;
	title?: string;
	titleKey?: string;
}

/**
 * Title component for AppDialog.
 *
 * @remarks
 * Resolves header title text and icon directly from the Page Registry when `pageId` or `titleKey` is provided.
 *
 * @see {@link AppDialogTitleProps}
 *
 * @component
 *
 * @category Components
 *
 * @example
 * ```tsx
 * <AppDialogTitle pageId="about" />
 * // renders styled dialog header and separator
 * ```
 */
const AppDialogTitle: React.FC<AppDialogTitleProps> = ({
	children,
	headerIcon,
	pageId,
	title,
	titleKey,
}) => {
	const { t } = useTranslation();
	const page = pageId ? getPageById(pageId) : undefined;
	const resolvedTitleKey = titleKey || page?.dialogTitleKey;
	const { IconComponent, style } = getDialogIconAndStyle(resolvedTitleKey);

	const displayTitle = children || (resolvedTitleKey ? t(resolvedTitleKey) : title);

	return (
		<div>
			<DialogTitle asChild>
				<h1 className="heading-styled flex items-start gap-2 text-xl sm:text-2xl">
					{(headerIcon || IconComponent) && (
						<div className="mt-px shrink-0 sm:mt-[4px]">
							{headerIcon
								|| (IconComponent && (
									<IconComponent
										className="h-6 w-6"
										style={style}
									/>
								))}
						</div>
					)}
					<span className={headerIcon || IconComponent ? "mr-6" : ""}>
						{displayTitle}
					</span>
				</h1>
			</DialogTitle>
			<Separator
				color="cyan"
				decorative
				mt="2"
				orientation="horizontal"
				size="4"
			/>
			<DialogDescription className="sr-only">{displayTitle}</DialogDescription>
		</div>
	);
};

/**
 * Props for the {@link AppDialogBody} component.
 */
interface AppDialogBodyProps {
	/** Child elements rendered inside the scrollable dialog body. */
	children: ReactNode;
}

/**
 * Content component for AppDialog.
 *
 * @remarks
 * Encapsulates the scrollable body content of the modal dialog, establishing default
 * responsive body typography (`text-sm sm:text-base`), vertical flex spacing (`gap-3`),
 * and dynamic scrollbar clearance padding (`pr-3` when content overflows vertically,
 * `pr-1` otherwise).
 *
 * @see {@link AppDialogBodyProps}
 * @see {@link ./AppDialog.test.tsx Unit Tests}
 *
 * @component
 *
 * @category Components
 *
 * @example
 * ```tsx
 * <AppDialogBody>
 *   <p>Content</p>
 * </AppDialogBody>
 * // mounts AppDialogBody
 * ```
 */
const AppDialogBody: React.FC<AppDialogBodyProps> = ({ children }) => {
	const sectionRef = useRef<HTMLElement>(null);
	const [isOverflowing, setIsOverflowing] = useState(false);

	useEffect(() => {
		const element = sectionRef.current;
		if (!element) return;

		const updateOverflow = () => {
			setIsOverflowing(element.scrollHeight > element.clientHeight);
		};

		const timerId = setTimeout(updateOverflow, 0);

		const resizeObserver =
			typeof ResizeObserver !== "undefined" ? new ResizeObserver(updateOverflow) : null;

		resizeObserver?.observe(element);

		const mutationObserver =
			typeof MutationObserver !== "undefined" ? new MutationObserver(updateOverflow) : null;

		mutationObserver?.observe(element, {
			characterData: true,
			childList: true,
			subtree: true,
		});

		return () => {
			clearTimeout(timerId);
			resizeObserver?.disconnect();
			mutationObserver?.disconnect();
		};
	}, []);

	return (
		<section
			className={`appDialog__scrollable-content flex flex-1 flex-col gap-3 overflow-y-auto text-sm *:shrink-0 sm:text-base ${isOverflowing ? "pr-3" : "pr-1"}`}
			ref={sectionRef}
		>
			{children}
		</section>
	);
};

/**
 * Props for the {@link AppDialogFooter} component.
 */
interface AppDialogFooterProps {
	children: ReactNode;
}

/**
 * Footer component for AppDialog.
 *
 * @remarks
 * Renders action controls aligned at the bottom of the dialog frame.
 *
 * @see {@link AppDialogFooterProps}
 *
 * @component
 *
 * @category Components
 *
 * @example
 * ```tsx
 * <AppDialogFooter>
 *   <Button>Close</Button>
 * </AppDialogFooter>
 * // renders dialog footer container
 * ```
 */
const AppDialogFooter: React.FC<AppDialogFooterProps> = ({ children }) => {
	return <div className="appDialog__footer">{children}</div>;
};

/**
 * Legacy compatibility component for AppDialog.
 */
interface LegacyAppDialogProps {
	className?: string;
	content: ReactNode;
	footer?: ReactNode;
	headerIcon?: ReactNode;
	isOpen: boolean;
	/** Whether to attach `data-nosnippet` to the dialog content so crawlers skip transient UI copy. */
	noSnippet?: boolean;
	onClose: () => void;
	pageId?: string;
	size?: "default" | "full" | "wide";
	title?: string;
	titleKey?: string;
}

const LegacyAppDialog: React.FC<LegacyAppDialogProps> = ({
	className,
	content,
	footer,
	headerIcon,
	isOpen,
	noSnippet,
	onClose,
	pageId,
	size,
	title,
	titleKey,
}) => {
	const page = pageId ? getPageById(pageId) : undefined;
	const resolvedTitleKey = titleKey || page?.dialogTitleKey;
	const resolvedSize = size || page?.dialogSize || "default";

	return (
		<AppDialogRoot
			className={className}
			isOpen={isOpen}
			noSnippet={noSnippet}
			onClose={onClose}
			size={resolvedSize}
		>
			<AppDialogTitle
				headerIcon={headerIcon}
				pageId={pageId}
				title={title}
				titleKey={resolvedTitleKey}
			/>
			<AppDialogBody>{content}</AppDialogBody>
			{footer && <AppDialogFooter>{footer}</AppDialogFooter>}
		</AppDialogRoot>
	);
};

const AppDialog = Object.assign(LegacyAppDialog, {
	Body: AppDialogBody,
	Footer: AppDialogFooter,
	Root: AppDialogRoot,
	Title: AppDialogTitle,
});

export default AppDialog;
