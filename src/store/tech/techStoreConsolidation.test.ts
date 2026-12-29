import { fromPartial } from "@total-typescript/shoehorn";
import { beforeEach, describe, expect, it } from "vitest";

import type { TechTreeItem } from "@/hooks/useTechTree/useTechTree";
import { createGrid, useGridStore } from "@/store/grid/gridStore";
import { sessionCoordinator } from "@/store/sessionCoordinator";

import type { BonusStatusData } from "./techStore";
import { useTechStore } from "./techStore";

describe("TechStore - Ship Type Switching", () => {
	beforeEach(() => {
		useTechStore.setState({
			activeGroups: {},
			bonusStatus: {},
			checkedModules: {},
			maxBonus: {},
			solvedBonus: {},
			solveMethod: {},
			techColors: {},
			techGroups: {},
		});
		useGridStore.setState({ grid: useGridStore.getState().grid });
		localStorage.clear();
	});

	it("should clear checkedModules when switching ship types via sessionCoordinator", () => {
		// Start with ship 1 selections
		useTechStore.getState().setCheckedModules("tech1", () => ["module1", "module2"]);
		useTechStore.getState().setCheckedModules("tech2", () => ["module3"]);

		expect(useTechStore.getState().checkedModules).toEqual({
			tech1: ["module1", "module2"],
			tech2: ["module3"],
		});

		// Simulate switching ship types
		const newGrid = createGrid(10, 6);
		sessionCoordinator.switchPlatform("standard", newGrid);

		// Module selections should be cleared
		expect(useTechStore.getState().checkedModules).toEqual({});
	});

	it("should clear techGroups and checkedModules when switching ship types", () => {
		const mockModule = fromPartial<TechTreeItem["modules"][0]>({
			bonus: 10,
			checked: true,
			id: "module1",
			label: "Module 1",
		});
		const mockTechGroup = fromPartial<TechTreeItem>({
			color: "red",
			key: "tech1",
			modules: [mockModule],
			type: "normal",
		});

		const mockTechGroups = {
			tech1: [mockTechGroup],
		};

		sessionCoordinator.hydrateTechTree({ Propulsion: [mockTechGroup] });

		expect(useTechStore.getState().techGroups).toEqual(mockTechGroups);
		expect(useTechStore.getState().checkedModules).toEqual({
			tech1: ["module1"],
		});

		// Switch ship types
		const newGrid = createGrid(10, 6);
		sessionCoordinator.switchPlatform("standard", newGrid);

		// techGroups and checkedModules should be cleared
		expect(useTechStore.getState().techGroups).toEqual({});
		expect(useTechStore.getState().checkedModules).toEqual({});
		expect(useTechStore.getState().activeGroups).toEqual({});
	});

	it("should not carry over selections from ship 1 to ship 2", () => {
		// Ship 1: Set selections
		const ship1Module = fromPartial<TechTreeItem["modules"][0]>({
			bonus: 10,
			checked: true,
			id: "ship1module",
			label: "Module",
		});
		const ship1TechGroup = fromPartial<TechTreeItem>({
			color: "red",
			key: "ship1tech",
			modules: [ship1Module],
			type: "normal",
		});

		sessionCoordinator.hydrateTechTree({ Cat1: [ship1TechGroup] });
		useTechStore.getState().setCheckedModules("ship1tech", () => ["ship1module"]);

		// Switch to Ship 2
		const newGrid = createGrid(10, 6);
		sessionCoordinator.switchPlatform("standard", newGrid);

		// Load Ship 2 tech groups
		const ship2Module = fromPartial<TechTreeItem["modules"][0]>({
			bonus: 5,
			checked: false,
			id: "ship2module",
			label: "Module",
		});
		const ship2TechGroup = fromPartial<TechTreeItem>({
			color: "blue",
			key: "ship2tech",
			modules: [ship2Module],
			type: "normal",
		});

		sessionCoordinator.hydrateTechTree({ Cat2: [ship2TechGroup] });

		// Ship 2 should use API defaults, not Ship 1 selections
		expect(useTechStore.getState().checkedModules.ship1tech).toBeUndefined();
		expect(useTechStore.getState().checkedModules.ship2tech).toEqual([]);
	});

	it("should restore persisted selections when loading a build", () => {
		// Set selections directly to the store (simulating hydration from localStorage)
		useTechStore.setState({
			checkedModules: {
				buildtech: ["buildmodule1", "buildmodule2"],
			},
		});

		const store = useTechStore.getState();
		expect(store.getModuleSelection("buildtech")).toEqual(["buildmodule1", "buildmodule2"]);
	});

	it("should allow switching ships then loading a build without carrying ship 1 selections", () => {
		// Ship 1: Set selections
		useTechStore.getState().setCheckedModules("tech1", () => ["module1"]);

		// Switch ships (clears selections)
		const newGrid = createGrid(10, 6);
		sessionCoordinator.switchPlatform("standard", newGrid);

		// Load build with different selections
		useTechStore.getState().setCheckedModules("tech2", () => ["module2", "module3"]);

		// Should only have build selections, not ship 1's tech1
		const selections = useTechStore.getState().checkedModules;
		expect(selections.tech1).toBeUndefined();
		expect(selections.tech2).toEqual(["module2", "module3"]);
	});

	it("should clear tech bonus state when switching ship types", () => {
		// Set some bonus state
		const bonusData: BonusStatusData = {
			icon: "check",
			percent: 100,
		};
		useTechStore.getState().setTechResult("tech1", {
			bonusStatus: bonusData,
			maxBonus: 100,
			solvedBonus: 100,
			solveMethod: "pattern",
		});

		expect(useTechStore.getState().bonusStatus.tech1).toEqual(bonusData);

		// Switch ship types
		const newGrid = createGrid(10, 6);
		sessionCoordinator.switchPlatform("standard", newGrid);

		// Bonus state should be cleared
		expect(useTechStore.getState().bonusStatus).toEqual({});
	});

	it("should handle multiple sequential ship switches without leaking state", () => {
		// Ship 1
		const ship1Module = fromPartial<TechTreeItem["modules"][0]>({ checked: true, id: "mod1" });
		const ship1TechGroup = fromPartial<TechTreeItem>({
			color: "red",
			key: "tech1",
			modules: [ship1Module],
			type: "normal",
		});
		sessionCoordinator.hydrateTechTree({ Cat1: [ship1TechGroup] });
		useTechStore.getState().setCheckedModules("tech1", () => ["mod1"]);

		// Switch to Ship 2
		let newGrid = createGrid(10, 6);
		sessionCoordinator.switchPlatform("standard", newGrid);

		const ship2Module = fromPartial<TechTreeItem["modules"][0]>({ checked: false, id: "mod2" });
		const ship2TechGroup = fromPartial<TechTreeItem>({
			color: "blue",
			key: "tech2",
			modules: [ship2Module],
			type: "normal",
		});
		sessionCoordinator.hydrateTechTree({ Cat2: [ship2TechGroup] });
		useTechStore.getState().setCheckedModules("tech2", () => ["mod2"]);

		// Switch to Ship 3
		newGrid = createGrid(10, 6);
		sessionCoordinator.switchPlatform("standard", newGrid);

		const ship3Module = fromPartial<TechTreeItem["modules"][0]>({ checked: true, id: "mod3" });
		const ship3TechGroup = fromPartial<TechTreeItem>({
			color: "green",
			key: "tech3",
			modules: [ship3Module],
			type: "normal",
		});
		sessionCoordinator.hydrateTechTree({ Cat3: [ship3TechGroup] });

		// Ship 3 should only have its default selections, not Ship 1 or Ship 2
		const selections = useTechStore.getState().checkedModules;
		expect(selections.tech1).toBeUndefined();
		expect(selections.tech2).toBeUndefined();
		expect(selections.tech3).toEqual(["mod3"]); // Should use API defaults
	});

	it("should atomically reset bonus status, solved results, and restore default checked modules via resetSession", () => {
		const mockModule1: TechTreeItem["modules"][0] = {
			active: false,
			adjacency: "",
			adjacency_bonus: 0,
			bonus: 0,
			checked: true,
			id: "mod1",
			image: "",
			label: "Module 1",
			sc_eligible: false,
			supercharged: false,
			tech: "tech1",
			type: "",
			value: 0,
		};
		const mockModule2: TechTreeItem["modules"][0] = {
			active: false,
			adjacency: "",
			adjacency_bonus: 0,
			bonus: 0,
			checked: false,
			id: "mod2",
			image: "",
			label: "Module 2",
			sc_eligible: false,
			supercharged: false,
			tech: "tech1",
			type: "",
			value: 0,
		};
		const mockTechGroup: TechTreeItem = {
			color: "red",
			image: null,
			key: "tech1",
			label: "Tech 1",
			module_count: 2,
			modules: [mockModule1, mockModule2],
			type: "normal",
		};

		useTechStore.setState({
			activeGroups: { tech1: "normal" },
			bonusStatus: { tech1: { icon: "lightning", percent: 10 } },
			checkedModules: { tech1: ["mod1", "mod2"] },
			maxBonus: { tech1: 100 },
			solvedBonus: { tech1: 95 },
			solveMethod: { tech1: "test-method" },
			techGroups: { tech1: [mockTechGroup] },
		});

		useTechStore.getState().resetSession();

		const state = useTechStore.getState();
		expect(state.bonusStatus).toEqual({});
		expect(state.maxBonus).toEqual({});
		expect(state.solvedBonus).toEqual({});
		expect(state.solveMethod).toEqual({});
		// checkedModules should be restored to default checked modules (mod1 only)
		expect(state.checkedModules).toEqual({ tech1: ["mod1"] });
	});
});
