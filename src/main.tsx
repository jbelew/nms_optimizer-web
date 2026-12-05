/**
 * @file High-level application bootstrap entry point and root rendering adapter.
 */
import "./assets/css/radix-colors/radix-colors.css";
import "@radix-ui/themes/components.css";
import "@radix-ui/themes/utilities.css";
// Main App CSS
import "@/index.css";

import React from "react";

import {
	loadWelcomeDialog,
	shouldPreloadWelcomeDialog,
} from "@/components/AppDialog/Welcome/welcomeDialogLoader";
import { i18nReady } from "@/i18n/i18n";
import { Root } from "@/Root";
import { bootApp, handleFatalBootstrapError } from "@/utils/system/bootPipeline";

export { Root };

// Delegate application mounting to the boot pipeline after i18n initializes, without side-effects during test imports.
// For first-time non-bot visitors on workspace root routes, preload WelcomeDialog in parallel with i18nReady
// so it paints in the same initial READY frame as AppHeader instead of triggering a post-READY chunk waterfall.
if (typeof document !== "undefined" && !import.meta.env.VITEST) {
	const bootstrapTasks: Array<Promise<unknown>> = [i18nReady];

	if (shouldPreloadWelcomeDialog()) {
		bootstrapTasks.push(loadWelcomeDialog().catch(() => {}));
	}

	void Promise.all(bootstrapTasks)
		.then(() => bootApp({ rootComponent: <Root /> }))
		.catch((error: unknown) => {
			void handleFatalBootstrapError(error);
		});
}
