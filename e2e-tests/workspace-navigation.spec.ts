import { expect, test } from "@playwright/test";

import { escapeRegex, getEnLabel, getEnPlainText } from "./helpers/locale-helpers";
import { resetGrid, waitForStore, waitForTechTree } from "./helpers/store-helpers";

const applyBuildPattern = new RegExp(
	escapeRegex(getEnLabel("techTree.recommendedBuilds.applyBuild")),
	"i",
);
const closePattern = new RegExp(escapeRegex(getEnLabel("common.closeDialog")), "i");
const resetBuildPattern = new RegExp(escapeRegex(getEnLabel("buttons.resetGrid")), "i");
const saveBuildPattern = new RegExp(escapeRegex(getEnLabel("buttons.saveBuild")), "i");
const savePattern = new RegExp(escapeRegex(getEnLabel("buttons.save")), "i");
const selectPlatformPattern = new RegExp(escapeRegex(getEnLabel("shipSelection.ariaLabel")), "i");
const shareBuildPattern = new RegExp(escapeRegex(getEnLabel("buttons.share")), "i");
const sharedGridToastPattern = new RegExp(
	escapeRegex(getEnPlainText("mainApp.viewingSharedBuild").split(".")[0]),
	"i",
);

/**
 * Workspace Navigation, URL Sync, Shared Grid & Build File Round-Trip E2E Suite
 *
 * Verifies:
 * 1. Platform Type switching via ShipSelection updates URL and store state.
 * 2. Routed Dialogs open/close and synchronize with canonical URL paths.
 * 3. Shared Grid (?grid=) hydration locks ModuleSelectionDialog into read-only mode.
 * 4. Build File (.nms) export -> Session Reset -> Build File import restores layout state.
 */
test.describe("Workspace Navigation, URL Sync & Build File Flows", () => {
	test.beforeEach(async ({ page }) => {
		await page.route(
			/(googletagmanager|google-analytics|cloudflareinsights)/,
			async (route) => {
				await route.abort("blockedbyclient");
			},
		);

		await page.addInitScript(() => {
			localStorage.setItem("installPromptDismissed", "true");
			localStorage.setItem("user-visited", "true");
		});
	});

	test("should switch Platform Type via ShipSelection and synchronize ?platform= URL", async ({
		page,
	}) => {
		await page.goto("/?platform=standard");
		await waitForStore(page);
		await waitForTechTree(page);

		const trigger = page.getByRole("button", { name: selectPlatformPattern });
		await expect(trigger).toBeVisible();
		await trigger.click();

		const menu = page.getByRole("menu");
		await expect(menu).toBeVisible();

		const solarOption = menu.getByRole("menuitemradio", { name: /Solar/i });
		await expect(solarOption).toBeVisible();
		await solarOption.click();

		await expect(page).toHaveURL(/platform=solar/);
		await waitForTechTree(page);

		const storedPlatform = await page.evaluate(() => localStorage.getItem("selectedPlatform"));
		expect(storedPlatform).toBe("solar");

		await trigger.click();
		await expect(
			page.getByRole("menu").getByRole("menuitemradio", { name: /Solar/i }),
		).toBeChecked();
	});

	test("should synchronize URL when opening and closing a Routed Dialog", async ({ page }) => {
		await page.goto("/?platform=standard");
		await waitForStore(page);
		await waitForTechTree(page);

		const aboutButton = page.locator(".gridTable__button--about");
		await expect(aboutButton).toBeVisible();
		await aboutButton.click();

		await expect(page).toHaveURL(/\/about\/?/);
		const dialog = page.getByRole("dialog");
		await expect(dialog).toBeVisible();

		const closeButton = dialog.getByRole("button", { name: closePattern }).first();
		await closeButton.click();

		await expect(dialog).toBeHidden();
		await expect(page).not.toHaveURL(/\/about/);
	});

	test("should generate a Share Link URL and hydrate the Shared Grid in read-only mode", async ({
		page,
	}) => {
		await page.goto("/?platform=colossus");
		await waitForStore(page);
		await waitForTechTree(page);
		await resetGrid(page);

		const populatedLocator = page.locator('div[role="gridcell"]:has(img)');
		const initialPopulatedCount = await populatedLocator.count();

		const applyBuildButton = page.getByRole("button", { name: applyBuildPattern }).first();
		await expect(applyBuildButton).toBeVisible();
		await applyBuildButton.click();
		await expect(populatedLocator).not.toHaveCount(initialPopulatedCount);
		const populatedAfterApply = await populatedLocator.count();

		const isMobile = (page.viewportSize()?.width ?? 1280) < 640;

		if (isMobile) {
			await page.evaluate(() => window.scrollTo(0, 0));
		}

		const shareButton = page.getByRole("button", { name: shareBuildPattern });
		await expect(shareButton).toBeEnabled();
		await shareButton.click();

		const shareDialog = page.getByRole("dialog");
		await expect(shareDialog).toBeVisible();

		const shareInput = shareDialog.getByRole("textbox");
		const shareUrl = await shareInput.inputValue();
		expect(shareUrl).toContain("grid=");

		const parsedUrl = new URL(shareUrl);
		await page.goto(`${parsedUrl.pathname}${parsedUrl.search}`);
		await waitForStore(page);
		await waitForTechTree(page);

		const isSharedGrid = await page.evaluate(
			() => window.useGridStore?.getState().isSharedGrid,
		);
		expect(isSharedGrid).toBe(true);
		await expect(populatedLocator).toHaveCount(populatedAfterApply);

		const sharedGridToast = page.locator(".Toast");
		await expect(sharedGridToast).toBeVisible();
		await expect(sharedGridToast).toContainText(sharedGridToastPattern);

		// In Shared Grid mode, ShipSelection is disabled and edit/share actions are hidden (desktop) or disabled (mobile toolbar)
		const shipSelectionTrigger = page.getByRole("button", { name: selectPlatformPattern });
		await expect(shipSelectionTrigger).toBeDisabled();

		const readOnlyShareButton = page.getByRole("button", { name: shareBuildPattern });

		if (isMobile) {
			await expect(readOnlyShareButton).toBeDisabled();
		} else {
			await expect(readOnlyShareButton).toBeHidden();
		}
	});

	test("should export a .nms Build File, reset the session, and restore the build from disk", async ({
		page,
	}, testInfo) => {
		await page.goto("/?platform=colossus");
		await waitForStore(page);
		await waitForTechTree(page);
		await resetGrid(page);

		const populatedLocator = page.locator('div[role="gridcell"]:has(img)');
		const initialPopulatedCount = await populatedLocator.count();

		const applyBuildButton = page.getByRole("button", { name: applyBuildPattern }).first();
		await expect(applyBuildButton).toBeVisible();
		await applyBuildButton.click();

		await expect(populatedLocator).not.toHaveCount(initialPopulatedCount);
		const populatedAfterApply = await populatedLocator.count();
		expect(populatedAfterApply).toBeGreaterThan(initialPopulatedCount);

		if ((page.viewportSize()?.width ?? 1280) < 640) {
			await page.evaluate(() => window.scrollTo(0, 0));
		}

		const saveButton = page.getByRole("button", { name: saveBuildPattern });
		await expect(saveButton).toBeEnabled();
		await saveButton.click();

		const buildNameDialog = page.getByRole("dialog");
		await expect(buildNameDialog).toBeVisible();

		const buildNameInput = buildNameDialog.getByRole("textbox");
		await buildNameInput.fill("colossus-e2e-build");

		const downloadPromise = page.waitForEvent("download");
		const confirmSaveButton = buildNameDialog.getByRole("button", { name: savePattern });
		await confirmSaveButton.click();

		const download = await downloadPromise;
		const suggestedFilename = download.suggestedFilename();
		expect(suggestedFilename).toMatch(/\.nms$/);
		const savedFilePath = testInfo.outputPath(suggestedFilename);
		await download.saveAs(savedFilePath);

		const resetGridButton = page.getByRole("button", { name: resetBuildPattern });
		await resetGridButton.click();
		await expect(populatedLocator).toHaveCount(initialPopulatedCount);

		const fileInput = page.locator('input[type="file"][accept=".nms"]').first();
		await fileInput.setInputFiles(savedFilePath);

		await expect(populatedLocator).toHaveCount(populatedAfterApply);
	});
});
