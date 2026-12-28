/**
 * Global toast notification renderer module.
 *
 * @remarks
 * Provides {@link ToastRenderer}, the single mount point for displaying active
 * notifications and handling global click/touch dismissal.
 *
 * @see {@link ToastRenderer}
 *
 * @category Components
 */

import "./Toast.scss";

import { useEffect } from "react";

import { NmsToast } from "./Toast";
import { closeToast, useToastStore } from "./toastStore";

/**
 * Renders the active toast notification directly from {@link useToastStore}
 * and attaches global click/touch dismissal listeners while open.
 *
 * @remarks
 * Replaces the former `ToastProvider` Context wrapper so triggering a toast never
 * re-renders unrelated notification callers across the workspace.
 *
 * @returns The active {@link NmsToast} instance, or `null` when none is configured.
 *
 * @see {@link useToastStore}
 * @see {@link closeToast}
 * @see {@link NmsToast}
 * @see {@link ./ToastRenderer.test.tsx Tests}
 *
 * @component
 *
 * @category Components
 *
 * @example
 * ```tsx
 * <ToastRenderer />
 * // mounts ToastRenderer
 * ```
 */
export const ToastRenderer = () => {
	const isOpen = useToastStore((state) => state.isOpen);
	const toastConfig = useToastStore((state) => state.toastConfig);

	useEffect(() => {
		if (!isOpen) return;

		const handleGlobalDismiss = () => {
			closeToast();
		};

		const timer = setTimeout(() => {
			window.addEventListener("click", handleGlobalDismiss);
			window.addEventListener("touchstart", handleGlobalDismiss);
		}, 100);

		return () => {
			clearTimeout(timer);
			window.removeEventListener("click", handleGlobalDismiss);
			window.removeEventListener("touchstart", handleGlobalDismiss);
		};
	}, [isOpen]);

	if (!toastConfig) {
		return null;
	}

	return (
		<NmsToast
			description={toastConfig.description}
			duration={toastConfig.duration}
			key={toastConfig.id}
			onOpenChange={(open) => {
				if (!open) {
					closeToast();
				}
			}}
			open={isOpen}
			title={toastConfig.title}
			variant={toastConfig.variant}
		/>
	);
};
