import type { Page } from "@playwright/test";

/**
 * Directly set a cell as supercharged in the store.
 */
export async function forceSupercharge(page: Page, row: number, col: number) {
	await page.evaluate(
		({ col, row }) => {
			window.useGridStore.getState().toggleCellSupercharged(row, col);
		},
		{ col, row },
	);
}

/**
 * Get the current shake count from the shake store.
 */
export async function getShakeCount(page: Page): Promise<number> {
	return await page.evaluate(() => window.useShakeStore?.getState().shakeCount || 0);
}

/**
 * Reset the grid to its initial state.
 */
export async function resetGrid(page: Page) {
	await page.evaluate(() => {
		window.useGridStore.getState().resetGrid();
	});
}

/**
 * Wait for optimization to reach a specific status.
 *
 * Uses timer-based polling (`50ms`) instead of Playwright's default `raf` polling because
 * headless WebKit software compositing on 2x Desktop Safari can stall `requestAnimationFrame`
 * longer than a fast solve (`~750ms`), causing `raf` polling to skip past the transient
 * `"solving"` state entirely.
 */
export async function waitForOptimization(
	page: Page,
	status: "error" | "idle" | "solving" | "warning",
) {
	await page.waitForFunction(
		(expected) => {
			return window.useOptimizeStore?.getState().status.type === expected;
		},
		status,
		{ polling: 50, timeout: 60000 },
	);
}

/**
 * Wait for the grid store to be initialized on the window object.
 */
export async function waitForStore(page: Page) {
	await page.waitForFunction(() => !!window.useGridStore && !!window.useUiStore);
}

/**
 * Wait for the technology tree to finish loading.
 */
export async function waitForTechTree(page: Page) {
	await page.waitForFunction(
		() => {
			return window.useUiStore?.getState().isTechTreeLoading === false;
		},
		{ timeout: 30000 },
	);
}
