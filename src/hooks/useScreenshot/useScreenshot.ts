import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";

import { showError, showSuccess } from "@/components/Toast/toastStore";
import { usePlatformStore } from "@/store/app/platformStore";
import { useGridStore } from "@/store/grid/gridStore";
import { useUiStore } from "@/store/ui/uiStore";
import { sendEvent } from "@/utils/analytics/tracking";
import { Logger } from "@/utils/system/monitoring";
import { formatScreenshotBadgeLegend } from "@/utils/tech/moduleRankBadge";

/** Regular expression matching a `2x` density candidate inside a `srcset` attribute. */
const SRCSET_2X_REGEX = /^(\S+)\s+2x$/i;

/**
 * Return type for the `useScreenshot` hook.
 *
 * @see {@link useScreenshot}
 *
 * @category Hooks
 */
interface UseScreenshotReturn {
	/**
	 * Captures the given DOM element as a PNG and triggers a download.
	 *
	 * @param element - The DOM element to capture.
	 *
	 * @returns A promise that resolves when the capture and download cycle completes.
	 */
	handleScreenshot: (element: HTMLElement) => Promise<void>;
	/** Whether a screenshot capture is currently in progress. */
	isCapturing: boolean;
}

/**
 * Custom hook for capturing a DOM element as a PNG image and downloading it.
 *
 * @remarks
 * Uses `html-to-image` to render the target element to a data URL, then
 * triggers a browser download of the resulting PNG file. It automatically:
 * - Adds significant padding for a clean border.
 * - Injects a "nms-optimizer.app" attribution message at the bottom.
 * - Appends a compact one-line Module Rank Order badge legend when ranked modules are present on the grid.
 * - Captures at a 2x Retina pixel ratio for crisp artwork, badges, and footer text.
 * - Temporarily promotes `srcset` images to their `2x` source during capture so `html-to-image` embeds native `@2x.webp` assets even on `1x` displays.
 * - Temporarily hides UI elements marked with `data-screenshot-exclude="true"`.
 *
 * @returns State and handler for the screenshot workflow.
 *
 * @see {@link UseScreenshotReturn}
 * @see {@link ./useScreenshot.test.ts Tests}
 *
 * @category Hooks
 *
 * @example
 * ```typescript
 * const { handleScreenshot, isCapturing } = useScreenshot();
 *
 * const onCapture = () => {
 *   const gridElement = document.getElementById("my-grid");
 *   if (gridElement) handleScreenshot(gridElement);
 * };
 * ```
 */
export function useScreenshot(): UseScreenshotReturn {
	const { t } = useTranslation();
	const buildName = useGridStore((state) => state.buildName);
	const [isCapturing, setIsCapturing] = useState(false);

	/**
	 * Captures the given DOM element as a PNG image and triggers a browser download.
	 *
	 * Adjusts the captured node's padding within the screenshot for a cleaner result,
	 * renders it to a PNG with high pixel ratio for clarity, and then triggers a download.
	 *
	 * @param {HTMLElement} element - The DOM element to capture. Must be currently visible in the document.
	 *
	 * @returns {Promise<void>} Resolves when the capture and download cycle completes.
	 */
	const handleScreenshot = useCallback(
		async (element: HTMLElement) => {
			setIsCapturing(true);
			useUiStore.getState().clearHoveredGridTech();
			useUiStore.getState().clearHoveredTech();

			try {
				const htmlToImageModule = await import("html-to-image");

				if (typeof htmlToImageModule?.toCanvas !== "function") {
					return;
				}

				const { toCanvas } = htmlToImageModule;
				const badgeLegend = formatScreenshotBadgeLegend(useGridStore.getState().grid);
				const padding = 20;
				const pixelRatio = 2;
				// Maintain exactly the same Y position relative to the grid as original (element.offsetHeight + 5)
				// But increase the total canvas height to give more space BELOW the label (and optional badge legend)
				const spaceBelowLabel = 20; // Originally 10
				const legendLineHeight = badgeLegend ? 20 : 0;
				const originalTextY = element.offsetHeight + 5;
				const width = element.offsetWidth + padding * 2;
				const height = originalTextY + legendLineHeight + spaceBelowLabel;

				const elementsToHide = element.querySelectorAll<HTMLElement>(
					'[data-screenshot-exclude="true"]',
				);
				const originalVisibilities = Array.from(elementsToHide).map(
					(el) => el.style.visibility,
				);

				const swappedImages: {
					img: HTMLImageElement;
					originalSrc: null | string;
					originalSrcSet: string;
					url2x: string;
				}[] = [];

				element.querySelectorAll<HTMLImageElement>("img[srcset]").forEach((img) => {
					const originalSrcSet = img.getAttribute("srcset");
					const url2x = originalSrcSet ? extract2xSrc(originalSrcSet) : null;

					if (originalSrcSet && url2x) {
						swappedImages.push({
							img,
							originalSrc: img.getAttribute("src"),
							originalSrcSet,
							url2x,
						});
					}
				});

				let canvas: HTMLCanvasElement;

				try {
					elementsToHide.forEach((el) => (el.style.visibility = "hidden"));
					swappedImages.forEach(({ img, url2x }) => {
						img.removeAttribute("srcset");
						img.setAttribute("src", url2x);
					});

					if (swappedImages.length > 0) {
						await Promise.allSettled(
							swappedImages.map(({ img }) =>
								typeof img.decode === "function" ? img.decode() : Promise.resolve(),
							),
						);
					}

					canvas = await toCanvas(element, {
						backgroundColor: "#082C36",
						height,
						pixelRatio,
						style: {
							padding: `${padding}px`,
							// No extra bottom padding in style, we handle it via canvas height
							paddingBottom: "0px",
						},
						width,
					});
				} finally {
					swappedImages.forEach(({ img, originalSrc, originalSrcSet }) => {
						if (originalSrc !== null) {
							img.setAttribute("src", originalSrc);
						} else {
							img.removeAttribute("src");
						}

						img.setAttribute("srcset", originalSrcSet);
					});
					elementsToHide.forEach(
						(el, i) => (el.style.visibility = originalVisibilities[i]),
					);
				}

				const ctx = canvas.getContext("2d");

				if (ctx) {
					ctx.save();
					ctx.scale(pixelRatio, pixelRatio);

					const fontSize = 14;
					ctx.font = `600 ${fontSize}px "Raleway", Helvetica, Arial, sans-serif`;
					ctx.textBaseline = "bottom";

					// Keep the exact same distance from the grid as the original code
					const y = element.offsetHeight + 5;

					const part1 =
						buildName ? `Layout "${buildName}" created with ` : "Layout created with ";
					const part2 = "https://nms-optimizer.app";

					const w1 = ctx.measureText(part1).width;
					const w2 = ctx.measureText(part2).width;

					const totalWidth = w1 + w2;
					const startX = (width - totalWidth) / 2;

					ctx.textAlign = "left";

					ctx.fillStyle = "#4CCCE6";
					ctx.fillText(part1, startX, y);

					ctx.fillStyle = "#FFFFFF";
					ctx.fillText(part2, startX + w1, y);

					if (badgeLegend) {
						ctx.font = '500 12px "Raleway", Helvetica, Arial, sans-serif';
						ctx.fillStyle = "#94B8C4";
						ctx.textAlign = "center";
						ctx.textBaseline = "bottom";
						ctx.fillText(
							badgeLegend,
							width / 2,
							y + legendLineHeight,
							width - padding * 2,
						);
					}

					// Round the corners of the entire screenshot to match main app card (radius-5 is typically 12px or 16px, we use 16px)
					ctx.globalCompositeOperation = "destination-in";
					ctx.beginPath();

					if (ctx.roundRect) {
						ctx.roundRect(0, 0, width, height, 16);
					} else {
						// Polyfill for older browsers
						const r = 16;
						ctx.moveTo(r, 0);
						ctx.lineTo(width - r, 0);
						ctx.arcTo(width, 0, width, r, r);
						ctx.lineTo(width, height - r);
						ctx.arcTo(width, height, width - r, height, r);
						ctx.lineTo(r, height);
						ctx.arcTo(0, height, 0, height - r, r);
						ctx.lineTo(0, r);
						ctx.arcTo(0, 0, r, 0, r);
					}

					ctx.fill();

					// Add a 1px border replicating the main card outline
					ctx.globalCompositeOperation = "source-over";
					const borderColor =
						getComputedStyle(document.documentElement)
							.getPropertyValue("--gray-a6")
							.trim() || "rgba(255, 255, 255, 0.1)";

					ctx.beginPath();

					if (ctx.roundRect) {
						ctx.roundRect(0.5, 0.5, width - 1, height - 1, 16);
					} else {
						const r = 16;
						const w = width - 0.5;
						const h = height - 0.5;
						ctx.moveTo(r + 0.5, 0.5);
						ctx.lineTo(w - r, 0.5);
						ctx.arcTo(w, 0.5, w, r + 0.5, r);
						ctx.lineTo(w, h - r);
						ctx.arcTo(w, h, w - r, h, r);
						ctx.lineTo(r + 0.5, h);
						ctx.arcTo(0.5, h, 0.5, h - r, r);
						ctx.lineTo(0.5, r + 0.5);
						ctx.arcTo(0.5, 0.5, r + 0.5, 0.5, r);
					}

					ctx.strokeStyle = borderColor;
					ctx.lineWidth = 1;
					ctx.stroke();
					ctx.restore();
				}

				const dataUrl = canvas.toDataURL("image/png");

				const link = document.createElement("a");
				link.download = `nms-grid-${Date.now()}.png`;
				link.href = dataUrl;
				link.click();

				showSuccess(
					t("toast.screenshotSaved.title"),
					t("toast.screenshotSaved.description"),
					5000,
				);
				sendEvent({
					action: "screenshot_build",
					category: "ui",
					method: "png",
					nonInteraction: false,
					platform: usePlatformStore.getState().selectedPlatform,
				});
			} catch (error) {
				Logger.error("Screenshot failed:", error);
				showError(
					t("toast.screenshotError.title"),
					t("toast.screenshotError.description"),
					5000,
				);
			} finally {
				setIsCapturing(false);
			}
		},
		[buildName, t],
	);

	return { handleScreenshot, isCapturing };
}

/**
 * Extracts the `2x` candidate URL from a DOM `srcset` attribute value.
 *
 * @param srcSet - Raw `srcset` attribute string (e.g., `"a.webp 1x, a@2x.webp 2x"`).
 *
 * @returns The `2x` candidate URL, or `null` when no `2x` entry exists.
 */
function extract2xSrc(srcSet: string): null | string {
	for (const entry of srcSet.split(",")) {
		const match = SRCSET_2X_REGEX.exec(entry.trim());

		if (match) {
			return match[1];
		}
	}

	return null;
}
