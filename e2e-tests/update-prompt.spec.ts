import type { Page } from "@playwright/test";
import { expect, test } from "@playwright/test";

import { escapeRegex, getEnLabel } from "./helpers/locale-helpers";

const laterPattern = new RegExp(escapeRegex(getEnLabel("dialogs.updatePrompt.later")), "i");
const updateAvailablePattern = new RegExp(escapeRegex(getEnLabel("dialogs.titles.updatePrompt")), "i");

/**
 * Triggers the application update flow by dispatching `new-version-available`.
 *
 * @param page - Playwright page fixture.
 * @returns Resolves once navigation and event dispatch complete.
 */
async function triggerUpdatePrompt(page: Page): Promise<void> {
	await page.goto("/");
	await page.waitForFunction(() => window.lifecycleCoordinator?.isReady());
	await page.evaluate(() => {
		window.dispatchEvent(
			new CustomEvent("new-version-available", {
				detail: async () => {},
			})
		);
	});
}

test.describe("UpdatePrompt Lifecycle", () => {
	test.beforeEach(async ({ page }) => {
		await page.route(
			/(googletagmanager|google-analytics|cloudflareinsights)/,
			async (route) => {
				await route.abort("blockedbyclient");
			}
		);
		await page.route("**/version.json", async (route) => {
			await route.fulfill({
				body: JSON.stringify({
					buildDate: "2099-01-01T00:00:00.000Z",
					version: "99.0.0",
				}),
				contentType: "application/json",
				status: 200,
			});
		});
	});

	test("should show update prompt when new-version-available event is dispatched", async ({
		page,
	}) => {
		await triggerUpdatePrompt(page);

		const dialog = page.getByRole("dialog", { name: updateAvailablePattern });
		await expect(dialog).toBeVisible({ timeout: 10000 });
	});

	test("should dismiss update prompt when user clicks later", async ({ page }) => {
		await triggerUpdatePrompt(page);

		const dialog = page.getByRole("dialog", { name: updateAvailablePattern });
		await expect(dialog).toBeVisible({ timeout: 10000 });

		const laterButton = page.getByRole("button", { name: laterPattern });
		await laterButton.click();

		await expect(dialog).not.toBeVisible();
	});
});
