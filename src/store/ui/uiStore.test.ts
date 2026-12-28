import { beforeEach, describe, expect, it, vi } from "vitest";

import { useUiStore } from "./uiStore";

describe("useUiStore persistence", () => {
	beforeEach(() => {
		useUiStore.setState({
			a11yMode: false,
			appearance: "dark",
			hoveredTech: null,
			isModuleSelectionDialogOpen: false,
			optimizeStatus: { type: "idle" },
			selectedTechData: null,
		});
		localStorage.clear();
	});

	it("skips redundant localStorage.setItem writes on ephemeral dialog and layout updates", () => {
		const setItemSpy = vi.spyOn(localStorage, "setItem");

		useUiStore.getState().openModuleSelectionDialog({
			tech: "pulse",
			techColor: "blue",
			techImage: "pulse.webp",
		});
		useUiStore.getState().closeModuleSelectionDialog();
		useUiStore.getState().setGridSectionHeight(640);
		useUiStore.getState().setHoveredTech("pulse");
		useUiStore.getState().clearHoveredTech("pulse");
		useUiStore.getState().setSolving(true);
		useUiStore.getState().setProgressPercent(50);
		useUiStore.getState().setSolving(false);

		expect(setItemSpy).not.toHaveBeenCalled();

		useUiStore.getState().toggleA11yMode();
		expect(setItemSpy).toHaveBeenCalledTimes(1);

		setItemSpy.mockRestore();
	});

	it("manages hoveredTech with guarded clearing and clears on modal/solve/reset transitions", () => {
		useUiStore.getState().setHoveredTech("pulse");
		expect(useUiStore.getState().hoveredTech).toBe("pulse");

		useUiStore.getState().clearHoveredTech("shield");
		expect(useUiStore.getState().hoveredTech).toBe("pulse");

		useUiStore.getState().clearHoveredTech("pulse");
		expect(useUiStore.getState().hoveredTech).toBeNull();

		useUiStore.getState().setHoveredTech("pulse");
		useUiStore.getState().openModuleSelectionDialog({
			tech: "pulse",
			techColor: "blue",
			techImage: "pulse.webp",
		});
		expect(useUiStore.getState().hoveredTech).toBeNull();

		useUiStore.getState().setHoveredTech("pulse");
		useUiStore.getState().setSolving(true);
		expect(useUiStore.getState().hoveredTech).toBeNull();

		useUiStore.getState().setSolving(false);
		useUiStore.getState().setHoveredTech("pulse");
		useUiStore.getState().resetSession();
		expect(useUiStore.getState().hoveredTech).toBeNull();
	});
});
