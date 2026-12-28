import { beforeEach, describe, expect, it, vi } from "vitest";

import { useUiStore } from "./uiStore";

describe("useUiStore persistence", () => {
	beforeEach(() => {
		useUiStore.setState({
			a11yMode: false,
			appearance: "dark",
			hoveredGridTech: null,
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
		useUiStore.getState().setHoveredGridTech("pulse");
		useUiStore.getState().clearHoveredGridTech("pulse");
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

	it("manages hoveredTech and hoveredGridTech with guarded clearing and clears on modal/solve/reset transitions", () => {
		useUiStore.getState().setHoveredTech("pulse");
		useUiStore.getState().setHoveredGridTech("hyper");
		expect(useUiStore.getState().hoveredTech).toBe("pulse");
		expect(useUiStore.getState().hoveredGridTech).toBe("hyper");

		useUiStore.getState().clearHoveredTech("shield");
		useUiStore.getState().clearHoveredGridTech("shield");
		expect(useUiStore.getState().hoveredTech).toBe("pulse");
		expect(useUiStore.getState().hoveredGridTech).toBe("hyper");

		useUiStore.getState().clearHoveredTech("pulse");
		useUiStore.getState().clearHoveredGridTech("hyper");
		expect(useUiStore.getState().hoveredTech).toBeNull();
		expect(useUiStore.getState().hoveredGridTech).toBeNull();

		useUiStore.getState().setHoveredTech("pulse");
		useUiStore.getState().setHoveredGridTech("pulse");
		useUiStore.getState().openModuleSelectionDialog({
			tech: "pulse",
			techColor: "blue",
			techImage: "pulse.webp",
		});
		expect(useUiStore.getState().hoveredTech).toBeNull();
		expect(useUiStore.getState().hoveredGridTech).toBeNull();

		useUiStore.getState().setHoveredTech("pulse");
		useUiStore.getState().setHoveredGridTech("pulse");
		useUiStore.getState().setSolving(true);
		expect(useUiStore.getState().hoveredTech).toBe("pulse");
		expect(useUiStore.getState().hoveredGridTech).toBeNull();

		useUiStore.getState().setSolving(false);
		useUiStore.getState().setHoveredTech("pulse");
		useUiStore.getState().setHoveredGridTech("pulse");
		useUiStore.getState().setPatternNoFitTech("pulse");
		expect(useUiStore.getState().hoveredTech).toBeNull();
		expect(useUiStore.getState().hoveredGridTech).toBeNull();

		useUiStore.getState().setPatternNoFitTech(null);
		useUiStore.getState().setHoveredTech("pulse");
		useUiStore.getState().setHoveredGridTech("pulse");
		useUiStore.getState().resetSession();
		expect(useUiStore.getState().hoveredTech).toBeNull();
		expect(useUiStore.getState().hoveredGridTech).toBeNull();
	});
});
